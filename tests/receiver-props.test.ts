import { Box3, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { StaticGeometry } from '../src/game/rendering/staticGeometry'
import { addChair } from '../src/game/worlds/receiver/chairGeometry'
import { buildHeadphones, headphoneAnchor } from '../src/game/worlds/receiver/headphoneGeometry'
import { chair, desk } from '../src/game/worlds/receiver/layout'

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
    expect(bounds.min.y).toBeGreaterThanOrEqual(desk[0][1] + desk[1][1] / 2 - 0.001)
    expect(bounds.min.z).toBeGreaterThan(-0.36)
    expect(bounds.max.x).toBeLessThan(desk[0][0] + desk[1][0] / 2)
  }
})
