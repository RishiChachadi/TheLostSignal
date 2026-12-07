import { memo, useMemo } from 'react'
import { AdditiveBlending, Vector3 } from 'three'
import { randomGenerator } from '../staticGeometry'

const starVertex = /* glsl */ `
  attribute float brightness;
  attribute vec3 starTint;
  varying float vBrightness;
  varying vec3 vTint;

  void main() {
    vBrightness = brightness;
    vTint = starTint;
    gl_PointSize = clamp(1.5 + brightness * 3.3, 1.5, 4.8);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const starFragment = /* glsl */ `
  varying float vBrightness;
  varying vec3 vTint;

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float r = length(centered);
    if (r > 0.5) discard;
    float core = exp(-r * r * 24.0);
    float halo = (1.0 - smoothstep(0.06, 0.5, r)) * 0.42;
    float intensity = 0.45 + vBrightness * 1.45;
    float alpha = (core * 0.90 + halo) * (0.28 + vBrightness * 0.72);
    gl_FragColor = vec4(vTint * intensity, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const SPECTRAL_PALETTE: readonly [number, number, number][] = [
  [0.64, 0.78, 0.96], // Cool blue-white
  [0.86, 0.90, 0.95], // Ivory A/F
  [0.95, 0.83, 0.67], // Warm pale gold
  [0.52, 0.65, 0.80], // Faint distant blue-slate
]

export const Starfield = memo(function Starfield() {
  const stars = useMemo(() => {
    const random = randomGenerator(12347)
    const count = 2400
    const radius = 336
    const positions = new Float32Array(count * 3)
    const brightness = new Float32Array(count)
    const tints = new Float32Array(count * 3)

    // Align 42% of fainter stars loosely with the tilted galactic dust plane.
    const galPole = new Vector3(0.42, 0.72, 0.55).normalize()
    const galRight = new Vector3(0, 1, 0).cross(galPole).normalize()
    const galUp = galPole.clone().cross(galRight).normalize()
    const dir = new Vector3()

    for (let i = 0; i < count; i++) {
      if (i < count * 0.42) {
        const lon = random() * Math.PI * 2
        const lat = (random() + random() + random() - 1.5) * 0.32
        const cosLat = Math.cos(lat)
        dir
          .copy(galRight).multiplyScalar(Math.cos(lon) * cosLat)
          .addScaledVector(galUp, Math.sin(lon) * cosLat)
          .addScaledVector(galPole, Math.sin(lat))
          .normalize()
      } else {
        const theta = random() * Math.PI * 2
        const z = random() * 2 - 1
        const ring = Math.sqrt(Math.max(0, 1 - z * z))
        dir.set(Math.cos(theta) * ring, z, Math.sin(theta) * ring)
      }

      positions[i * 3] = dir.x * radius
      positions[i * 3 + 1] = dir.y * radius
      positions[i * 3 + 2] = dir.z * radius

      const mag = 0.11 + Math.pow(random(), 4.4) * 0.89
      brightness[i] = mag

      const spectralRoll = random()
      const tint = spectralRoll < 0.24
        ? SPECTRAL_PALETTE[0]
        : spectralRoll < 0.62
          ? SPECTRAL_PALETTE[1]
          : spectralRoll < 0.84
            ? SPECTRAL_PALETTE[2]
            : SPECTRAL_PALETTE[3]

      tints[i * 3] = tint[0]
      tints[i * 3 + 1] = tint[1]
      tints[i * 3 + 2] = tint[2]
    }

    return { positions, brightness, tints }
  }, [])

  return (
    /* Draw stars in the transparent pass after the opaque planet & piers write depth. */
    <points renderOrder={1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
        <bufferAttribute attach="attributes-brightness" args={[stars.brightness, 1]} />
        <bufferAttribute attach="attributes-starTint" args={[stars.tints, 3]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={starVertex}
        fragmentShader={starFragment}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  )
})
