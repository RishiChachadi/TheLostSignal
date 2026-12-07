import {
  ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat,
} from 'three'
import { randomGenerator } from '../staticGeometry'

function fract(x: number) {
  return x - Math.floor(x)
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Tileable 2D periodic value noise (`periodX` wraps cleanly on [0, 1]).
 */
function createPeriodicNoise(periodX: number, periodY: number, seed: number) {
  const random = randomGenerator(seed)
  const grid = new Float32Array(periodX * periodY)
  for (let i = 0; i < grid.length; i++) grid[i] = random()

  return (u: number, v: number) => {
    const x = fract(u) * periodX
    const y = fract(v) * periodY
    const x0 = Math.floor(x) % periodX
    const y0 = Math.floor(y) % periodY
    const x1 = (x0 + 1) % periodX
    const y1 = (y0 + 1) % periodY
    const tx = x - Math.floor(x)
    const ty = y - Math.floor(y)
    const sx = tx * tx * (3 - 2 * tx)
    const sy = ty * ty * (3 - 2 * ty)
    const n00 = grid[y0 * periodX + x0]
    const n10 = grid[y0 * periodX + x1]
    const n01 = grid[y1 * periodX + x0]
    const n11 = grid[y1 * periodX + x1]
    const nx0 = n00 + (n10 - n00) * sx
    const nx1 = n01 + (n11 - n01) * sx
    return nx0 + (nx1 - nx0) * sy
  }
}

function fbmPeriodic(
  layers: readonly ((u: number, v: number) => number)[],
  weights: readonly number[],
  u: number,
  v: number,
) {
  let sum = 0
  let norm = 0
  for (let i = 0; i < layers.length; i++) {
    sum += layers[i](u, v) * weights[i]
    norm += weights[i]
  }
  return sum / norm
}

/**
 * Precomputed seamless 512x256 cosmic dust / nebula map.
 * Channels: R = broad cloud envelope, G = fine filament wisps, B = dark dust lanes, A = warm core clumps.
 */
export function createCosmicDustTexture() {
  const width = 512
  const height = 256
  const pixels = new Uint8Array(width * height * 4)

  const n1 = createPeriodicNoise(6, 4, 719)
  const n2 = createPeriodicNoise(12, 8, 1301)
  const n3 = createPeriodicNoise(24, 16, 2903)
  const n4 = createPeriodicNoise(48, 32, 4919)
  const nDark1 = createPeriodicNoise(10, 6, 6133)
  const nDark2 = createPeriodicNoise(22, 12, 8209)
  const octaves = [n1, n2, n3, n4]

  for (let y = 0; y < height; y++) {
    const v = y / height
    for (let x = 0; x < width; x++) {
      const u = x / width
      const warpU = fbmPeriodic(octaves, [0.55, 0.28, 0.12, 0.05], u + 0.13, v + 0.1) - 0.5
      const warpV = fbmPeriodic(octaves, [0.55, 0.28, 0.12, 0.05], u + 0.61, v + 0.35) - 0.5
      const broad = fbmPeriodic(octaves, [0.60, 0.25, 0.10, 0.05], u + warpU * 0.18, v + warpV * 0.16)
      const wisp = fbmPeriodic(octaves, [0.22, 0.35, 0.28, 0.15], u + warpU * 0.32, v + warpV * 0.28)
      const ridge = 1 - Math.abs(wisp * 2 - 1)
      const rift = nDark1(u + warpU * 0.22, v) * 0.62 + nDark2(u - warpV * 0.15, v) * 0.38
      const riftMask = smoothstep(0.46, 0.78, rift)
      const warmClump = smoothstep(0.48, 0.82, broad * 0.65 + ridge * 0.35)

      const i = (y * width + x) * 4
      pixels[i] = Math.round(smoothstep(0.28, 0.78, broad) * 255)
      pixels[i + 1] = Math.round(Math.pow(ridge, 1.45) * 255)
      pixels[i + 2] = Math.round(riftMask * 255)
      pixels[i + 3] = Math.round(warmClump * 255)
    }
  }

  const texture = new DataTexture(pixels, width, height, RGBAFormat)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/**
 * Precomputed 1024x512 seamless gas giant atmosphere texture.
 * Channels: R = zonal cloud luminance, G = cloud deck relief height, B = cool-vs-warm belt tint mask, A = 255.
 */
export function createGasGiantTexture() {
  const width = 1024
  const height = 512
  const pixels = new Uint8Array(width * height * 4)

  const warpA = createPeriodicNoise(8, 12, 911)
  const warpB = createPeriodicNoise(16, 24, 2441)
  const turb1 = createPeriodicNoise(24, 32, 4129)
  const turb2 = createPeriodicNoise(48, 64, 7351)
  const turb3 = createPeriodicNoise(96, 96, 9973)

  // Seeded atmospheric ovals / storm eddies (u0, v0, rx, ry, sign)
  const storms = [
    [0.24, 0.42, 0.055, 0.022, 1],
    [0.62, 0.59, 0.042, 0.017, -1],
    [0.78, 0.35, 0.036, 0.015, 1],
    [0.41, 0.66, 0.030, 0.013, 1],
  ] as const

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1)
    const polar = Math.abs(v - 0.5) * 2
    const polarHood = smoothstep(0.68, 0.98, polar)

    for (let x = 0; x < width; x++) {
      const u = x / width
      // Shear eddies distort zonal latitude gently without breaking seamless longitude wrap.
      const shear = (warpA(u, v) - 0.5) * 0.036 + (warpB(u + 0.31, v) - 0.5) * 0.016
      const lat = Math.max(0, Math.min(1, v + shear))

      // Equatorial bright zone, mid-latitude belts, high temperate bands, subtle fine striations.
      const macroBelts =
        0.52 +
        0.22 * Math.cos((lat - 0.5) * Math.PI * 5.2) +
        0.13 * Math.sin((lat - 0.12) * Math.PI * 11.4) +
        0.07 * Math.cos(lat * Math.PI * 23.0)
      const fineStreaks =
        (turb1(u * 1.0, lat) - 0.5) * 0.16 +
        (turb2(u * 1.0 + shear * 1.4, lat) - 0.5) * 0.12 +
        (turb3(u * 1.0 - shear * 0.8, lat) - 0.5) * 0.08

      let stormRelief = 0
      let stormTone = 0
      for (const [su, sv, rx, ry, polarity] of storms) {
        let du = Math.abs(u - su)
        if (du > 0.5) du = 1 - du
        const dv = v - sv
        const distSq = (du / rx) ** 2 + (dv / ry) ** 2
        if (distSq < 1.6) {
          const rim = Math.exp(-distSq * 2.2)
          const ringWall = Math.exp(-Math.pow(Math.sqrt(distSq) - 0.68, 2) * 14.0)
          stormTone += polarity * (rim * 0.20 + ringWall * 0.14)
          stormRelief += rim * 0.32 + ringWall * 0.22
        }
      }

      const luminance = Math.max(
        0.04,
        Math.min(1, macroBelts * (1 - polarHood * 0.38) + fineStreaks + stormTone),
      )
      const relief = Math.max(
        0,
        Math.min(1, 0.5 + fineStreaks * 1.7 + stormRelief + 0.08 * Math.sin(lat * Math.PI * 17.0)),
      )
      const zoneTint = Math.max(
        0,
        Math.min(1, smoothstep(0.32, 0.78, macroBelts + stormTone * 0.4) * (1 - polarHood * 0.65)),
      )

      const i = (y * width + x) * 4
      pixels[i] = Math.round(luminance * 255)
      pixels[i + 1] = Math.round(relief * 255)
      pixels[i + 2] = Math.round(zoneTint * 255)
      pixels[i + 3] = 255
    }
  }

  const texture = new DataTexture(pixels, width, height, RGBAFormat)
  texture.wrapS = RepeatWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/**
 * Precomputed 512x2 linear radial ring density and tint map (`t = 0` inner edge -> `t = 1` outer F-ring).
 * Linear color space so custom shaders apply lighting before tone mapping.
 */
export function createRingProfileTexture() {
  const width = 512
  const height = 2
  const pixels = new Uint8Array(width * height * 4)
  const random = randomGenerator(366)

  for (let i = 0; i < width; i++) {
    const t = i / (width - 1)
    const innerEdge = smoothstep(0.0, 0.055, t)
    const outerEdge = 1 - smoothstep(0.95, 1.0, t)

    // Major divisions: C-ring crepe veil, luminous B-ring, crisp Cassini Division, A-ring, Encke gap, delicate F-ring.
    const cRing = (1 - smoothstep(0.16, 0.22, t)) * (0.09 + 0.03 * Math.sin(t * 95))
    const bRingEnv = smoothstep(0.19, 0.25, t) * (1 - smoothstep(0.56, 0.59, t))
    const aRingEnv = smoothstep(0.645, 0.68, t) * (1 - smoothstep(0.915, 0.945, t))
    const cassini = 1 - Math.exp(-Math.pow((t - 0.614) / 0.022, 2)) * 0.95
    const encke = 1 - Math.exp(-Math.pow((t - 0.848) / 0.008, 2)) * 0.80
    const maxwellGap = 1 - Math.exp(-Math.pow((t - 0.215) / 0.008, 2)) * 0.45
    const fRing = Math.exp(-Math.pow((t - 0.965) / 0.007, 2)) * 0.22

    const ringlets =
      Math.sin(t * 140) * 0.042 +
      Math.cos(t * 270 + 0.7) * 0.026 +
      Math.sin(t * 490) * 0.014 +
      (random() - 0.5) * 0.015

    const densityBase = cRing + bRingEnv * (0.48 + ringlets) + aRingEnv * (0.34 + ringlets * 0.7) + fRing
    const alpha = Math.max(0, Math.min(0.62, densityBase * innerEdge * outerEdge * cassini * encke * maxwellGap))

    // Subtle radial mineral/ice variation: serene ivory/dust in dense B-ring, cool slate-ice in A and C rings.
    const warmth = bRingEnv * (0.52 + 0.22 * Math.sin(t * 58))
    const brightness = 0.66 + 0.24 * bRingEnv + 0.14 * aRingEnv + ringlets * 0.38
    const r = Math.max(0, Math.min(1, brightness * (0.85 + warmth * 0.12)))
    const g = Math.max(0, Math.min(1, brightness * (0.91 + warmth * 0.05)))
    const b = Math.max(0, Math.min(1, brightness * (0.98 - warmth * 0.04)))

    for (let row = 0; row < height; row++) {
      const idx = (row * width + i) * 4
      pixels[idx] = Math.round(r * 255)
      pixels[idx + 1] = Math.round(g * 255)
      pixels[idx + 2] = Math.round(b * 255)
      pixels[idx + 3] = Math.round(alpha * 255)
    }
  }

  const texture = new DataTexture(pixels, width, height, RGBAFormat)
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}
