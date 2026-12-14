import { expect, it } from 'vitest'
import { Vector3, Ray } from 'three'
import { canStand3D } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import {
  railway,
  station,
  posts,
  columns,
  benches,
  gateXs,
  boardZ,
  terminus,
} from '../src/game/worlds/anomaly/stationLayout'
import { collision, street } from '../src/game/worlds/anomaly/layout'
import { makeSpan } from '../src/game/worlds/anomaly/causeway'
import { buildStation } from '../src/game/worlds/anomaly/railKit'
import { inspectPane } from '../src/game/worlds/anomaly/glimpses'
const valid = (x: number, z: number, y = 0) => canStand3D(x, y, z, collision, 1.8, 0.24, y === 0)
it('has continuous support along the centre lane and both platform edges stay guarded', () => {
  for (let z = -112.4; z > terminus + 0.5; z -= 0.11) {
    if (!valid(0, z) || valid(-1.85, z, 0.51) || valid(4.51, z, 0.51)) throw Error('Guard or support at ' + z)
  }
  for (const z of posts) expect(valid(4.38, z)).toBe(false)
  for (const z of columns) expect(valid(2.5, z)).toBe(false)
  for (const z of benches) expect(valid(3.45, z)).toBe(false)
  for (const x of gateXs) expect(valid(x, -106, 0.5)).toBe(false)
  expect(valid(3.13, -128)).toBe(false)
  expect(valid(3.65, boardZ)).toBe(false)
  expect(valid(0, terminus, 0.5)).toBe(true)
})
it.each([10, 60])(
  'walks through the centre gates, jumps up the bend and returns to the street at %i Hz',
  (hz) => {
    const p = { ...station },
      m = createPlayerMotion(p)
    for (const sign of [1, -1]) {
      for (let i = 0; i < 45 * hz; i++) {
        stepPlayer(p, m, 0, sign, i % hz === 0, 1 / hz, collision, street.movement, station)
        if (!Number.isFinite(m.vy) || m.y < 0 || m.y > 0.524) throw Error('lost jump')
      }
      if (sign > 0) expect(p.z).toBeCloseTo(-214, 1)
      else expect(p.z).toBeCloseTo(station.z, 1)
    }
  },
)
it('finds the departure board using a world ray only on the upper platform', () => {
  const ray = new Ray(railway.point(0, 1.7, boardZ), new Vector3(1, 0, 0))
  expect(inspectPane(ray)?.id).toBe('anomaly-last-departure')
  ray.origin.set(0, 1.7, boardZ)
  expect(inspectPane(ray)).toBeNull()
})
it.each([buildStation, makeSpan])('checks mapped surfaces and finite batches in %o', (build) => {
  for (const q of ['low', 'high'] as const) {
    const { batches } = build(q)
    let bytes = 0,
      triangles = 0,
      checked = 0
    const v = new Vector3(),
      p = new Vector3()
    for (const { geometry: g } of batches) {
      const { position, chart } = g.attributes
      if (chart)
        for (let i = 0; i < chart.count; i++) {
          railway.point(chart.getX(i), chart.getY(i), chart.getZ(i), p)
          if (v.fromBufferAttribute(position, i).distanceTo(p) > 0.00004) throw Error('surface mismatch')
          checked++
        }
      for (const a of Object.values(g.attributes)) {
        bytes += a.array.byteLength
        expect(a.array.every(Number.isFinite)).toBe(true)
      }
      expect(g.index!.array.every((index) => index < position.count)).toBe(true)
      triangles += g.index!.count / 3
      bytes += g.index!.array.byteLength
      g.dispose()
    }
    expect(checked).toBeGreaterThan(10000)
    console.log(build.name, q, { bytes, triangles, checked })
  }
}, 60000)

it('clamps headroom beneath signs and the station clock without blocking a standing visitor', () => {
  for (const [x, z, limit] of [
    [0, -105.4, 0.48],
    [2.01, -121.38, 0.014],
    [2.66, -134.1, 0.41],
  ]) {
    expect(valid(x, z), String(z)).toBe(true)
    expect(valid(x, z, 0.52)).toBe(false)
    const p = { ...station, x, z },
      m = createPlayerMotion(p)
    let peak = 0
    for (let i = 0; i < 60; i++) {
      stepPlayer(p, m, 0, 0, i === 0, 1 / 60, collision, street.movement, station)
      peak = Math.max(peak, m.y)
    }
    expect(peak).toBeCloseTo(limit, 1)
    expect(m.grounded).toBe(true)
  }
})
