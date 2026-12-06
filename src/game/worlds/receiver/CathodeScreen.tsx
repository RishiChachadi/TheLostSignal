import { radio } from './layout'

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragment = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vec2 centered = vUv - 0.5;
    vec2 barrel = centered * (1.0 + 0.16 * dot(centered, centered));
    vec2 nearest = abs(fract((barrel + 0.5) * vec2(8.0, 6.0) + 0.5) - 0.5);
    float grid = 1.0 - smoothstep(0.012, 0.047, min(nearest.x, nearest.y));
    float tube = 1.0 - smoothstep(0.21, 0.53, length(centered));
    float x = (barrel.x + 0.455) / 0.91;
    float trace = sin(x * 31.0 + 0.34 * sin(x * 11.0)) * 0.25
      * sin(clamp(x, 0.0, 1.0) * 3.14159);
    float signalDistance = barrel.y - trace;
    float distance = abs(signalDistance);
    float line = 1.0 - smoothstep(0.005, max(0.015, fwidth(signalDistance) * 0.74), distance);
    float trail = exp(-distance * 67.0);
    float edge = smoothstep(0.0, 0.055, x) * (1.0 - smoothstep(0.945, 1.0, x));
    float scan = 1.0 - 0.12 * sin(vUv.y * 270.0) * (1.0 - smoothstep(0.002, 0.014, fwidth(vUv.y)));
    float reflection = exp(-pow((centered.y - 0.27 + centered.x * 0.15) * 6.0, 2.0));
    vec3 base = vec3(0.010, 0.030, 0.024) * (0.45 + tube * 0.64);
    base += vec3(0.033, 0.058, 0.046) * grid * tube * 0.58;
    base += vec3(0.36, 0.72, 0.50) * (line * 0.51 + trail * 0.22) * edge * scan;
    base += vec3(0.034, 0.031, 0.023) * reflection * tube;
    gl_FragColor = vec4(base, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function CathodeScreen() {
  const [[, y, z]] = radio
  return <mesh position={[-4.8025, y + 0.045, z - 0.172]} rotation={[0, Math.PI / 2, 0]}>
    <planeGeometry args={[0.405, 0.233]} />
    <shaderMaterial vertexShader={vertex} fragmentShader={fragment} />
  </mesh>
}
