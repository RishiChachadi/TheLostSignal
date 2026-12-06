import { useEffect, useMemo } from 'react'
import {
  AdditiveBlending, BackSide, Color, DataTexture, DoubleSide, LinearFilter, RGBAFormat, RingGeometry,
  SRGBColorSpace, Vector3,
} from 'three'
import { randomGenerator } from './staticGeometry'

const gradientTop = new Color('#151e27')
const gradientBase = new Color('#3c4e5b')
const gradientLight = new Color('#7696a9')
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
    float horizon = exp(-abs(direction.y + 0.12) * 2.2);
    float aperture = pow(max(dot(direction, normalize(vec3(-0.04, 0.05, -1.0))), 0.0), 5.0);
    vec3 color = mix(upper, base, horizon);
    color = mix(color, light, aperture * horizon * 0.82);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`
const planetVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vLatitude;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vLatitude = normal.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const planetFragment = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vLatitude;
  uniform vec3 dark;
  uniform vec3 day;
  uniform vec3 rim;
  void main() {
    vec3 normal = normalize(vNormal);
    float sunlight = dot(normal, normalize(vec3(-0.85, 0.67, 0.17)));
    float lit = smoothstep(-0.28, 0.94, sunlight);
    float bands = 0.88 + 0.09 * sin(vLatitude * 29.0) + 0.04 * sin(vLatitude * 62.0);
    float limb = pow(1.0 - max(dot(normal, normalize(cameraPosition - vWorld)), 0.0), 4.4);
    gl_FragColor = vec4(mix(dark, day, lit * bands) + rim * limb * (0.23 + lit * 0.72), 1.0);
    #include <colorspace_fragment>
  }
`

function makeRings() {
  const inner = 43
  const outer = 73
  const geometry = new RingGeometry(inner, outer, 128)
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getY(i))
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5)
  }
  const width = 128
  const random = randomGenerator(366)
  const pixels = new Uint8Array(width * 4)
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1)
    const envelope = Math.min(1, t * 13, (1 - t) * 9)
    const gaps = (t > 0.375 && t < 0.42) || (t > 0.712 && t < 0.755)
    const streak = Math.sin(t * 42) * 0.075 + Math.sin(t * 147) * 0.043
    const opacity = gaps ? 0.028 : 0.28 + streak + random() * 0.055
    const tone = (t < 0.4 ? 155 : 194) + streak * 75
    pixels.set([tone * 0.87, tone * 0.95, tone, 255 * opacity * envelope], i * 4)
  }
  const texture = new DataTexture(pixels, width, 1, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return { geometry, texture }
}

export function Vista() {
  const rings = useMemo(makeRings, [])
  useEffect(() => () => {
    rings.geometry.dispose()
    rings.texture.dispose()
  }, [rings])
  const stars = useMemo(() => {
    const random = randomGenerator(12347)
    const positions = []
    for (let i = 0; i < 395; i++) {
      const azimuth = random() * Math.PI * 2
      const height = random() * 1.65 - 0.8
      const radius = Math.sqrt(1 - height * height) * 325
      positions.push(Math.cos(azimuth) * radius, height * 325, Math.sin(azimuth) * radius)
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
        <pointsMaterial color="#b1bcc1" size={0.67} opacity={0.39} transparent fog={false}
          depthWrite={false} blending={AdditiveBlending} />
      </points>
      <group position={[-12, 24, -227]}>
        <mesh rotation={[0.23, -0.16, -0.31]}>
          <sphereGeometry args={[35, 48, 32]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={planetFragment}
            uniforms={{
              dark: { value: new Color('#384b57') },
              day: { value: new Color('#839ca8') },
              rim: { value: new Color('#8faab9') },
            }}
          />
        </mesh>
        <mesh geometry={rings.geometry} rotation={[1.28, -0.069, -0.27]}>
          <meshBasicMaterial map={rings.texture} side={DoubleSide} transparent fog={false}
            depthWrite={false} forceSinglePass />
        </mesh>
      </group>
    </>
  )
}

export const previewPosition = new Vector3(-4.67, 1.95, 0.73)
export const previewTarget = new Vector3(0.44, 1.12, -9.5)
