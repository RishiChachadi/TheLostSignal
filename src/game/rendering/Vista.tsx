import { memo, useEffect, useMemo } from 'react'
import {
  AdditiveBlending, BackSide, Color, DataTexture, DoubleSide, Euler, LinearFilter, RGBAFormat,
  RingGeometry, SRGBColorSpace, Vector3,
} from 'three'
import { randomGenerator } from './staticGeometry'

const skyTop = new Color('#18232d')
const skyBase = new Color('#516a7c')
const skyLight = new Color('#9db7c4')
const planetDark = new Color('#314856')
const planetDay = new Color('#687f94')
const planetRim = new Color('#a8c3d3')
const planetCenter = new Vector3(-8, 29, -233)
const planetRadius = 34
const rotation = new Euler(1.23, -0.052, -0.29)
const ringAxis = new Vector3(0, 0, 1).applyEuler(rotation)
const sunlight = new Vector3(0.58, 0.77, 0.28).normalize()
const skyUniforms = { upper: { value: skyTop }, base: { value: skyBase }, light: { value: skyLight } }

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
    float horizon = exp(-abs(direction.y + 0.10) * 1.95);
    float lightwell = pow(max(dot(direction, normalize(vec3(0.56, 0.31, -1.0))), 0.0), 8.0);
    float coolBounce = pow(max(dot(direction, normalize(vec3(-0.23, -0.21, -1.0))), 0.0), 4.0);
    vec3 color = mix(upper, base, horizon * 0.88);
    color = mix(color, light, lightwell * 0.62 + coolBounce * 0.20);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const planetVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const planetFragment = /* glsl */ `
  uniform sampler2D terrain;
  uniform vec3 planet;
  uniform vec3 sun;
  uniform vec3 axis;
  uniform vec3 dark;
  uniform vec3 day;
  uniform vec3 rim;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec3 normal = normalize(vNormal);
    float sunDot = dot(normal, sun);
    float dayAmount = smoothstep(-0.19, 0.87, sunDot);
    float facing = max(dot(normal, normalize(cameraPosition - vWorld)), 0.0);
    float limb = pow(1.0 - facing, 5.8);
    vec3 local = vWorld - planet;
    float travel = -dot(local, axis) / dot(sun, axis);
    float ringRadius = length(local + sun * max(0.0, travel));
    float shadow = smoothstep(42.0, 49.0, ringRadius) * (1.0 - smoothstep(64.0, 74.0, ringRadius))
      * smoothstep(0.0, 4.0, travel);
    float bands = texture2D(terrain, vUv).r;
    vec3 color = mix(dark, day * (0.68 + bands * 0.43), dayAmount * (1.0 - shadow * 0.40));
    color += rim * limb * (0.10 + 0.63 * smoothstep(-0.3, 0.68, sunDot));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const ringFragment = /* glsl */ `
  uniform sampler2D bands;
  uniform vec3 planet;
  uniform vec3 sun;
  uniform float radius;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec4 ring = texture2D(bands, vUv);
    vec3 local = vWorld - planet;
    float along = -dot(local, sun);
    float proximity = length(local + sun * max(0.0, along));
    float umbra = 1.0 - smoothstep(radius - 3.0, radius + 4.0, proximity);
    gl_FragColor = vec4(ring.rgb * (1.0 - umbra * 0.66), ring.a * (1.0 - umbra * 0.38));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function terrainMap() {
  const width = 256
  const height = 128
  const pixels = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const lat = y / (height - 1)
    for (let x = 0; x < width; x++) {
      const longitude = (x / width) * Math.PI * 2
      const distortion = Math.sin(longitude * 4 + lat * 32) * 0.012
        + Math.cos(longitude * 9 - lat * 17) * 0.005
      const cloud = 143 + 35 * Math.sin((lat + distortion) * 51)
        + 20 * Math.cos((lat + distortion * 1.6) * 111) + 21 * Math.sin(lat * 15)
        + 13 * Math.sin(longitude * 14 + lat * 25)
      pixels.set([cloud, cloud, cloud, 255], (y * width + x) * 4)
    }
  }
  const texture = new DataTexture(pixels, width, height, RGBAFormat)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function makeRings() {
  const inner = 42
  const outer = 76
  const geometry = new RingGeometry(inner, outer, 100)
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getY(i))
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5)
  }
  const width = 160
  const random = randomGenerator(366)
  const pixels = new Uint8Array(width * 4)
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1)
    const edges = Math.min(1, t * 7, (1 - t) * 9)
    const gap = Math.exp(-Math.pow((t - 0.63) * 33, 2)) * 0.73
    const filaments = Math.sin(t * 74) * 0.072 + Math.sin(t * 190) * 0.035
    const opacity = Math.max(0, (0.19 + filaments + random() * 0.043) * edges * (1 - gap))
    const tone = 152 + t * 30 + filaments * 120
    pixels.set([tone * 0.88, tone * 0.96, tone, 255 * opacity], i * 4)
  }
  const texture = new DataTexture(pixels, width, 1, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return { geometry, texture }
}

export const Vista = memo(function Vista() {
  const rings = useMemo(makeRings, [])
  const terrain = useMemo(terrainMap, [])
  const planetUniforms = useMemo(() => ({
    planet: { value: planetCenter }, sun: { value: sunlight }, axis: { value: ringAxis }, terrain: { value: terrain },
    dark: { value: planetDark }, day: { value: planetDay }, rim: { value: planetRim },
  }), [terrain])
  const ringUniforms = useMemo(() => ({
    bands: { value: rings.texture }, planet: { value: planetCenter }, sun: { value: sunlight },
    radius: { value: planetRadius },
  }), [rings])
  useEffect(() => () => {
    terrain.dispose()
    rings.geometry.dispose()
    rings.texture.dispose()
  }, [rings, terrain])
  const stars = useMemo(() => {
    const random = randomGenerator(12347)
    const positions = []
    for (let i = 0; i < 265; i++) {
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
          uniforms={skyUniforms}
        />
      </mesh>
      <points renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#a6b5bd" size={0.55} opacity={0.32} transparent fog={false}
          depthWrite={false} blending={AdditiveBlending} />
      </points>
      <group position={planetCenter}>
        <mesh rotation={[0.21, -0.24, -0.29]}>
          <sphereGeometry args={[planetRadius, 48, 32]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={planetFragment} uniforms={planetUniforms} />
        </mesh>
        <mesh geometry={rings.geometry} rotation={rotation}>
          <shaderMaterial vertexShader={planetVertex} fragmentShader={ringFragment}
            side={DoubleSide} transparent depthWrite={false} forceSinglePass uniforms={ringUniforms} />
        </mesh>
      </group>
    </>
  )
})

export const previewPosition = new Vector3(-3.88, 1.74, 1.60)
export const previewTarget = new Vector3(-1.03, 1.92, -11)
export const previewFov = 68
