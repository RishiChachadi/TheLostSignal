import castAlbedo from '../../../assets/materials/cast-albedo.webp?no-inline'
import castNormal from '../../../assets/materials/cast-normal.webp?no-inline'
import castRoughness from '../../../assets/materials/cast-roughness.webp?no-inline'
import pavingAlbedo from '../../../assets/materials/paving-albedo.webp?no-inline'
import pavingNormal from '../../../assets/materials/paving-normal.webp?no-inline'
import pavingRoughness from '../../../assets/materials/paving-roughness.webp?no-inline'
import type { SurfaceDefinition } from '../../rendering/materials/surfaceLibrary'

export const courtyardSurfaces = {
  sandstone: {
    maps: { map: castAlbedo, normalMap: castNormal, roughnessMap: castRoughness },
    roughness: 0.96,
    normalStrength: 0.22,
  },
  paving: {
    maps: { map: pavingAlbedo, normalMap: pavingNormal, roughnessMap: pavingRoughness },
    roughness: 0.92,
    normalStrength: 0.18,
  },
} satisfies Record<string, SurfaceDefinition>
