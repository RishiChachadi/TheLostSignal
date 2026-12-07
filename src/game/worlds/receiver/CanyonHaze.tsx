import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import { Color, DoubleSide, ShaderMaterial } from 'three'
import type { Triplet } from './layout'

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragment = /* glsl */ `
  uniform vec3 tint;
  uniform float opacity;
  uniform float sway;
  varying vec2 vUv;
  void main() {
    float width = mix(0.92, 0.48, vUv.y);
    float across = abs(vUv.x - 0.5 + sway * 0.03 * sin(vUv.y * 3.14159)) * 2.0 / width;
    float plume = pow(max(0.0, 1.0 - across * across), 2.9);
    float ends = smoothstep(0.0, 0.34, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
    gl_FragColor = vec4(tint, opacity * plume * ends);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const shafts = [
  { at: [12.9, 12.4, -23] as Triplet, angle: [0, -0.16, -0.31] as Triplet, size: [14.0, 42] as [number, number],
    color: '#7da8b3', opacity: 0.13, phase: 0 },
  { at: [35.3, 18.6, -52] as Triplet, angle: [0, -0.20, -0.27] as Triplet, size: [22, 56] as [number, number],
    color: '#6b94a3', opacity: 0.085, phase: 1.7 },
  { at: [-14.0, 5.5, -68] as Triplet, angle: [0, 0.18, 0.22] as Triplet, size: [26, 62] as [number, number],
    color: '#577a8c', opacity: 0.065, phase: 3.1 },
]

export const CanyonHaze = memo(function CanyonHaze() {
  const matRefs = useRef<(ShaderMaterial | null)[]>([])
  const shaftUniforms = useMemo(
    () => shafts.map(({ color, opacity }) => ({
      tint: { value: new Color(color) },
      opacity: { value: opacity },
      sway: { value: 0 },
    })),
    [],
  )
  const clock = useRef(0)

  useFrame((_, delta) => {
    if (reducedMotionQuery.matches) return
    clock.current = (clock.current + Math.min(delta, 0.1) * 0.22) % (Math.PI * 2)
    for (let i = 0; i < shaftUniforms.length; i++) {
      const mat = matRefs.current[i]
      if (mat) mat.uniforms.sway.value = Math.sin(clock.current + shafts[i].phase)
    }
  })

  return (
    <>
      {shafts.map(({ at, angle, size }, index) => (
        <mesh key={at[0]} position={at} rotation={angle}>
          <planeGeometry args={size} />
          <shaderMaterial
            ref={(el) => { matRefs.current[index] = el }}
            vertexShader={vertex}
            fragmentShader={fragment}
            side={DoubleSide}
            transparent
            depthWrite={false}
            forceSinglePass
            uniforms={shaftUniforms[index]}
          />
        </mesh>
      ))}
    </>
  )
})
