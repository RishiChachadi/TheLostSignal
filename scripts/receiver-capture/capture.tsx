import { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { renderScale, type Quality } from '../../src/game/state/settings'
import { Receiver } from '../../src/game/worlds/receiver/Receiver'
import type { Triplet } from '../../src/game/worlds/receiver/layout'

const poses: Record<string, { eye: Triplet; target: Triplet }> = {
  workstation: { eye: [-2.55, 1.70, 1.27], target: [-4.83, 1.03, -0.88] },
  vista: { eye: [-4.19, 1.70, 0.72], target: [1.55, 2.26, -11] },
  entrance: { eye: [-8.36, 1.70, 3.48], target: [-3.96, 1.59, 2.91] },
  exit: { eye: [4.82, 1.70, 1.45], target: [1.92, 1.33, 4.01] },
  receiver: { eye: [-3.16, 1.52, -0.83], target: [-4.81, 1.17, -1.34] },
  planet: { eye: [0.35, 1.70, -4.23], target: [-9, 28, -227] },
  warm: { eye: [-2.70, 1.70, -2.63], target: [-4.85, 1.05, -0.84] },
  threshold: { eye: [-3.94, 1.78, 1.23], target: [0.72, 1.87, -11] },
}
const query = new URLSearchParams(location.search)
const pose = poses[query.get('view') ?? ''] ?? poses.vista
const qualityParam = query.get('quality')
const quality: Quality = qualityParam === 'high' || qualityParam === 'standard' ? qualityParam : 'low'

function Capture() {
  const camera = useThree((state) => state.camera)
  const sample = useRef({ count: 0, previous: 0, intervals: [] as number[] })
  useLayoutEffect(() => {
    camera.position.set(...pose.eye)
    camera.lookAt(...pose.target)
  }, [camera])
  useFrame(({ gl, scene, camera: activeCamera, setFrameloop }) => {
    gl.render(scene, activeCamera)
    const stats = sample.current
    const now = performance.now()
    if (++stats.count > 20) stats.intervals.push(now - stats.previous)
    stats.previous = now
    if (stats.intervals.length !== 48) return
    const sorted = stats.intervals.slice().sort((a, b) => a - b)
    const context = gl.getContext()
    const extension = context.getExtension('WEBGL_debug_renderer_info')
    const frames = gl.info.render
    Object.assign(window, { captureResult: {
      calls: frames.calls, triangles: frames.triangles, dpr: gl.getPixelRatio(),
      medianMs: (sorted[23] + sorted[24]) / 2, p95Ms: sorted[45],
      renderer: extension ? context.getParameter(extension.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER),
    } })
    setFrameloop('never')
  }, 1)
  return null
}

createRoot(document.getElementById('root')!).render(
  <Canvas dpr={renderScale(quality, devicePixelRatio, innerWidth, innerHeight)}
    gl={{ antialias: false, powerPreference: 'low-power', alpha: false, stencil: false }}
    camera={{ near: 0.07, far: 390, fov: pose === poses.threshold ? 64 : 58 }}>
    <Receiver quality={quality} />
    <Capture />
  </Canvas>,
)
