import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { Matrix4, PerspectiveCamera, Quaternion, Ray, Vector3 } from 'three'
import { captureRendererPng, formatPhotoFilename, saveLocalPhotograph } from './photography'
import {
  createAnomalyRuntime, isExitUnlocked, staircaseAnomaly, stepAnomaly, type AnomalyState,
} from '../anomalies/anomaly'
import { VisibilityMonitor } from '../anomalies/visibility'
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
  bufferWidth: number
  bufferHeight: number
}

interface ViewProps {
  player: Player
  input: Input
  preview: boolean
  playing: boolean
  operating: boolean
  debug: boolean
  resetVersion: number
  hasTriggerTransmission: boolean
  anomalyState: AnomalyState
  doorOpen: boolean
  onAnomalyState: (state: AnomalyState) => void
  onGuidanceAvailable: () => void
  onPassageMix: (mix: number) => void
  onFootstep: () => void
  onTarget: (target: Inspectable | null) => void
  onInspect: (target: Inspectable) => void
  onDebug: (details: Diagnostics) => void
}

const activeInspectables = inspectables.filter((item) => item.id !== 'exit')
const unlockedExitTarget: Inspectable = {
  ...inspectables.find((item) => item.id === 'exit')!,
  name: 'Open Exit',
}
const unlockedInspectables = inspectables.map((item) => (item.id === 'exit' ? unlockedExitTarget : item))

function PlayerView({
  player, input, preview, playing, operating, debug, resetVersion,
  hasTriggerTransmission, anomalyState, doorOpen, onAnomalyState, onGuidanceAvailable, onPassageMix, onFootstep,
  onTarget, onInspect, onDebug,
}: ViewProps) {
  const ray = useRef(new Ray()).current
  const lastTarget = useRef<Inspectable | null>(null)
  const nextReport = useRef(0)
  const stride = useRef(0)
  const { camera, invalidate, size } = useThree()
  const focus = useRef({ eye: new Vector3(), rotation: new Quaternion(), basis: new Matrix4() }).current
  const anomalyRuntime = useRef(createAnomalyRuntime(anomalyState))
  const visibility = useRef(new VisibilityMonitor()).current
  const guidanceNotified = useRef(false)

  useEffect(() => {
    if (anomalyRuntime.current.state !== anomalyState) {
      anomalyRuntime.current = createAnomalyRuntime(anomalyState)
      guidanceNotified.current = false
    }
  }, [anomalyState])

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
    if (!playing) {
      lastTarget.current = null
      stride.current = 0
    }
  }, [playing])

  useFrame(({ gl }, delta) => {
    if (operating && camera instanceof PerspectiveCamera) {
      const distance = Math.max(1.16, 0.60 / (camera.aspect * Math.tan(Math.PI * 46 / 360)))
      focus.eye.set(-4.80 + distance, 1.31, -1.33)
      focus.rotation.setFromRotationMatrix(focus.basis.lookAt(focus.eye, consoleCenter, camera.up))
      const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(delta, 0.08) * 8)
      camera.position.lerp(focus.eye, blend)
      camera.quaternion.slerp(focus.rotation, blend)
      if (Math.abs(46 - camera.fov) > 1e-4) {
        camera.fov = blend === 1 ? 46 : camera.fov + (46 - camera.fov) * blend
        camera.updateProjectionMatrix()
      }
      return
    }
    if (!playing) return
    const { x, z } = player
    walk(player, ...movement(input), delta, doorOpen)
    if (player.x !== x || player.z !== z) {
      stride.current += Math.hypot(player.x - x, player.z - z)
      if (stride.current >= 0.9) {
        stride.current -= 0.9
        onFootstep()
      }
    }
    camera.position.set(player.x, EYE_HEIGHT, player.z)
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    const candidates = doorOpen
      ? activeInspectables
      : isExitUnlocked(anomalyState)
        ? unlockedInspectables
        : inspectables
    const target = findInspectable(ray, candidates, occluders)
    if (lastTarget.current !== target) {
      lastTarget.current = target
      onTarget(target)
    }
    if (input.inspect) {
      input.inspect = false
      if (target) {
        onInspect(target)
        if (target.artifact) return
      }
    }

    const runtime = anomalyRuntime.current
    const prevState = runtime.state
    const { anyPoseObserved, transformedObserved } = visibility.evaluate(camera, occluders)
    const nextState = stepAnomaly(runtime, {
      hasTriggerTransmission,
      operating,
      playing,
      elapsedMs: delta * 1000,
      anyPoseObserved,
      transformedObserved,
    })
    if (nextState !== prevState) {
      onAnomalyState(nextState)
    }
    if (
      runtime.state === 'transformed' &&
      !guidanceNotified.current &&
      runtime.transformedElapsedMs >= staircaseAnomaly.guidanceDelayMs
    ) {
      guidanceNotified.current = true
      onGuidanceAvailable()
    }
    onPassageMix(doorOpen ? Math.max(0, Math.min(1, (player.z - 3.6) / 4.8)) : 0)

    if (debug && performance.now() >= nextReport.current) {
      nextReport.current = performance.now() + 250
      onDebug({
        x: camera.position.x, y: camera.position.y, z: camera.position.z,
        yaw: camera.rotation.y, pitch: camera.rotation.x,
        calls: gl.info.render.calls, triangles: gl.info.render.triangles, dpr: gl.getPixelRatio(),
        bufferWidth: gl.getContext().drawingBufferWidth, bufferHeight: gl.getContext().drawingBufferHeight,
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
  lampFluctuateId: number
  onFocusControl?: (control: 'frequency' | 'gain') => void
  canvas: RefObject<HTMLCanvasElement | null>
  captureRef?: RefObject<(() => Promise<boolean>) | null>
  onReady: () => void
  onFailure: () => void
}

function CaptureBridge({ captureRef }: { captureRef?: RefObject<(() => Promise<boolean>) | null> }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    if (!captureRef) return
    captureRef.current = async () => {
      const payload = await captureRendererPng(gl, scene, camera)
      if (!payload) return false
      saveLocalPhotograph(payload, formatPhotoFilename('receiver'))
      return true
    }
    return () => { captureRef.current = null }
  }, [captureRef, gl, scene, camera])
  return null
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

export function WorldCanvas({
  canvas, captureRef, onReady, onFailure, dpr, quality, hidden, instrument, lampFluctuateId, onFocusControl, ...view
}: WorldProps) {
  return (
    <Canvas
      dpr={dpr}
      gl={receiverRenderConfig}
      shadows={quality === 'high' ? staticPracticalShadows : false}
      camera={{ near: 0.07, far: 390, fov: 58 }}
      frameloop={hidden ? 'never' : view.playing || view.operating ? 'always' : 'demand'}
    >
      <CanvasLifecycle canvas={canvas} onReady={onReady} onFailure={onFailure} />
      <CaptureBridge captureRef={captureRef} />
      <Receiver
        quality={quality}
        active={view.operating}
        instrument={instrument}
        onFocusControl={onFocusControl}
        anomalyState={view.anomalyState}
        doorOpen={view.doorOpen}
        lampFluctuateId={lampFluctuateId}
      />
      <PlayerView {...view} />
    </Canvas>
  )
}
