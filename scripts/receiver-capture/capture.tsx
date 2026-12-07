import { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { receiverRenderConfig, staticPracticalShadows } from '../../src/game/rendering/receiverRenderConfig'
import { previewFov, previewPosition, previewTarget } from '../../src/game/rendering/Vista'
import { renderScale, type Quality } from '../../src/game/state/settings'
import { Receiver } from '../../src/game/worlds/receiver/Receiver'
import { EYE_HEIGHT, type Triplet } from '../../src/game/worlds/receiver/layout'
import { createTraversal } from './traversal'
import { createReceiverSignal } from '../../src/game/signal/receiverSignal'
import { InstrumentPanel } from '../../src/ui/InstrumentPanel'
import type { Instrument } from '../../src/ui/useInstrument'
import '../../src/style.css'

const poses: Record<string, { eye: Triplet; target: Triplet }> = {
  workstation: { eye: [-2.55, 1.70, 1.27], target: [-4.83, 1.03, -0.88] },
  vista: { eye: [-4.19, 1.70, 0.72], target: [1.55, 2.26, -11] },
  entrance: { eye: [-8.36, 1.70, 3.48], target: [-3.96, 1.59, 2.91] },
  exit: { eye: [4.82, 1.70, 1.45], target: [1.92, 1.33, 4.01] },
  receiver: { eye: [-3.16, 1.52, -0.83], target: [-4.81, 1.17, -1.34] },
  planet: { eye: [0.35, 1.70, -4.23], target: [-9, 28, -227] },
  warm: { eye: [-2.70, 1.70, -2.63], target: [-4.85, 1.05, -0.84] },
  threshold: { eye: [-3.94, 1.78, 1.23], target: [0.72, 1.87, -11] },
  hero: { eye: previewPosition.toArray(), target: previewTarget.toArray() },
}
const cinematicPoses: typeof poses = {
  'stair-original': { eye: [0.62, 1.70, -4.2], target: [9.5, 2.7, -18] },
  'stair-transformed': { eye: [0.62, 1.70, -4.2], target: [9.5, 2.7, -18] },
  passage: { eye: [3.25, 1.70, 5.65], target: [3.25, 1.55, 10.38] },
}
const materialPoses: typeof poses = {
  'chair-floor': { eye: [-2.80, 1.55, 0.75], target: [-3.58, 0.42, -0.35] },
  cabinet: { eye: [1.45, 1.63, 2.15], target: [-0.25, 1.14, 3.88] },
  'wall-detail': { eye: [-4.08, 1.84, -2.02], target: [-5.65, 1.53, -0.81] },
  'timber-detail': { eye: [-3.95, 1.26, 0.44], target: [-4.91, 0.80, -0.38] },
}
const instrumentPose = { eye: [-3.64, 1.31, -1.33], target: [-4.80, 1.135, -1.33] } satisfies typeof poses[string]
const propPoses: typeof poses = {
  chair: { eye: [-2.65, 1.25, -1.12], target: [-3.52, 0.5, -0.24] },
  joinery: { eye: [-3.51, 1.00, 0.30], target: [-4.59, 0.50, -0.67] },
  'lamp-headphones': { eye: [-4.00, 1.43, 0.66], target: [-5.04, 1.18, -0.06] },
  'active-tuning': instrumentPose, 'recovered-display': instrumentPose,
  artifacts: { eye: [-3.77, 1.52, 0.30], target: [-4.65, 0.86, -0.94] },
}
const cosmosPoses: typeof poses = {
  'workstation-exterior': { eye: [-4.05, 1.66, 2.35], target: [-1.45, 2.05, -14] },
  planet: { eye: [0.0, 1.70, -4.85], target: [0.0, 30, -233] },
  rings: { eye: [-1.45, 1.70, -4.85], target: [0.0, 30, -233] },
  'distant-structures': { eye: [-1.75, 1.70, -4.85], target: [16, 6, -58] },
  parapet: { eye: [-0.25, 1.70, -4.88], target: [0.2, 7.0, -40] },
  'east-vista': { eye: [4.95, 1.70, -3.45], target: [-0.8, 6.0, -42] },
}
const cosmosFov: Record<string, number> = {
  'workstation-exterior': 62,
  planet: 46,
  rings: 42,
  'distant-structures': 56,
  parapet: 62,
  'east-vista': 60,
}
const query = new URLSearchParams(location.search)
const view = query.get('view') ?? ''
const pose = cosmosPoses[view] ?? propPoses[view] ?? materialPoses[view] ?? cinematicPoses[view] ?? poses[view] ?? poses.vista
const qualityParam = query.get('quality')
const quality: Quality = qualityParam === 'high' || qualityParam === 'standard' ? qualityParam : 'low'
const traversalSeconds = query.get('view') === 'traversal' ? Number(query.get('seconds')) || 180 : 0

function instrumentFixture(recovered: boolean): Instrument {
  const signal = createReceiverSignal()
  const frequency = recovered ? 448 : 440
  const gain = 75
  signal.analyze(frequency, gain / 100, 431)
  return {
    frequency, gain, signal, recovered, muted: true, recoveredIds: recovered ? ['001'] : [],
    reading: { status: recovered ? 'Transmission 001 recovered' : 'Carrier detected', quality: 72, held: 0 },
    tune() {}, amplify() {}, resetInstrument() {}, async toggleAudio() {},
  }
}

const instrument = pose === instrumentPose ? instrumentFixture(view === 'recovered-display') : undefined

function percentile(values: number[], proportion: number) {
  const ordered = values.slice().sort((a, b) => a - b)
  if (proportion === 0.5 && ordered.length % 2 === 0) return (ordered[ordered.length / 2 - 1] + ordered[ordered.length / 2]) / 2
  return ordered[Math.ceil(ordered.length * proportion) - 1]
}

function Capture() {
  const camera = useThree((state) => state.camera)
  const route = useRef(createTraversal()).current
  const sample = useRef({
    count: 0, previous: 0, start: 0, elapsed: 0, calls: 0, triangles: 0,
    initialRenders: [] as number[], intervals: [] as number[], minutes: [] as number[][],
  })
  useLayoutEffect(() => {
    if (traversalSeconds) {
      camera.position.set(route.player.x, EYE_HEIGHT, route.player.z)
      camera.rotation.set(0, route.player.yaw, 0, 'YXZ')
    } else {
      camera.position.set(...pose.eye)
      camera.lookAt(...pose.target)
    }
  }, [camera, route])
  useFrame(({ gl, scene, camera: activeCamera, setFrameloop }, delta) => {
    const stats = sample.current
    if (traversalSeconds && stats.count >= 20) {
      route.step(delta)
      activeCamera.position.set(route.player.x, EYE_HEIGHT, route.player.z)
      activeCamera.rotation.set(route.player.pitch, route.player.yaw, 0, 'YXZ')
    }
    const renderStart = performance.now()
    gl.render(scene, activeCamera)
    const renderMs = performance.now() - renderStart
    const initialRenders = stats.initialRenders
    if (initialRenders.length < 20) initialRenders.push(renderMs)
    const now = performance.now()
    if (++stats.count === 20) stats.start = now
    if (stats.count > 20) {
      const interval = now - stats.previous
      stats.elapsed = now - stats.start
      stats.intervals.push(interval)
      const minute = Math.floor((stats.previous - stats.start) / 60000)
      const minuteIntervals = stats.minutes[minute] ??= []
      minuteIntervals.push(interval)
      stats.calls = Math.max(stats.calls, gl.info.render.calls)
      stats.triangles = Math.max(stats.triangles, gl.info.render.triangles)
    }
    stats.previous = now
    if (traversalSeconds ? stats.elapsed < traversalSeconds * 1000
      : stats.intervals.length < 48 || (query.get('props') === '1' && stats.elapsed < 2200)) return
    const { intervals } = stats
    const context = gl.getContext()
    const extension = context.getExtension('WEBGL_debug_renderer_info')
    Object.assign(window, { captureResult: {
      ...(query.get('props') === '1' ? {
        propDecodeMs: performance.getEntriesByName('static-prop-decode').map((entry) => entry.duration),
      } : {}),
      textures: gl.info.memory.textures, programs: gl.info.programs?.length, initialRenderMs: initialRenders,
      calls: stats.calls, triangles: stats.triangles, dpr: gl.getPixelRatio(),
      buffer: [context.drawingBufferWidth, context.drawingBufferHeight],
      lampShadow: gl.shadowMap.enabled,
      antialias: context.getContextAttributes()?.antialias, samples: context.getParameter(context.SAMPLES),
      outputColorSpace: gl.outputColorSpace, toneMapping: gl.toneMapping, exposure: gl.toneMappingExposure,
      medianMs: percentile(intervals, 0.5), p95Ms: percentile(intervals, 0.95),
      ...(traversalSeconds ? {
        traversal: {
          ...route.result(), seconds: stats.elapsed / 1000, frames: intervals.length,
          over33Ms: intervals.filter((ms) => ms > 1000 / 30).length, longestMs: Math.max(...intervals),
          minutes: stats.minutes.map((values) => ({
            frames: values.length, medianMs: percentile(values, 0.5), p95Ms: percentile(values, 0.95),
          })),
        },
      } : {}),
      renderer: extension ? context.getParameter(extension.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER),
    } })
    setFrameloop('never')
  }, 1)
  return null
}

createRoot(document.getElementById('root')!).render(
  <>
  <Canvas dpr={renderScale(quality, devicePixelRatio, innerWidth, innerHeight)}
    gl={query.get('msaa') === '0' ? { ...receiverRenderConfig, antialias: false } : receiverRenderConfig}
    shadows={quality === 'high' && query.get('shadow') !== '0' ? staticPracticalShadows : false}
    camera={{ near: 0.07, far: 390, fov: cosmosFov[view] ?? (pose === poses.hero ? previewFov : pose === poses.threshold ? 64 : pose === instrumentPose ? 46 : 58) }}>
    <Receiver quality={quality} active={Boolean(instrument)} instrument={instrument}
      anomalyState={view === 'passage' ? 'resolved' : view === 'stair-transformed' ? 'transformed' : 'dormant'}
      doorOpen={view === 'passage'} />
    <Capture />
  </Canvas>
  {instrument && <InstrumentPanel instrument={instrument} exit={() => {}} />}
  </>,
)
