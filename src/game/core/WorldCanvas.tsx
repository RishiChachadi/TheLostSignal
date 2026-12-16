import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Matrix4, PerspectiveCamera, Quaternion, Ray, Vector3 } from 'three'
import { captureRendererPng, formatPhotoFilename, saveLocalPhotograph } from './photography'
import {
  createAnomalyRuntime, staircaseAnomaly, stepAnomaly, type AnomalyState,
} from '../anomalies/anomaly'
import { VisibilityMonitor } from '../anomalies/visibility'
import { findInspectable, occluders as receiverOccluders } from '../interactions/inspect'
import { receiverRenderConfig, staticPracticalShadows } from '../rendering/receiverRenderConfig'
import { stepPlayer, type Player, type PlayerMotion } from './player'
import { movement, type Input } from './input'
import type { Quality } from '../state/settings'
import type { Instrument } from '../../ui/useInstrument'
import { BASIN_BOUNDS, WATER_Y } from '../worlds/memoryTide/layout'
import { resolveWorldSpawn } from '../worlds/registry'
import type { WorldDefinition, WorldId, WorldInspectable, SeatView, WorldRuntimeState } from '../worlds/types'

export interface Diagnostics {
  worldId: WorldId
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  grounded: boolean
  calls: number
  triangles: number
  geometries: number
  textures: number
  dpr: number
  bufferWidth: number
  bufferHeight: number
}

interface ViewProps {
  activeWorld: WorldDefinition
  player: Player
  playerMotion: PlayerMotion
  input: Input
  preview: boolean
  playing: boolean
  operating: boolean
  worldInstrument?: string
  seatedView: SeatView | null
  debug: boolean
  resetVersion: number
  hasTriggerTransmission: boolean
  anomalyState: AnomalyState
  doorOpen: boolean
  worldDiscoveries: readonly string[]
  restorationPhase?: WorldRuntimeState['restorationPhase']
  poseRef: { x: number; y: number; z: number }
  comfortRef: RefObject<HTMLDivElement | null>
  photoMode: boolean
  onAnomalyState: (state: AnomalyState) => void
  onGuidanceAvailable: () => void
  onAmbientMix: (mix: number, ambientHum: boolean, coldInterior?: boolean) => void
  onWorldWalk: (distance: number, x: number, z: number) => void
  onFootstep: (inWater: boolean) => void
  onTarget: (target: WorldInspectable | null) => void
  onInspect: (target: WorldInspectable) => void
  onDebug: (details: Diagnostics) => void
}

