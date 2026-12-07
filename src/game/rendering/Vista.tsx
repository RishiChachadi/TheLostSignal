import { memo, useEffect, useMemo } from 'react'
import {
  AdditiveBlending, BackSide, Color, DataTexture, DoubleSide, Euler, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat,
  RingGeometry, SRGBColorSpace, Vector2, Vector3,
} from 'three'
import { randomGenerator } from './staticGeometry'

const skyTop = new Color('#101b31')
const skyBase = new Color('#345665')
const skyLight = new Color('#8aa9b6')
const planetDark = new Color('#172d44')
const planetDay = new Color('#738c9a')
const planetRim = new Color('#a9d7e3')
const planetCenter = new Vector3(0, 32, -233)
const planetRadius = 38
const ringRadii = new Vector2(42, 76)
const rotation = new Euler(-1.27, 0.08, 0.25, 'ZYX')
const ringAxis = new Vector3(0, 0, 1).applyEuler(rotation)
const sunlight = new Vector3(0.66, 0.68, 0.19).normalize()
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
  uniform sampler2D dust;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float horizon = exp(-abs(direction.y + 0.16) * 3.55);
    float lightwell = pow(max(dot(direction, normalize(vec3(0.65, 0.43, -1.0))), 0.0), 12.0);
    float farHaze = pow(max(dot(direction, normalize(vec3(-0.42, -0.31, -1.0))), 0.0), 5.0);
    vec3 color = mix(upper, base, horizon * 0.78);
    color = mix(color, light, lightwell * 0.70 + farHaze * 0.17);
    vec2 dustUv = vec2(atan(direction.x, -direction.z) * 0.159155 + 0.5, direction.y * 0.5 + 0.5);
    float cloud = texture2D(dust, dustUv).r;
    float structure = cloud * texture2D(dust, dustUv * vec2(3.0, 1.0) + vec2(0.12, 0.05)).r;
    float tilt = direction.y + direction.x * 0.36;
    float dustLane = exp(-abs(tilt - 0.26) * 8.0);
    float emberLane = exp(-abs(tilt + 0.02) * 13.0) * farHaze;
    color += vec3(0.014, 0.091, 0.093) * dustLane * structure
      + vec3(0.10, 0.052, 0.014) * emberLane * structure;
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
    float dayAmount = smoothstep(-0.14, 0.75, sunDot);
    float facing = max(dot(normal, normalize(cameraPosition - vWorld)), 0.0);
    float limb = pow(1.0 - facing, 5.1);
    vec3 local = vWorld - planet;
    float travel = -dot(local, axis) / dot(sun, axis);
    float ringRadius = length(local + sun * max(0.0, travel));
    float shadow = smoothstep(42.0, 49.0, ringRadius) * (1.0 - smoothstep(64.0, 74.0, ringRadius))
      * smoothstep(0.0, 4.0, travel);
    float bands = texture2D(terrain, vUv).r;
    vec3 color = mix(dark, day * (0.50 + bands * 0.72), dayAmount * (1.0 - shadow * 0.40));
    color += rim * limb * (0.13 + 0.77 * smoothstep(-0.32, 0.56, sunDot));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const atmosphereFragment = /* glsl */ `
  uniform vec3 sun;
  uniform vec3 rim;
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec3 normal = normalize(vNormal);
    float facing = abs(dot(normal, normalize(cameraPosition - vWorld)));
    float sunward = smoothstep(-0.48, 0.67, dot(normal, sun));
    float opacity = smoothstep(0.0, 0.22, facing) * (0.025 + sunward * 0.12);
    gl_FragColor = vec4(rim, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const ringFragment = /* glsl */ `
  uniform sampler2D bands;
  uniform vec3 planet;
  uniform vec3 sun;
  uniform float radius;
  uniform vec2 radii;
  varying vec3 vWorld;
  void main() {
    vec3 local = vWorld - planet;
    float radialUv = (length(local) - radii.x) / (radii.y - radii.x);
    vec4 ring = texture2D(bands, vec2(radialUv, 0.5));
    float along = -dot(local, sun);
    float proximity = length(local + sun * max(0.0, along));
    float umbra = (1.0 - smoothstep(radius - 3.0, radius + 4.0, proximity)) * smoothstep(0.0, 2.0, along);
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
  const geometry = new RingGeometry(ringRadii.x, ringRadii.y, 100)
  const width = 160
  const random = randomGenerator(366)
  const pixels = new Uint8Array(width * 4)
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1)
    const edges = Math.min(1, t * 7, (1 - t) * 9)
    const gap = Math.exp(-Math.pow((t - 0.63) * 33, 2)) * 0.73
    const filaments = Math.sin(t * 74) * 0.072 + Math.sin(t * 132) * 0.027
    const opacity = Math.max(0, (0.31 + filaments + random() * 0.021) * edges * (1 - gap))
    const tone = 164 + t * 32 + filaments * 120
    pixels.set([tone * 0.91, tone * 0.98, tone, 255 * opacity], i * 4)
  }
  const texture = new DataTexture(pixels, width, 1, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return { geometry, texture }
}

