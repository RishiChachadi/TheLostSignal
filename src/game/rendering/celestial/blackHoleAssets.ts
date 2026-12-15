import {
  BackSide, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { randomGenerator } from '../staticGeometry'
import { createCosmicDustTexture } from './celestialTextures'
import { blackHoleFragment, blackHoleVertex } from './blackHoleShader'
import type { Quality } from '../../state/settings'

export const blackHoleCenter = [9, 29, -147] as const
export const blackHoleShadowRadius = 23.8
export const accretionNormal = [-0.245, 0.922, 0.300] as const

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
    const band = Math.abs(latitude - .49 + .12 * Math.sin(longitude * Math.PI * 2))
    const population = (0.24 + .60 / (1 + 85 * band * band))
      * (.82 + .18 * Math.cos((longitude - .14) * Math.PI * 8))
    if (random() > population) continue
    const x = Math.floor(longitude * width)
    const y = Math.floor(latitude * height)
    const intensity = .018 + random() ** 4.6 * .87
    const temperature = random()
    const tint = [.75 + .25 * temperature, .90 + .1 * (1 - temperature), 1 - temperature * .39]
    const dispersion = (.35 + 1.16 * intensity) * (.65 + .46 * random())
    const radius = intensity > .12 ? Math.ceil(2 * dispersion) : 0
    for (let dy = -radius; dy <= radius; dy++) {
      if (y + dy < 0 || y + dy >= height) continue
      for (let dx = -radius; dx <= radius; dx++) {
        const offset = ((y + dy) * width + (x + dx + width) % width) * 4
        const glow = intensity * Math.exp(-.85 * (dx * dx + dy * dy) / (dispersion * dispersion))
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
  const width = 512
  const height = 256
  const data = new Uint8Array(width * height * 4)
  const random = randomGenerator(50433)
  const phase = Array.from({ length: 6 }, () => random() * Math.PI * 2)
  for (let y = 0; y < height; y++) {
    const r = y / height
    for (let x = 0; x < width; x++) {
      const a = x / width * Math.PI * 2
      const curl = .25 * Math.sin(a * 3 + r * 8 + phase[0])
        + .11 * Math.sin(a * 13 - r * 25 + phase[1])
      const shear = a + .9 * Math.log(.27 + r)
      const fine = Math.sin(198 * r + 4 * shear + curl)
      const wake = .56 + .30 * Math.sin(5 * shear + 18 * r + phase[4])
      const offset = (y * width + x) * 4
      data[offset] = Math.round(255 * (.50 + .22 * Math.sin(89 * r + 2 * shear + curl)
        + .16 * Math.sin(134 * r - 5 * shear + phase[2]) + .09 * fine))
      data[offset + 1] = Math.round(255 * (.48 + .29 * Math.sin(52 * r + shear * 9 + phase[3])
        + .20 * Math.sin(24 * r - 13 * a + curl)))
      data[offset + 2] = Math.round(255 * (.46 + .27 * fine * wake
        + .19 * Math.sin(302 * r - 8 * shear + phase[5])))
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