function PlayerView({
  activeWorld, player, playerMotion, input, preview, playing, operating, worldInstrument, seatedView, debug, resetVersion,
  hasTriggerTransmission, anomalyState, doorOpen, worldDiscoveries, restorationPhase, poseRef, comfortRef, photoMode, onAnomalyState, onGuidanceAvailable,
  onAmbientMix, onWorldWalk, onFootstep, onTarget, onInspect, onDebug,
}: ViewProps) {
  const ray = useRef(new Ray()).current
  const lastTarget = useRef<WorldInspectable | null>(null)
  const nextReport = useRef(0)
  const stride = useRef(0)
  const walkThresholdLock = useRef(false)
  const { camera, gl, invalidate, size } = useThree()
  const focus = useRef({ eye: new Vector3(), rotation: new Quaternion(), basis: new Matrix4() }).current
  const anomalyRuntime = useRef(createAnomalyRuntime(anomalyState))
  const visibility = useRef(new VisibilityMonitor()).current
  const guidanceNotified = useRef(false)
  const previewPos = useRef(new Vector3()).current
  const previewLook = useRef(new Vector3()).current
  const frame = useMemo(() => activeWorld.createViewFrame?.(), [activeWorld])
  const isReceiver = activeWorld.metadata.id === 'receiver'

  useEffect(() => {
    if (anomalyRuntime.current.state !== anomalyState) {
      anomalyRuntime.current = createAnomalyRuntime(anomalyState)
      guidanceNotified.current = false
    }
  }, [anomalyState])

  useEffect(() => {
    lastTarget.current = null
    stride.current = 0
    walkThresholdLock.current = false
  }, [activeWorld])

  useLayoutEffect(() => {
    if (operating) return
    const env = activeWorld.metadata.environment
    const previewConfig = activeWorld.metadata.preview
    if (camera instanceof PerspectiveCamera) {
      camera.zoom = 1
      if (camera.view?.enabled) camera.clearViewOffset()
      camera.fov = preview && previewConfig ? previewConfig.fov : env.fov
      camera.near = env.near
      camera.far = env.far
      camera.updateProjectionMatrix()
    }
    if (preview && previewConfig) {
      previewPos.set(...previewConfig.position)
      previewLook.set(...previewConfig.target)
      camera.position.copy(previewPos)
      camera.lookAt(previewLook)
    } else if (frame) {
      frame.place(camera, player, playerMotion.y + activeWorld.metadata.movement.eyeHeight, 0, true)
    } else {
      camera.position.set(player.x, playerMotion.y + activeWorld.metadata.movement.eyeHeight, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    }
    if (gl.shadowMap.enabled && !gl.shadowMap.autoUpdate) {
      gl.shadowMap.needsUpdate = true
    }
    invalidate()
  }, [
    camera, gl, invalidate, player, playerMotion, preview, resetVersion, size.width, size.height,
    operating, activeWorld, previewPos, previewLook, frame,
  ])

  useEffect(() => {
    if (!playing) {
      lastTarget.current = null
      stride.current = 0
    }
  }, [playing])

  useFrame(({ gl }, delta) => {
    if (operating && isReceiver && camera instanceof PerspectiveCamera) {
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
    if (worldInstrument) {
      activeWorld.placeInstrumentCamera?.(worldInstrument, camera, size.width, size.height)
      if (activeWorld.createAmbience) onWorldWalk(0, player.x, player.z)
      return
    }
    if (seatedView) {
      if (seatedView.freeLook) {
        camera.position.set(...seatedView.position)
        camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
        if (activeWorld.createAmbience) onWorldWalk(0, player.x, player.z)
        return
      }
      focus.eye.set(...seatedView.position)
      previewLook.set(...seatedView.target)
      focus.rotation.setFromRotationMatrix(focus.basis.lookAt(focus.eye, previewLook, camera.up))
      const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(delta, 0.08) * 6)
      camera.position.lerp(focus.eye, blend)
      camera.quaternion.slerp(focus.rotation, blend)
      return
    }
    if (!playing) return

    const runtimeState = { doorOpen, anomalyState, worldDiscoveries, restorationPhase }
    const collision = activeWorld.getCollision(runtimeState)
    const fallbackSpawn = resolveWorldSpawn(activeWorld.metadata)
    const [strafe, forward] = movement(input)
    const jumpRequested = input.jump
    input.jump = false

    const prevX = player.x
    const prevZ = player.z
    const prevGrounded = playerMotion.grounded

    stepPlayer(
      player, playerMotion, strafe, forward, jumpRequested, delta,
      collision, activeWorld.metadata.movement, fallbackSpawn,
    )

    poseRef.x = player.x
    poseRef.y = playerMotion.y
    poseRef.z = player.z

    if (activeWorld.createAmbience)
      onWorldWalk(playerMotion.grounded ? Math.hypot(player.x - prevX, player.z - prevZ) : 0, player.x, player.z)

    const inBasinWater =
      activeWorld.metadata.id === 'memory-tide' &&
      playerMotion.y < WATER_Y - 0.02 &&
      player.x >= BASIN_BOUNDS.minX && player.x <= BASIN_BOUNDS.maxX &&
      player.z >= BASIN_BOUNDS.minZ && player.z <= BASIN_BOUNDS.maxZ

    if ((player.x !== prevX || player.z !== prevZ) && playerMotion.grounded) {
      stride.current += Math.hypot(player.x - prevX, player.z - prevZ)
      if (stride.current >= 0.9) {
        stride.current -= 0.9
        onFootstep(inBasinWater)
      }
    } else if (!prevGrounded && playerMotion.grounded) {
      stride.current = 0
      onFootstep(inBasinWater)
    }

    const height = playerMotion.y + activeWorld.metadata.movement.eyeHeight
    if (frame) {
      const opacity = frame.place(camera, player, height, delta, reducedMotion.matches)
      if (comfortRef.current) comfortRef.current.style.opacity = String(photoMode ? 0 : opacity)
    } else {
      camera.position.set(player.x, height, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    }
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)

    const candidates = activeWorld.getInspectables(runtimeState)
    const target = activeWorld.inspect
      ? activeWorld.inspect(ray)
      : findInspectable(ray, candidates, collision.occluders) as WorldInspectable | null
    if (lastTarget.current !== target) {
      lastTarget.current = target
      onTarget(target)
    }
    if (input.inspect) {
      input.inspect = false
      if (target) {
        onInspect(target)
        if (target.artifact || target.connection || target.instrumentId) return
      }
    }

    // Continuous walk-through threshold support for unlocked portals without requiring KeyE.
    let insideAnyWalkZone = false
    for (const candidate of candidates) {
      const zone = candidate.connection?.walkZone
      if (!zone) continue
      const [[cx, cy, cz], [sx, sy, sz]] = zone
      const midY = playerMotion.y + 0.9
      const inside =
        Math.abs(player.x - cx) <= sx / 2 &&
        Math.abs(midY - cy) <= sy / 2 &&
        Math.abs(player.z - cz) <= sz / 2
      if (inside) {
        insideAnyWalkZone = true
        if (!walkThresholdLock.current) {
          walkThresholdLock.current = true
          onInspect(candidate)
          return
        }
      }
    }
    if (!insideAnyWalkZone) walkThresholdLock.current = false

    if (isReceiver) {
      const runtime = anomalyRuntime.current
      const prevState = runtime.state
      const { anyPoseObserved, transformedObserved } = visibility.evaluate(camera, receiverOccluders)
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
    }

    const mix = activeWorld.getAmbientMix?.({ x: player.x, y: playerMotion.y, z: player.z }, runtimeState) ?? 0
    const coldInterior = activeWorld.metadata.id === 'cold-storage' && mix < 0.2
    onAmbientMix(mix, isReceiver || coldInterior, coldInterior)

    if (debug && performance.now() >= nextReport.current) {
      nextReport.current = performance.now() + 250
      onDebug({
        worldId: activeWorld.metadata.id,
        x: player.x,
        y: height,
        z: player.z,
        yaw: player.yaw,
        pitch: player.pitch,
        grounded: playerMotion.grounded,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        dpr: gl.getPixelRatio(),
        bufferWidth: gl.getContext().drawingBufferWidth,
        bufferHeight: gl.getContext().drawingBufferHeight,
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

function CaptureBridge({
  captureRef, worldId,
}: {
  captureRef?: RefObject<(() => Promise<boolean>) | null>
  worldId: WorldId
}) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    if (!captureRef) return
    captureRef.current = async () => {
      const payload = await captureRendererPng(gl, scene, camera)
      if (!payload) return false
      saveLocalPhotograph(payload, formatPhotoFilename(worldId))
      return true
    }
    return () => { captureRef.current = null }
  }, [captureRef, gl, scene, camera, worldId])
  return null
}

function CanvasLifecycle({
  canvas, worldName, onReady, onFailure,
}: Pick<WorldProps, 'canvas' | 'onReady' | 'onFailure'> & { worldName: string }) {
  const { gl } = useThree()
  useEffect(() => {
    const element = gl.domElement
    element.setAttribute('aria-label', `First-person view of ${worldName}`)
  }, [gl, worldName])

  useEffect(() => {
    const element = gl.domElement
    const contextLost = (event: Event) => {
      event.preventDefault()
      onFailure()
    }
    canvas.current = element
    element.tabIndex = -1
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
  activeWorld, canvas, captureRef, onReady, onFailure, dpr, quality, hidden, instrument,
  lampFluctuateId, onFocusControl, ...view
}: Omit<WorldProps, 'poseRef' | 'comfortRef'>) {
  const comfortRef = useRef<HTMLDivElement>(null)
  const [reduced, setReduced] = useState(reducedMotion.matches)
  useEffect(() => {
    const update = () => setReduced(reducedMotion.matches)
    reducedMotion.addEventListener('change', update)
    return () => reducedMotion.removeEventListener('change', update)
  }, [])
  const Scene = activeWorld.Scene
  const env = activeWorld.metadata.environment
  const render = useMemo(() => activeWorld.render ? { ...receiverRenderConfig, antialias: activeWorld.render.antialias, toneMappingExposure: activeWorld.render.exposure } : receiverRenderConfig, [activeWorld])
  const poseRef = useRef({ x: view.player.x, y: view.playerMotion.y, z: view.player.z })
  poseRef.current.x = view.player.x
  poseRef.current.y = view.playerMotion.y
  poseRef.current.z = view.player.z
  return (
    <>
      <Canvas
        key={String(render.antialias)}
        dpr={dpr}
        flat={Boolean(activeWorld.createViewFrame)}
        gl={render}
        shadows={quality === 'high' && activeWorld.render?.shadows !== false ? staticPracticalShadows : false}
        camera={{ near: env.near, far: env.far, fov: env.fov }}
        frameloop={hidden ? 'never' : view.playing || view.operating ? 'always' : 'demand'}
      >
        <CanvasLifecycle canvas={canvas} worldName={activeWorld.metadata.name} onReady={onReady} onFailure={onFailure} />
        <CaptureBridge captureRef={captureRef} worldId={activeWorld.metadata.id} />
        <Scene
          quality={quality}
          operating={view.operating}
          running={view.playing || view.operating}
          reducedMotion={reduced}
          instrument={instrument}
          onFocusControl={onFocusControl}
          anomalyState={view.anomalyState}
          doorOpen={view.doorOpen}
          lampFluctuateId={lampFluctuateId}
          worldDiscoveries={view.worldDiscoveries}
          restorationPhase={view.restorationPhase}
          playerPoseRef={poseRef.current}
        />
        <PlayerView activeWorld={activeWorld} poseRef={poseRef.current} comfortRef={comfortRef} {...view} />
      </Canvas>
      {activeWorld.createViewFrame && view.playing && <div ref={comfortRef} className="gravity-comfort" aria-hidden="true" />}
    </>
  )
}
