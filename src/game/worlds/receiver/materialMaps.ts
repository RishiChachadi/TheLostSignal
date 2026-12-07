import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace,
} from 'three'
import { randomGenerator } from '../../rendering/staticGeometry'

const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))

function lattice(width: number, height: number, random: () => number) {
  const grid = Array.from({ length: width * height }, random)
  const at = (x: number, y: number) => grid[(y % height) * width + x % width]
  return (u: number, v: number) => {
    const x = Math.floor(u * width)
    const y = Math.floor(v * height)
    const fx = u * width - x
    const fy = v * height - y
    const dx = fx * fx * (3 - 2 * fx)
    const dy = fy * fy * (3 - 2 * fy)
    const a = at(x, y) * (1 - dx) + at(x + 1, y) * dx
    const b = at(x, y + 1) * (1 - dx) + at(x + 1, y + 1) * dx
    return a * (1 - dy) + b * dy
  }
}

function map(pixels: Uint8Array, edge: number, color = true) {
  const texture = new DataTexture(pixels, edge, edge, RGBAFormat)
  if (color) texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function makeConcreteMaps() {
  const edge = 256
  const random = randomGenerator(7801)
  const aggregate = lattice(37, 43, random)
  const clouds = lattice(7, 5, random)
  const vertical = lattice(46, 4, random)
  const stains = lattice(15, 3, random)
  const flaws = lattice(8, 9, random)
  const albedo = new Uint8Array(edge * edge * 4)
  const roughness = new Uint8Array(albedo.length)
  const relief = new Float32Array(edge * edge)
  const normal = new Uint8Array(albedo.length)
  const joint = [0.09, 0.217, 0.365, 0.505, 0.687, 0.844, 0.944]
  const boards = [3, -7, 6, -4, 3, -2, 5, -3]

  for (let y = 0; y < edge; y++) {
    const v = y / edge
    for (let x = 0; x < edge; x++) {
      const u = x / edge
      const shapeU = u + 0.0022 * Math.sin(v * 22 + 2) + 0.0011 * Math.sin(v * 58)
      const nearest = joint.reduce((distance, position) => Math.min(distance, Math.abs(shapeU - position)), 1)
      const board = joint.filter((position) => shapeU >= position).length
      const seam = Math.exp(-nearest * 235)
      const edgeWear = Math.exp(-nearest * 65)
      const pore = aggregate(u, v)
      const mist = clouds(u, v)
      const discoloration = Math.max(0, stains(u, v) - 0.53) * (0.35 + 0.65 * mist)
      const grain = vertical(u, v)
      const crackU = 0.615 + 0.013 * Math.sin(v * 18.4) + 0.004 * Math.sin(v * 61)
      const crack = v > 0.36 && v < 0.73
        ? Math.max(0, 1 - Math.abs(u - crackU) * 390) * Math.sin((v - 0.36) * (Math.PI / 0.37))
        : 0
      const tone = 222 + boards[board] + (mist - 0.5) * 34 + (grain - 0.5) * 17 + (pore - 0.5) * 15
        - seam * 23 - edgeWear * 7 - discoloration * 44 - crack * 28 - (random() < 0.03 ? 11 : 0)
      const index = (y * edge + x) * 4
      const mineralTint = (mist - 0.45) * 8 + discoloration * 21
      albedo.set([clamp(tone + mineralTint), clamp(tone), clamp(tone - mineralTint - 1.5), 255], index)
      const specular = clamp(56 + pore * 47 + discoloration * 65 - edgeWear * 18)
      roughness.set([specular, specular, specular, 255], index)
      relief[index / 4] = pore * 0.22 + grain * 0.34 - seam * 0.37 - crack * 0.28 + flaws(u, v) * 0.16
    }
  }
  for (let y = 0; y < edge; y++) {
    for (let x = 0; x < edge; x++) {
      const dx = (relief[y * edge + (x + edge - 1) % edge] - relief[y * edge + (x + 1) % edge]) * 0.92
      const dy = (relief[((y + edge - 1) % edge) * edge + x] - relief[((y + 1) % edge) * edge + x]) * 0.92
      const length = Math.hypot(dx, dy, 1)
      normal.set([clamp(127.5 + 127.5 * dx / length), clamp(127.5 + 127.5 * dy / length),
        clamp(127.5 + 127.5 / length), 255], (y * edge + x) * 4)
    }
  }
  return { albedo: map(albedo, edge), normal: map(normal, edge, false), specular: map(roughness, edge, false) }
}

export function makePropMap(surface: 'wood' | 'enamel' | 'fabric' | 'paving') {
  const edge = 128
  const random = randomGenerator({ wood: 1029, enamel: 927, fabric: 631, paving: 373 }[surface])
  const low = lattice(8, 7, random)
  const grain = lattice(surface === 'wood' ? 57 : 18, surface === 'wood' ? 5 : 19, random)
  const pixels = new Uint8Array(edge * edge * 4)
  for (let y = 0; y < edge; y++) {
    for (let x = 0; x < edge; x++) {
      const u = x / edge
      const v = y / edge
      const mottle = low(u, v)
      const streak = grain(u, v)
      const dust = random()
      if (surface === 'wood') {
        const scratch = x % 23 === 0 && y % 51 > 36 ? 10 : 0
        const tone = 182 + 43 * streak + 20 * mottle + 7 * dust + scratch
        pixels.set([clamp(tone), clamp(tone - 3), clamp(tone - 8), 255], (y * edge + x) * 4)
      } else if (surface === 'enamel') {
        const stain = Math.max(0, mottle - 0.48) * streak
        const tone = 193 + 48 * streak + 16 * dust - stain * 31
        pixels.set([clamp(tone + stain * 21), clamp(tone), clamp(tone - stain * 22), 255], (y * edge + x) * 4)
      } else if (surface === 'fabric') {
        const weave = (x % 4 === 0 ? 14 : 0) + (y % 4 === 2 ? 15 : 0)
        const tone = clamp(176 + 31 * mottle + 23 * dust + weave)
        pixels.set([tone, tone, tone, 255], (y * edge + x) * 4)
      } else {
        const tone = clamp(190 + 35 * mottle + 17 * streak + 16 * dust - (dust < 0.028 ? 17 : 0))
        pixels.set([tone, tone, tone, 255], (y * edge + x) * 4)
      }
    }
  }
  return map(pixels, edge)
}
