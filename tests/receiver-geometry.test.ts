import { expect, it } from 'vitest'
import { buildExterior } from '../src/game/worlds/receiver/exterior'
import { floors } from '../src/game/worlds/receiver/layout'

it('keeps the complete curved stair outside the observation slab', () => {
  const exterior = buildExterior()
  try {
    const playableEastEdge = Math.max(...floors.map((floor) => floor.maxX))
    for (const flight of exterior.staircase) {
      flight.computeBoundingBox()
      expect(flight.boundingBox!.min.x).toBeGreaterThan(playableEastEdge + 0.5)
      expect(flight.index!.count).toBeGreaterThan(0)
    }
    expect(exterior.staircase[0].boundingBox!.min.y).toBeLessThan(-20)
    expect(exterior.staircase.at(-1)!.boundingBox!.max.y).toBeGreaterThan(20)
  } finally {
    for (const geometry of [exterior.concrete, exterior.distant, exterior.cables, ...exterior.staircase]) {
      geometry.dispose()
    }
  }
})
