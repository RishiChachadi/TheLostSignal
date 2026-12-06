import { useMemo } from 'react'
import { AdditiveBlending, BackSide, Color, DoubleSide, Vector3 } from 'three'
import { randomGenerator } from './staticGeometry'

const gradientTop = new Color('#0b131c')
const gradientBase = new Color('#30434f')
const gradientLight = new Color('#668698')
const skyVertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  uniform vec3 upper;
  uniform vec3 base;
  uniform vec3 light;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float horizon = exp(-abs(direction.y + 0.10) * 2.7);
    float aperture = pow(max(dot(direction, normalize(vec3(-0.37, -0.04, -1.0))), 0.0), 5.0);
    vec3 color = mix(upper, base, horizon);
    color = mix(color, light, aperture * horizon * 0.75);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`
const planetVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vView = -view.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * view;
  }
`
const planetFragment = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform vec3 dark;
  uniform vec3 day;
  uniform vec3 rim;
  void main() {
    vec3 normal = normalize(vNormal);
    float lit = pow(max(dot(normal, normalize(vec3(-0.7, 0.5, -0.35))), 0.0), 1.8);
    float bands = 0.84 + 0.1 * sin(normal.y * 20.0) + 0.06 * sin(normal.y * 49.0);
    float limb = pow(1.0 - max(dot(normal, normalize(vView)), 0.0), 3.5);
    gl_FragColor = vec4(mix(dark, day, lit * bands) + rim * limb * (0.12 + lit * 0.82), 1.0);
    #include <colorspace_fragment>
  }
`

export function Vista() {
  const stars = useMemo(() => {
    const random = randomGenerator(12347)
    const positions = []
    for (let i = 0; i < 430; i++) {
      const azimuth = random() * Math.PI * 2
      const height = random() * 1.65 - 0.8
      const radius = Math.sqrt(1 - height * height) * 295
      positions.push(Math.cos(azimuth) * radius, height * 295, Math.sin(azimuth) * radius)
    }
    return new Float32Array(positions)
  }, [])
  return (
    <>
      <mesh renderOrder={-2}>
        <sphereGeometry args={[355, 20, 12]} />
        <shaderMaterial
          side={BackSide} depthWrite={false} vertexShader={skyVertex} fragmentShader={skyFragment}
          uniforms={{ upper: { value: gradientTop }, base: { value: gradientBase }, light: { value: gradientLight } }}
        />
      </mesh>
      <points renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#82939c" size={0.39} opacity={0.36} transparent fog={false}
          depthWrite={false} blending={AdditiveBlending} />
      </points>
      <group position={[-7, 14, -137]} rotation={[0.21, -0.22, -0.28]}>
        <mesh>
          <sphereGeometry args={[20, 48, 32]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={planetFragment}
            uniforms={{
              dark: { value: new Color('#23343f') },
              day: { value: new Color('#768f9c') },
              rim: { value: new Color('#859eac') },
            }}
          />
        </mesh>
        <group rotation={[1.25, 0.15, 0.09]}>
          {([
            [22.3, 24, '#697f87', 0.27], [24.5, 29.7, '#a4b6b9', 0.40],
            [30.2, 32, '#526e7b', 0.62], [32.8, 36.9, '#819ca8', 0.43],
            [37.3, 38.1, '#8fa7ad', 0.26], [39.4, 40.0, '#65818d', 0.20],
          ] as const).map(([inner, outer, color, opacity]) => (
            <mesh key={inner}>
              <ringGeometry args={[inner, outer, 80]} />
              <meshBasicMaterial color={color} side={DoubleSide} transparent opacity={opacity}
                fog={false} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </>
  )
}

export const previewPosition = new Vector3(-4.67, 1.95, 0.73)
export const previewTarget = new Vector3(0.44, 1.12, -9.5)