function makeDustMap() {
  const width = 128
  const height = 64
  const pixels = new Uint8Array(width * height * 4)
  const random = randomGenerator(719)
  for (let y = 0; y < height; y++) {
    const latitude = y / (height - 1) * Math.PI
    for (let x = 0; x < width; x++) {
      const longitude = x / width * Math.PI * 2
      const curl = Math.sin(longitude * 4 + latitude * 8) * 0.8
      const cloud = 92 + 67 * Math.sin(longitude * 3 - latitude * 4 + curl)
        + 30 * Math.cos(longitude * 8 + latitude * 19 + curl) + random() * 15
      pixels.set([cloud, 0, 0, 255], (y * width + x) * 4)
    }
  }
  const texture = new DataTexture(pixels, width, height, RGBAFormat)
  texture.wrapS = RepeatWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const starVertex = /* glsl */ `
  attribute float brightness;
  varying float sparkle;
  void main() {
    sparkle = brightness;
    gl_PointSize = 1.8 + brightness * 2.2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const starFragment = /* glsl */ `
  varying float sparkle;
  void main() {
    float disc = 1.0 - smoothstep(0.04, 0.48, length(gl_PointCoord - 0.5));
    vec3 tint = mix(vec3(0.29, 0.45, 0.59), vec3(0.70, 0.79, 0.83), sparkle);
    gl_FragColor = vec4(tint, disc * (0.16 + sparkle * 0.61));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const Vista = memo(function Vista() {
  const rings = useMemo(makeRings, [])
  const terrain = useMemo(terrainMap, [])
  const dust = useMemo(makeDustMap, [])
  const sky = useMemo(() => ({ ...skyUniforms, dust: { value: dust } }), [dust])
  const planetUniforms = useMemo(() => ({
    planet: { value: planetCenter }, sun: { value: sunlight }, axis: { value: ringAxis }, terrain: { value: terrain },
    dark: { value: planetDark }, day: { value: planetDay }, rim: { value: planetRim },
  }), [terrain])
  const ringUniforms = useMemo(() => ({
    bands: { value: rings.texture }, planet: { value: planetCenter }, sun: { value: sunlight },
    radius: { value: planetRadius }, radii: { value: ringRadii },
  }), [rings])
  useEffect(() => () => {
    terrain.dispose()
    dust.dispose()
    rings.geometry.dispose()
    rings.texture.dispose()
  }, [rings, terrain, dust])
  const stars = useMemo(() => {
    const random = randomGenerator(12347)
    const positions = []
    const brightness = []
    for (let i = 0; i < 1700; i++) {
      const azimuth = i < 450 ? random() * Math.PI * 2 : (random() - 0.5) * 2.6 - Math.PI / 2
      const height = random() * 1.35 - 0.52
      const radius = Math.sqrt(1 - height * height) * 325
      positions.push(Math.cos(azimuth) * radius, height * 325, Math.sin(azimuth) * radius)
      brightness.push(0.16 + random() ** 4 * 0.84)
    }
    return { positions: new Float32Array(positions), brightness: new Float32Array(brightness) }
  }, [])
  return (
    <>
      {/* Draw the sky after opaque geometry so covered pixels skip its atmosphere shader. */}
      <mesh renderOrder={10}>
        <sphereGeometry args={[355, 20, 12]} />
        <shaderMaterial
          side={BackSide} depthWrite={false} vertexShader={skyVertex} fragmentShader={skyFragment}
          uniforms={sky}
        />
      </mesh>
      <points renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
          <bufferAttribute attach="attributes-brightness" args={[stars.brightness, 1]} />
        </bufferGeometry>
        <shaderMaterial vertexShader={starVertex} fragmentShader={starFragment}
          transparent depthWrite={false} blending={AdditiveBlending} />
      </points>
      <group position={planetCenter}>
        <mesh rotation={[0.21, -0.24, -0.29]}>
          <sphereGeometry args={[planetRadius, 48, 32]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={planetFragment} uniforms={planetUniforms} />
        </mesh>
        <mesh renderOrder={0}>
          <sphereGeometry args={[planetRadius * 1.031, 40, 24]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={atmosphereFragment}
            uniforms={planetUniforms} side={BackSide} transparent depthWrite={false} blending={AdditiveBlending} />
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
