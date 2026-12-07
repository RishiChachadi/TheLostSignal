import { readFileSync } from 'node:fs'
import { Box3, BufferGeometry, Mesh, MeshStandardMaterial, Object3D, Texture, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { createPropCache, localAssetUrl } from '../src/game/rendering/props/StaticProp'
import { StaticGeometry } from '../src/game/rendering/staticGeometry'
import { addChair } from '../src/game/worlds/receiver/chairGeometry'
import { buildHeadphones, headphoneAnchor } from '../src/game/worlds/receiver/headphoneGeometry'
import { chair, desk } from '../src/game/worlds/receiver/layout'
import { addPersonalProps } from '../src/game/worlds/receiver/personalProps'
import { addDeskObjects, addLamp, addRadio } from '../src/game/worlds/receiver/workstation'

const tableTop = desk[0][1] + desk[1][1] / 2

it('keeps the chair mesh within its established collision footprint', () => {
  const batches = [new StaticGeometry(), new StaticGeometry(), new StaticGeometry(), new StaticGeometry()] as const
  addChair(...batches)
  const bounds = new Box3()
  for (const batch of batches) {
    const geometry = batch.finish()
    geometry.computeBoundingBox()
    bounds.union(geometry.boundingBox!)
    geometry.dispose()
  }

  const [[x, , z], [width, , depth]] = chair
  expect(bounds.min.x).toBeGreaterThanOrEqual(x - width / 2)
  expect(bounds.max.x).toBeLessThanOrEqual(x + width / 2)
  expect(bounds.min.z).toBeGreaterThanOrEqual(z - depth / 2)
  expect(bounds.max.z).toBeLessThanOrEqual(z + depth / 2)
  expect(bounds.min.y).toBeGreaterThanOrEqual(-0.001)
})

it('keeps both headphone meshes above the table and clear of the nearby postcard', () => {
  for (const detailed of [true, false]) {
    const bounds = new Box3()
    for (const part of Object.values(buildHeadphones(detailed))) {
      part.computeBoundingBox()
      bounds.union(part.boundingBox!)
      part.dispose()
    }
    bounds.translate(new Vector3(...headphoneAnchor))
    expect(bounds.min.y).toBeGreaterThanOrEqual(tableTop)
    expect(bounds.min.z).toBeGreaterThan(-0.36)
    expect(bounds.max.x).toBeLessThan(desk[0][0] + desk[1][0] / 2)
  }
})

it('ships a valid un-textured headphone GLB matching expected finishes, triangles, and tabletop clearance', () => {
  const glb = readFileSync('src/assets/props/receiver-headphones.glb')
  expect(glb.subarray(0, 4).toString('ascii')).toBe('glTF')
  expect(glb.readUInt32LE(4)).toBe(2)
  const jsonLength = glb.readUInt32LE(12)
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8')) as {
    images?: unknown[]
    textures?: unknown[]
    materials: { name: string }[]
    meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[]
    accessors: { count: number; min: number[] }[]
  }
  expect(gltf.images ?? []).toHaveLength(0)
  expect(gltf.textures ?? []).toHaveLength(0)
  expect(gltf.materials.map((material) => material.name)).toEqual(['rubber', 'bakelite', 'hardware'])

  let triangles = 0
  let minY = Infinity
  for (const mesh of gltf.meshes) {
    for (const primitive of mesh.primitives) {
      triangles += gltf.accessors[primitive.indices].count / 3
      minY = Math.min(minY, headphoneAnchor[1] + gltf.accessors[primitive.attributes.POSITION].min[1])
    }
  }
  expect(triangles).toBe(2338)
  expect(minY).toBeGreaterThanOrEqual(tableTop)
})

it('grounds workstation radio, lamp, desk objects, and desktop personal props without penetration', () => {
  const measureMinY = (build: (...batches: StaticGeometry[]) => void, count: number) => {
    const batches = Array.from({ length: count }, () => new StaticGeometry())
    build(...batches)
    let minY = Infinity
    for (const batch of batches) {
      if (batch.triangleCount === 0) continue
      const geometry = batch.finish()
      geometry.computeBoundingBox()
      minY = Math.min(minY, geometry.boundingBox!.min.y)
      geometry.dispose()
    }
    return minY
  }
  expect(measureMinY((a, b, c, d) => addRadio(a, b, c, d), 4)).toBeGreaterThanOrEqual(tableTop - 0.0005)
  expect(measureMinY((a, b, c) => addLamp(a, b, c), 3)).toBeGreaterThanOrEqual(tableTop - 0.0005)
  expect(measureMinY((a, b) => addDeskObjects(a, b), 2)).toBeGreaterThanOrEqual(tableTop - 0.0005)
  expect(measureMinY((a) => addPersonalProps(a), 1)).toBeGreaterThanOrEqual(tableTop - 0.0005)
})

describe('StaticProp cache and local URL policy', () => {
  it('allows local and inline URLs and rejects external asset origins', () => {
    const base = 'https://receiver.local/app/index.html'
    expect(localAssetUrl('./assets/headphone.glb', base)).toBe('https://receiver.local/app/assets/headphone.glb')
    expect(localAssetUrl('data:model/gltf-binary;base64,AA==', base)).toBe('data:model/gltf-binary;base64,AA==')
    expect(() => localAssetUrl('https://cdn.example.com/prop.glb', base)).toThrow()
  })

  it('shares cached loads across consumers and disposes GPU resources when the last user releases', async () => {
    let resolveAsset!: (value: { scene: Object3D; scenes: Object3D[] }) => void
    const loader = vi.fn(() => new Promise<{ scene: Object3D; scenes: Object3D[] }>((resolve) => {
      resolveAsset = resolve
    }))
    const cache = createPropCache(loader)

    const geometry = new BufferGeometry()
    const texture = new Texture()
    const closeBitmap = vi.fn()
    texture.source.data = { close: closeBitmap }
    vi.stubGlobal('ImageBitmap', function FakeBitmap(this: { close: () => void }) { this.close = closeBitmap })
    Object.setPrototypeOf(texture.source.data, (globalThis as { ImageBitmap: { prototype: object } }).ImageBitmap.prototype)

    const material = new MeshStandardMaterial({ map: texture })
    const mesh = new Mesh(geometry, material)
    const scene = new Object3D()
    scene.add(mesh)

    const disposeGeom = vi.spyOn(geometry, 'dispose')
    const disposeMat = vi.spyOn(material, 'dispose')
    const disposeTex = vi.spyOn(texture, 'dispose')

    try {
      const first = cache.acquire('/assets/prop.glb')
      const second = cache.acquire('/assets/prop.glb')
      expect(loader).toHaveBeenCalledOnce()
      expect(cache.size).toBe(1)

      // Release one user before load completes: asset must stay cached and undisposed.
      first.release()
      expect(cache.size).toBe(1)

      // Release last user while load is still in flight: must dispose once resolved.
      second.release()
      expect(cache.size).toBe(0)
      resolveAsset({ scene, scenes: [scene] })
      await new Promise((resolve) => setTimeout(resolve, 0))

      expect(disposeGeom).toHaveBeenCalledOnce()
      expect(disposeMat).toHaveBeenCalledOnce()
      expect(disposeTex).toHaveBeenCalledOnce()
      expect(closeBitmap).toHaveBeenCalledOnce()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
