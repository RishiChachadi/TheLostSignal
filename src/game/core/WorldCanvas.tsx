import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { Matrix4, PerspectiveCamera, Quaternion, Ray, Vector3 } from 'three'
import { findInspectable, inspectables, occluders, type Inspectable } from '../interactions/inspect'
import { previewFov, previewPosition, previewTarget } from '../rendering/Vista'
import { receiverRenderConfig, staticPracticalShadows } from '../rendering/receiverRenderConfig'
import { EYE_HEIGHT } from '../worlds/receiver/layout'
import { Receiver } from '../worlds/receiver/Receiver'
import type { Instrument } from '../../ui/useInstrument'
import type { Quality } from '../state/settings'
import type { Player } from './player'
import { walk } from './player'
import { movement, type Input } from './input'

export interface Diagnostics {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  calls: number
  triangles: number
  dpr: number
}

interface ViewProps {
  player: Player
  input: Input
  preview: boolean
  playing: boolean
  operating: boolean
  debug: boolean
  resetVersion: number
  onTarget: (target: Inspectable | null) => void
  onInspect: (target: Inspectable) => void
  onDebug: (details: Diagnostics) => void
}

function PlayerView({ player, input, preview, playing, operating, debug, resetVersion, onTarget, onInspect, onDebug }: ViewProps) {
  const ray = useRef(new Ray()).current
  const lastTarget = useRef<Inspectable | null>(null)
  const nextReport = useRef(0)
  const { camera, invalidate, size } = useThree()
  const focus = useRef({ eye: new Vector3(), rotation: new Quaternion(), basis: new Matrix4() }).current
  useEffect(() => {
    if (operating) return
    if (camera instanceof PerspectiveCamera) {
      camera.fov = preview ? previewFov : 58
      camera.updateProjectionMatrix()
    }
    if (preview) {
      camera.position.copy(previewPosition)
      camera.lookAt(previewTarget)
    } else {
      camera.position.set(player.x, EYE_HEIGHT, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    }
    invalidate()
  }, [camera, invalidate, player, preview, resetVersion, size.width, size.height, operating])

  useEffect(() => {
    if (!playing) lastTarget.current = null
  }, [playing])

  useFrame(({ gl }, delta) => {
    if (operating && camera instanceof PerspectiveCamera) {
      const distance = Math.max(1.16, 0.60 / (camera.aspect * Math.tan(Math.PI * 46 / 360)))
      focus.eye.set(-4.80 + distance, 1.31, -1.33)
      focus.rotation.setFromRotationMatrix(focus.basis.lookAt(focus.eye, consoleCenter, camera.up))
      const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(delta, 0.08) * 8)
      camera.position.lerp(focus.eye, blend)
      camera.quaternion.slerp(focus.rotation, blend)
      camera.fov += (46 - camera.fov) * blend
      camera.updateProjectionMatrix()
      return
    }
    if (!playing) return
    walk(player, ...movement(input), delta)
    camera.position.set(player.x, EYE_HEIGHT, player.z)
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    const target = findInspectable(ray, inspectables, occluders)
    if (lastTarget.current !== target) {
      lastTarget.current = target
      onTarget(target)
    }
    if (input.inspect) {
      input.inspect = false
      if (target) onInspect(target)
    }

    if (debug && performance.now() >= nextReport.current) {
      nextReport.current = performance.now() + 250
      onDebug({
        x: camera.position.x, y: camera.position.y, z: camera.position.z,
        yaw: camera.rotation.y, pitch: camera.rotation.x,
        calls: gl.info.render.calls, triangles: gl.info.render.triangles, dpr: gl.getPixelRatio(),
      })
    }
  })
  return null
}

const consoleCenter = new Vector3(-4.80, 1.135, -1.33)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

interface WorldProps extends ViewProps {
  dpr: number
  quality: Quality
  hidden: boolean
  instrument: Instrument
  canvas: RefObject<HTMLCanvasElement | null>
  onReady: () => void
  onFailure: () => void
}

function CanvasLifecycle({ canvas, onReady, onFailure }: Pick<WorldProps, 'canvas' | 'onReady' | 'onFailure'>) {
  const { gl } = useThree()
  useEffect(() => {
    const element = gl.domElement
    const contextLost = (event: Event) => {
      event.preventDefault()
      onFailure()
    }
    canvas.current = element
    element.tabIndex = -1
    element.setAttribute('aria-label', 'First-person view of the Receiver')
    element.addEventListener('webglcontextlost', contextLost)
    onReady()
    return () => {
      canvas.current = null
      element.removeEventListener('webglcontextlost', contextLost)
    }
  }, [canvas, gl, onReady, onFailure])
  return null
}

export function WorldCanvas({ canvas, onReady, onFailure, dpr, quality, hidden, instrument, ...view }: WorldProps) {
  return (
    <Canvas
      dpr={dpr}
      gl={receiverRenderConfig}
      shadows={quality === 'high' ? staticPracticalShadows : false}
      camera={{ near: 0.07, far: 390, fov: 58 }}
      frameloop={hidden ? 'never' : view.playing || view.operating ? 'always' : 'demand'}
    >
      <CanvasLifecycle canvas={canvas} onReady={onReady} onFailure={onFailure} />
      <Receiver quality={quality} active={view.operating} instrument={instrument} />
      <PlayerView {...view} />
    </Canvas>
  )
}
