import castAlbedo from '../../../assets/materials/cast-albedo.webp?no-inline'
import castNormal from '../../../assets/materials/cast-normal.webp?no-inline'
import castRoughness from '../../../assets/materials/cast-roughness.webp?no-inline'
import pavingAlbedo from '../../../assets/materials/paving-albedo.webp?no-inline'
import pavingNormal from '../../../assets/materials/paving-normal.webp?no-inline'
import pavingRoughness from '../../../assets/materials/paving-roughness.webp?no-inline'
import timberAlbedo from '../../../assets/materials/timber-albedo.webp?no-inline'
import timberNormal from '../../../assets/materials/timber-normal.webp?no-inline'
import timberRoughness from '../../../assets/materials/timber-roughness.webp?no-inline'
import upholsteryAlbedo from '../../../assets/materials/upholstery-albedo.webp?no-inline'
import upholsteryNormal from '../../../assets/materials/upholstery-normal.webp?no-inline'
import enamelAlbedo from '../../../assets/materials/enamel-albedo.webp?no-inline'
import enamelNormal from '../../../assets/materials/enamel-normal.webp?no-inline'
import enamelRoughness from '../../../assets/materials/enamel-roughness.webp?no-inline'
import type { SurfaceDefinition } from '../../rendering/materials/surfaceLibrary'

export const surfaceProjection = {
  cast: { metres: [1.23, 1.23], stagger: true },
  distantCast: { metres: [2.4, 2.4], stagger: true },
  paving: { metres: [3, 3], stagger: true },
  desk: { metres: [1.5, 0.95], alongZ: true },
  ceiling: { metres: [2, 1.55], alongZ: true, stagger: true },
  upholstery: { metres: [0.27, 0.27] },
  enamel: { metres: [1, 1], stagger: true },
} as const

export const receiverSurfaces = {
  cast: {
    maps: { map: castAlbedo, normalMap: castNormal, roughnessMap: castRoughness },
    roughness: 1, normalStrength: 0.25,
  },
  distantCast: { maps: { map: castAlbedo }, roughness: 1, shading: 'diffuse' },
  paving: {
    maps: { map: pavingAlbedo, normalMap: pavingNormal, roughnessMap: pavingRoughness },
    roughness: 1, normalStrength: 0.20,
  },
  timber: {
    maps: { map: timberAlbedo, normalMap: timberNormal, roughnessMap: timberRoughness },
    roughness: 1, normalStrength: 0.23,
  },
  textile: {
    maps: { map: upholsteryAlbedo, normalMap: upholsteryNormal },
    roughness: 0.94, normalStrength: 0.42,
  },
  enamel: {
    maps: { map: enamelAlbedo, normalMap: enamelNormal, roughnessMap: enamelRoughness },
    roughness: 0.90, normalStrength: 0.15,
  },
  hardware: { roughness: 0.38, metalness: 0.6, shading: 'pbr' },
  bakelite: { roughness: 0.50, shading: 'pbr' },
  rubber: { roughness: 0.94 },
} satisfies Record<string, SurfaceDefinition>
