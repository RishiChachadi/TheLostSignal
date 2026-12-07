import { MeshStandardMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { createSurfaceLibrary } from '../src/game/rendering/materials/surfaceLibrary'
import { StaticGeometry } from '../src/game/rendering/staticGeometry'

afterEach(() => vi.unstubAllGlobals())

it('shares local images across surfaces and keeps packed data outside sRGB', () => {
  vi.stubGlobal('ImageData', class {
    constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
  })
  const library = createSurfaceLibrary({
    cast: {
      maps: { map: '/cast.webp', normalMap: '/normal.webp', roughnessMap: '/arm.webp',
        metalnessMap: '/arm.webp', aoMap: '/arm.webp' },
      roughness: 1,
    },
    exterior: { maps: { map: '/cast.webp' }, roughness: 1, shading: 'diffuse' },
  })
  try {
    const { cast, exterior } = library.materials.detailed
    expect(cast).toBeInstanceOf(MeshStandardMaterial)
    if (!(cast instanceof MeshStandardMaterial)) throw new Error('Expected a PBR material')
    expect(cast.map).toBe(exterior.map)
    expect(cast.map).toBe(library.materials.low.cast.map)
    expect(cast.map?.colorSpace).toBe(SRGBColorSpace)
    expect(cast.map?.wrapS).toBe(RepeatWrapping)
    expect(cast.normalMap?.colorSpace).toBe(NoColorSpace)
    expect(cast.roughnessMap?.colorSpace).toBe(NoColorSpace)
    expect(cast.roughnessMap).toBe(cast.metalnessMap)
    expect(cast.roughnessMap).toBe(cast.aoMap)
    expect(cast.normalMap?.image).toMatchObject({ width: 1, height: 1 })
  } finally {
    library.dispose()
  }
})

it('projects horizontal desk grain along the long side in physical metres', () => {
  const batch = new StaticGeometry({ metres: [2, 4], alongZ: true })
  batch.box([0, 0, 0], [4, 0.1, 2], '#ffffff')
  const geometry = batch.finish()
  try {
    const positions = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < normals.count; i++) {
      if (normals.getY(i) !== 1) continue
      expect(uv.getX(i)).toBe(positions.getZ(i) / 2)
      expect(uv.getY(i)).toBe(positions.getX(i) / 4)
    }
  } finally {
    geometry.dispose()
  }
})
