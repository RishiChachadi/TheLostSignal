import { expect, it } from 'vitest'
import { Ray, Vector3 } from 'three'
import {
  clearApproach,
  inspectPane,
  panes,
  readEntries,
  recordEntry,
  archiveKey,
} from '../src/game/worlds/anomaly/glimpses'
import { windowRate } from '../src/game/worlds/anomaly/Windows'
import { makeRoom } from '../src/game/worlds/anomaly/rooms'

it('requires a clear sightline to a nearby pane, including upper floors', () => {
  for (const p of panes) {
    const center = new Vector3(p.x, p.base + p.sill + p.h / 2, p.z)
    const from = (x: number, z = p.z as number) => {
      const eye = new Vector3(x, 1.7, z)
      return inspectPane(new Ray(eye, center.clone().sub(eye).normalize()))
    }
    expect(from(p.kind === 'space' ? -5.6 : 0)?.id).toBe('anomaly-' + p.kind)
    expect(from(-3.15 * Math.sign(p.x))).toBeNull()
    if (p.kind === 'space') expect(from(-3, -65.1)).toBeNull()
  }
})
it('isolates optional entries, ignores duplicates and tolerates damaged or unavailable storage', () => {
  let data = '{'
  const storage = {
    getItem: () => data,
    setItem: (key: string, v: string) => {
      expect(key).toBe(archiveKey)
      data = v
    },
  }
  expect(readEntries(storage)).toEqual([])
  const id = 'anomaly-sea'
  const first = recordEntry(storage, [], id)
  expect(recordEntry(storage, first, id)).toBe(first)
  expect(recordEntry(storage, first, 'unknown')).toBe(first)
  expect(readEntries(storage)).toEqual([id])
  data = data.replace('"version":1', '"version":2')
  expect(readEntries(storage)).toEqual([])
  expect(
    recordEntry(
      {
        setItem() {
          throw Error()
        },
      },
      [],
      id,
    ),
  ).toEqual([id])
})
it('bounds motion with distance, quality and the motion preference', () => {
  expect(windowRate(3, 'low', false)).toBe(12)
  expect(windowRate(3, 'high', false)).toBe(48)
  expect(windowRate(11, 'standard', false)).toBe(6)
  expect(windowRate(17, 'high', false)).toBe(0)
  expect(windowRate(1, 'high', true)).toBe(0)
})
it('releases every static and animated miniature buffer on both detail paths', () => {
  const counts = []
  for (const low of [true, false]) {
    let triangles = 0,
      bytes = 0
    for (const { kind } of panes) {
      const room = makeRoom(kind, low)
      const parts = room.motion ? [room.body, room.motion.moving] : [room.body]
      let released = 0
      for (const g of parts) {
        g.addEventListener('dispose', () => released++)
        for (const a of Object.values(g.attributes)) {
          expect(a.array.every(Number.isFinite)).toBe(true)
          bytes += a.array.byteLength
        }
        bytes += g.index?.array.byteLength ?? 0
        triangles += (g.index?.count ?? g.attributes.position.count) / 3
      }
      room.dispose()
      expect(released).toBe(parts.length)
    }
    counts.push(triangles)
    console.log({ low, triangles, bytes })
  }
  expect(counts[0]).toBeLessThan(counts[1])
})

it('skips the reading room behind closed facades but retains oblique alley views', () => {
  expect(clearApproach(panes[3], 0, -49)).toBe(false)
  expect(clearApproach(panes[3], 0, -66)).toBe(true)
  expect(clearApproach(panes[3], -6.2, -68)).toBe(true)
})
