import { describe, expect, it } from 'vitest'
import { boxBounds } from '../src/game/interactions/inspect'
import { floorCablePaths } from '../src/game/worlds/receiver/cables'
import { chair, parapets, walls } from '../src/game/worlds/receiver/layout'

describe('Receiver floor cable bundle', () => {
  const paths = floorCablePaths()

  it('maintains consistent spacing and stays flush with the slab through bends', () => {
    for (let step = 0; step <= 100; step++) {
      const points = paths.map((path) => path.getPoint(step / 100))
      for (const [i, point] of points.entries()) {
        expect(point.y).toBeCloseTo(0.019)
        if (i) expect(point.distanceTo(points[i - 1])).toBeCloseTo(0.05)
      }
    }
  })

  it('keeps the cable jackets clear of walls, parapets, and the chair footprint', () => {
    const masonry = [...walls, ...parapets].map(boxBounds)
    const chairFootprint = boxBounds(chair)
    chairFootprint.min.y = 0
    const solids = [...masonry, chairFootprint]
    let clearance = Infinity
    for (const path of paths) {
      for (const point of path.getPoints(180)) {
        for (const solid of solids) clearance = Math.min(clearance, solid.distanceToPoint(point))
      }
    }
    expect(clearance).toBeGreaterThan(0.019)
  })
})
