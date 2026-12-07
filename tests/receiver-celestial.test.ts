import { ClampToEdgeWrapping, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { describe, expect, it } from 'vitest'
import {
  createCosmicDustTexture, createGasGiantTexture, createRingProfileTexture,
} from '../src/game/rendering/celestial/celestialTextures'
import { CELESTIAL_SUNLIGHT, PLANET_CENTER, PLANET_RADIUS, RING_AXIS, RING_RADII } from '../src/game/rendering/celestial/GasGiant'
import { ORIGINAL_STAIR_BOUNDS, TRANSFORMED_ANCHORS, TRANSFORMED_STAIR_BOUNDS } from '../src/game/anomalies/visibility'

describe('Celestial procedural textures and planet configuration', () => {
  it('builds a seamless 512x256 cosmic dust texture with repeat wrapping on both axes', () => {
    const dust = createCosmicDustTexture()
    try {
      const image = dust.image as { width: number; height: number; data: Uint8Array }
      expect(image.width).toBe(512)
      expect(image.height).toBe(256)
      expect(image.data.length).toBe(512 * 256 * 4)
      expect(dust.wrapS).toBe(RepeatWrapping)
      expect(dust.wrapT).toBe(RepeatWrapping)
      expect(dust.minFilter).toBe(LinearMipmapLinearFilter)
      expect(dust.generateMipmaps).toBe(true)
    } finally {
      dust.dispose()
    }
  })

  it('builds a seamless 1024x512 gas giant atmosphere map with zonal variance and relief', () => {
    const cloud = createGasGiantTexture()
    try {
      const image = cloud.image as { width: number; height: number; data: Uint8Array }
      expect(image.width).toBe(1024)
      expect(image.height).toBe(512)
      expect(cloud.wrapS).toBe(RepeatWrapping)
      expect(cloud.wrapT).toBe(ClampToEdgeWrapping)
      let minLum = 255
      let maxLum = 0
      for (let i = 0; i < image.data.length; i += 4) {
        minLum = Math.min(minLum, image.data[i])
        maxLum = Math.max(maxLum, image.data[i])
      }
      expect(maxLum - minLum).toBeGreaterThan(80)
    } finally {
      cloud.dispose()
    }
  })

  it('encodes C/B/Cassini/A/F divisions cleanly in the 512x2 radial ring texture', () => {
    const ring = createRingProfileTexture()
    try {
      const image = ring.image as { width: number; height: number; data: Uint8Array }
      expect(image.width).toBe(512)
      expect(image.height).toBe(2)
      const alphaAt = (t: number) => image.data[(Math.round(t * 511) * 4) + 3] / 255
      expect(alphaAt(0)).toBeLessThan(0.02)
      expect(alphaAt(1)).toBeLessThan(0.02)
      // B-ring peak density exceeds C-ring and Cassini division.
      expect(alphaAt(0.42)).toBeGreaterThan(0.35)
      expect(alphaAt(0.42)).toBeGreaterThan(alphaAt(0.10))
      expect(alphaAt(0.614)).toBeLessThan(0.06)
      expect(alphaAt(0.76)).toBeGreaterThan(0.20)
    } finally {
      ring.dispose()
    }
  })

  it('keeps planet and rings deep beyond the anomaly staircase and sunlit coherently', () => {
    expect(PLANET_CENTER.z).toBeLessThan(-200)
    expect(PLANET_RADIUS).toBeGreaterThan(35)
    expect(RING_RADII.x).toBeGreaterThan(PLANET_RADIUS)
    expect(RING_RADII.y).toBeGreaterThan(RING_RADII.x)
    expect(RING_AXIS.length()).toBeCloseTo(1, 5)
    expect(CELESTIAL_SUNLIGHT.length()).toBeCloseTo(1, 5)
    // Celestial geometry stays far beyond staircase anomaly bounds and anchors.
    expect(PLANET_CENTER.z + RING_RADII.y).toBeLessThan(TRANSFORMED_STAIR_BOUNDS.min.z)
    expect(PLANET_CENTER.z + RING_RADII.y).toBeLessThan(ORIGINAL_STAIR_BOUNDS.min.z)
    expect(TRANSFORMED_ANCHORS.length).toBeGreaterThan(0)
  })
})
