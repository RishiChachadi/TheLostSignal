import {
  BackSide, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { randomGenerator } from '../staticGeometry'
import { createCosmicDustTexture } from './celestialTextures'
import { blackHoleFragment, blackHoleVertex } from './blackHoleShader'
import type { Quality } from '../../state/settings'

export const blackHoleCenter = [9, 12, -147] as const
export const blackHoleShadowRadius = 18
export const accretionNormal = [-0.287, 0.946, 0.149] as const

export const celestialTiers = {
  low: { detail: 0, atlasWidth: 1024, stars: 2800 },
  standard: { detail: 1, atlasWidth: 2048, stars: 5500 },
  high: { detail: 2, atlasWidth: 2048, stars: 8200 },
} as const satisfies Record<Quality, { detail: number; atlasWidth: number; stars: number }>

function atlas(width: number, height: number, pixels: Uint8Array, repeatY = false) {
  const map = new DataTexture(pixels, width, height)
  map.wrapS = RepeatWrapping
  if (repeatY) map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function createStarAtlas(quality: Quality) {
  const { atlasWidth: width, stars } = celestialTiers[quality]
  const height = width / 2
  const data = new Uint8Array(width * height * 4)
  const random = randomGenerator(88301)
  for (let i = 0; i < stars; i++) {
    const longitude = random()
    const latitude = random()
    if (Math.abs(latitude - 0.5 + 0.11 * Math.sin(longitude * Math.PI * 2)) > 0.17 && random() < 0.48) continue
    const x = Math.floor(longitude * width)
    const y = Math.floor(latitude * height)
    const intensity = 0.013 + random() ** 4 * 0.76
    const temperature = random()
    const tint = [0.77 + 0.23 * temperature, 0.88 + 0.12 * (1 - temperature), 1 - temperature * 0.41]
    const radius = intensity > 0.47 ? 2 : 0
    for (let dy = -radius; dy <= radius; dy++) {
      if (y + dy < 0 || y + dy >= height) continue
      for (let dx = -radius; dx <= radius; dx++) {
        const offset = ((y + dy) * width + (x + dx + width) % width) * 4
        const glow = intensity * Math.exp(-(dx * dx + dy * dy) * 1.55)
        for (let channel = 0; channel < 3; channel++) {
          data[offset + channel] = Math.max(data[offset + channel], Math.round(255 * glow * tint[channel]))
        }
        data[offset + 3] = 255
      }
    }
  }
  return atlas(width, height, data)
}

export function createAccretionAtlas() {
  const width = 256
  const height = 256
  const data = new Uint8Array(width * height * 4)
  const random = randomGenerator(50433)
  const phase = Array.from({ length: 6 }, () => random() * Math.PI * 2)
  for (let y = 0; y < height; y++) {
    const r = y / height
    for (let x = 0; x < width; x++) {
      const a = x / width * Math.PI * 2
      const warp = 0.16 * Math.sin(a * 3 + r * 7 + phase[0])
      const offset = (y * width + x) * 4
      data[offset] = Math.round(255 * (0.50 + 0.28 * Math.sin(95 * r + 3 * a + warp)
        + 0.14 * Math.sin(149 * r - 7 * a + phase[1])))
      data[offset + 1] = Math.round(255 * (0.5 + 0.3 * Math.sin(64 * r + 5 * a + phase[2])
        + 0.18 * Math.sin(27 * r - 11 * a + phase[3])))
      data[offset + 2] = Math.round(255 * (0.5 + 0.24 * Math.sin(221 * r + 9 * a + phase[4])
        + 0.22 * Math.sin(182 * r - 15 * a + phase[5])))
      data[offset + 3] = 255
    }
  }
  return atlas(width, height, data)
}

export function createBlackHoleRenderer(quality: Quality) {
  const stars = createStarAtlas(quality)
  const dust = createCosmicDustTexture()
  const filaments = createAccretionAtlas()
  const geometry = new SphereGeometry(330, 24, 16)
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    defines: { DETAIL: celestialTiers[quality].detail },
    uniforms: {
      stars: { value: stars },
      dust: { value: dust },
      filaments: { value: filaments },
      center: { value: new Vector3(...blackHoleCenter) },
      discNormal: { value: new Vector3(...accretionNormal).normalize() },
      shadowRadius: { value: blackHoleShadowRadius },
      drift: { value: 0 },
    },
    vertexShader: blackHoleVertex,
    fragmentShader: blackHoleFragment,
  })
  return {
    material, geometry,
    dispose() {
      geometry.dispose()
      material.dispose()
      stars.dispose()
      dust.dispose()
      filaments.dispose()
    },
  }
}
