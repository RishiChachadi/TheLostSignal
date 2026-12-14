import { echoes, inspectPane } from '../src/game/worlds/anomaly/glimpses'
import { mixAt } from '../src/game/worlds/anomaly/crossingScore'
import { it, expect } from 'vitest'
import { Camera, Ray, Vector3 } from 'three'
import { railway } from '../src/game/worlds/anomaly/stationLayout'
import { crossingSpawn, endZ, terraces, pierSeats, canopyZ, edges } from '../src/game/worlds/anomaly/span'
import { ViewFrame } from '../src/game/worlds/anomaly/gravity'
import { collision, street } from '../src/game/worlds/anomaly/layout'
import { stepPlayer, createPlayerMotion } from '../src/game/core/player'
import { canStand3D } from '../src/game/core/collision'

it('carries the station normal through both convex bends without seam jumps', () => {
  for (let z = -200; z > endZ; z -= 0.13) {
    const { up, forward, gravity } = railway.frame(z)
    const diff = railway
      .point(0, 0, z - 0.001)
      .sub(railway.point(0, 0, z + 0.001))
      .normalize()
    if (
      diff.distanceTo(forward) > 0.0001 ||
      Math.abs(gravity.dot(up) + 1) > 1e-6 ||
      railway
        .point(0, 1, z)
        .sub(railway.point(0, 0, z))
        .distanceTo(up) > 0.0001
    )
      throw Error(String(z))
  }
  for (const [z, dir] of [
    [-243, new Vector3(0, 0, 1)],
    [-360, new Vector3(0, 1, 0)],
    [-477, new Vector3(0, 0, -1)],
  ] as const)
    expect(railway.velocity(z, 0, 3.2, 0).distanceTo(dir.clone().multiplyScalar(3.2))).toBeLessThan(0.00001)
})
it.each([10, 60])(
  'walks, jumps and returns at %i Hz',
  (hz) => {
    const p = { ...crossingSpawn },
      m = createPlayerMotion(p),
      view = new ViewFrame(),
      camera = new Camera()
    for (const sign of [1, -1]) {
      for (let i = 0; i < 115 * hz; i++) {
        const prev = camera.quaternion.clone()
        stepPlayer(p, m, 0, sign, i % hz === 0, 1 / hz, collision, street.movement, crossingSpawn)
        view.place(camera, railway, p, m.y + 1.7, 1 / hz, false)
        if ((i && camera.quaternion.angleTo(prev) > 0.03) || m.y < 0 || m.y > 0.523)
          throw Error('discontinuity ' + p.z)
      }
      if (sign === 1) expect(p.z).toBeCloseTo(-502.05, 1)
      else expect(p.z).toBeGreaterThan(-205)
    }
  },
  15000,
)
it('guards overlooks and supports the through lane', () => {
  for (const [a, b, l, r] of terraces)
    for (let i = a + 0.5; i < Math.min(b, -endZ - 1); i += 0.5) {
      const valid = (x: number) => canStand3D(x, 0.5, -i, collision, 1.8, 0.24, false)
      if (!valid(0) || valid(l + 0.1) || valid(r - 0.1)) throw Error(String(i))
    }
})

it('reuses the optional discovery ids on all four oriented panes', () => {
  for (const p of echoes) {
    const s = Math.sign(p.x)
    const ray = new Ray(railway.point(p.x - 3 * s, p.base + p.sill + p.h / 2, p.z), new Vector3(s, 0, 0))
    expect(inspectPane(ray)?.id).toBe('anomaly-' + p.kind)
  }
})
it('recovers a diagonal walk on either edge without losing the local frame', () => {
  for (const z of [-226, -289, -349, -412, -452, -481])
    for (const dir of [-1, 1]) {
      const p = { ...crossingSpawn, z },
        m = createPlayerMotion(p)
      for (let i = 0; i < 45; i++)
        stepPlayer(p, m, dir * 0.8, 0.6, i === 23, 0.1, collision, street.movement, crossingSpawn)
      expect(p.z).toBeLessThan(z)
      expect(canStand3D(p.x, 0, p.z, collision, 1.8, 0.24, true)).toBe(true)
      const safe = { ...m.safePose }
      p.z = NaN
      stepPlayer(p, m, 0, 0, false, 0.1, collision, street.movement, crossingSpawn)
      expect(p.z).toBeCloseTo(safe.z, 3)
    }
})
it('crossfades weather, chords and silence continuously on either approach', () => {
  expect(mixAt(207).weather).toBeGreaterThan(0.99)
  expect(mixAt(260).weather).toBe(0)
  expect(mixAt(502).notes).toEqual([0, 0, 0, 0])
  for (let d = 180; d < 505; d += 0.25) {
    const { weather, notes, tail } = mixAt(d)
    // At 458–463 m the third chord still rings as the final voice begins to fade.
    const total = weather + notes.reduce((a, b) => a + b)
    expect(total).toBeCloseTo(notes[2] + (1 - notes[2]) * tail, 8)
    if (d >= 458) expect(total).toBeLessThanOrEqual(mixAt(d - 0.25).notes.reduce((a, b) => a + b) + 1e-12)
    expect(Math.max(...notes.map((v, i) => Math.abs(v - mixAt(d - 0.25).notes[i])))).toBeLessThan(0.011)
  }
})

it('keeps the rail returns, posts, furniture and diaphragm solid throughout a jump', () => {
  for (const y of [0, 0.52]) {
    const blocked = (x: number, z: number) =>
      expect(canStand3D(x, y, z, collision, 1.8, 0.27, y === 0), [x, z].join(',')).toBe(false)
    for (const [x, z, u, v] of edges) blocked((x + u) / 2, (z + v) / 2)
    for (const z of pierSeats) blocked(3.45, z)
    for (let i = 0; i < 7; i++) blocked(2.5, canopyZ + 16.8 - 5.6 * i)
    for (let i = 0; i < 5; i++) blocked(4.46, -217 - 10 * i)
    blocked(3.1, -241)
    blocked(0.35, endZ + 0.78)
    blocked(-1.49, -212)
    blocked(4.19, -212)
  }
})
