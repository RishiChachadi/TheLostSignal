import { Color, DoubleSide } from 'three'
import type { Triplet } from './layout'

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
  varying vec2 vUv;
  void main() {
    float width = mix(0.90, 0.47, vUv.y);
    float across = abs(vUv.x - 0.5) * 2.0 / width;
    float plume = pow(max(0.0, 1.0 - across * across), 3.1);
    float ends = smoothstep(0.0, 0.32, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
    gl_FragColor = vec4(tint, opacity * plume * ends);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const tint = new Color('#a3c3d3')
const shafts: { at: Triplet; angle: Triplet; size: [number, number]; strength: number }[] = [
  { at: [12.9, 12.4, -23], angle: [0, -0.16, -0.31], size: [13.6, 40], strength: 0.22 },
  { at: [35.3, 18.6, -52], angle: [0, -0.20, -0.27], size: [21, 54], strength: 0.13 },
]

export function CanyonHaze() {
  return <>{shafts.map(({ at, angle, size, strength }) => (
    <mesh key={at[0]} position={at} rotation={angle}>
      <planeGeometry args={size} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} side={DoubleSide} transparent depthWrite={false}
        forceSinglePass uniforms={{ tint: { value: tint }, opacity: { value: strength } }} />
    </mesh>
  ))}</>
}
