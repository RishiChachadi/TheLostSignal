import flagstoneAlbedo from '../../../assets/materials/flagstone-albedo.webp?no-inline'
import flagstoneNormal from '../../../assets/materials/flagstone-normal.webp?no-inline'
import flagstoneRoughness from '../../../assets/materials/flagstone-roughness.webp?no-inline'
import ornamentAlbedo from '../../../assets/materials/ornament-albedo.webp?no-inline'
import ornamentNormal from '../../../assets/materials/ornament-normal.webp?no-inline'
import ornamentRoughness from '../../../assets/materials/ornament-roughness.webp?no-inline'
import sandstoneAlbedo from '../../../assets/materials/sandstone-albedo.webp?no-inline'
import sandstoneNormal from '../../../assets/materials/sandstone-normal.webp?no-inline'
import sandstoneRoughness from '../../../assets/materials/sandstone-roughness.webp?no-inline'
import type { SurfaceDefinition } from '../../rendering/materials/surfaceLibrary'

export const courtyardProjection = {
  sandstone: { metres: [2.1, 1.65], stagger: true },
  flagstone: { metres: [2.5, 2.5], stagger: true },
  ornament: { metres: [2.2, 0.55] },
} as const

export const courtyardSurfaces = {
  sandstone: {
    maps: { map: sandstoneAlbedo, normalMap: sandstoneNormal, roughnessMap: sandstoneRoughness },
    roughness: 0.90,
    normalStrength: 0.78,
  },
  flagstone: {
    maps: { map: flagstoneAlbedo, normalMap: flagstoneNormal, roughnessMap: flagstoneRoughness },
    roughness: 0.84,
    normalStrength: 0.74,
  },
  ornament: {
    maps: { map: ornamentAlbedo, normalMap: ornamentNormal, roughnessMap: ornamentRoughness },
    roughness: 0.86,
    normalStrength: 1.15,
  },
  distantSandstone: {
    maps: { map: sandstoneAlbedo },
    roughness: 0.96,
    shading: 'diffuse',
  },
  concrete: {
    roughness: 0.92,
    shading: 'diffuse',
  },
  foliage: {
    roughness: 0.94,
    shading: 'diffuse',
  },
  brass: {
    roughness: 0.34,
    metalness: 0.64,
    shading: 'pbr',
  },
  paper: {
    roughness: 0.88,
    shading: 'diffuse',
  },
} satisfies Record<string, SurfaceDefinition>
