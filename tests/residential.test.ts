import { expect, it } from 'vitest'
import { canStand3D } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { alleys, bikes, collision, gardens, hero, lots, poles, street } from '../src/game/worlds/anomaly/layout'
import { buildStreet } from '../src/game/worlds/anomaly/District'
import { worldMetadataRegistry } from '../src/game/worlds/registry'

function walk(z: number, xDir: number, zDir: number, count = 60, jump = true) {
  const p = { ...hero, z, yaw: 0 }
  const m = createPlayerMotion(p)
  for (let i = 0; i < count; i++) {
    stepPlayer(p, m, xDir, -zDir, jump && i % 18 === 0, 1 / 15, collision, street.movement, hero)
    if (m.y < 0 || !canStand3D(p.x, m.y, p.z, collision, 1.8, 0.24, m.grounded))
      throw Error('Invalid pose ' + JSON.stringify(p))
  }
  return p
}
it('keeps the residential preview out of saves and allows the whole level route', () => {
  expect(worldMetadataRegistry).not.toHaveProperty(street.id)
  expect(walk(hero.z, 0, -1, 320, false).z).toBeCloseTo(-43.73, 1)
  expect(walk(-43, 0, 1, 330).z).toBeCloseTo(5.73, 1)
})
it('crosses the kerbs and stops against both service gates', () => {
  for (const [s, z] of alleys) {
    expect(walk(z, s, 0, 70, false).x * s).toBeCloseTo(7.46, 1)
    expect(walk(z, s, 0, 70).x * s).toBeCloseTo(7.46, 1)
  }
})
it('stops jumps at foundations, equipment and planted boundaries', () => {
  for (const [s, a, b, , , x] of lots) {
    const z = Math.min(5, (a + b) / 2)
    expect(walk(z, s, 0).x * s).toBeLessThanOrEqual(x - 0.47)
  }
  for (const [s, z] of [...gardens, ...bikes, ...poles, [1, -10.45]])
    expect(walk(z, s, 0).x * s).toBeLessThan(2.51)
})
it('builds finite indexed batches at all three presets', () => {
  for (const q of ['low', 'standard', 'high'] as const) {
    const { geometries } = buildStreet(q)
    let triangles = 0,
      bytes = 0
    for (const [, g] of geometries) {
      for (const attr of Object.values(g.attributes)) {
        expect(attr.array.every(Number.isFinite)).toBe(true)
        bytes += attr.array.byteLength
      }
      bytes += g.index!.array.byteLength
      triangles += g.index!.count / 3
      expect(g.index!.array.every((i) => i < g.attributes.position.count)).toBe(true)
      g.dispose()
    }
    console.log(q, { triangles, bytes })
  }
}, 30000)
