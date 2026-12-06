import { NoColorSpace, SRGBColorSpace } from 'three'
import { expect, it } from 'vitest'
import { makeConcreteMaps, makePropMap } from '../src/game/worlds/receiver/materialMaps'

it('decodes Receiver albedo as sRGB and samples surface data in linear space', () => {
  const concrete = makeConcreteMaps()
  const props = (['paving', 'wood', 'enamel', 'fabric'] as const).map(makePropMap)
  try {
    for (const albedo of [concrete.albedo, ...props]) expect(albedo.colorSpace).toBe(SRGBColorSpace)
    expect(concrete.normal.colorSpace).toBe(NoColorSpace)
    expect(concrete.specular.colorSpace).toBe(NoColorSpace)
    expect(concrete.albedo.image.width).toBe(256)
    expect(concrete.albedo.image.data?.every((value: number) => value > 100)).toBe(true)
  } finally {
    for (const texture of [...Object.values(concrete), ...props]) texture.dispose()
  }
})
