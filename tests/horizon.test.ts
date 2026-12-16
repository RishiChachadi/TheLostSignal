import { Group, InstancedMesh, Matrix4, Mesh, Ray, Texture, Vector3 } from 'three'
import { findInspectable } from '../src/game/interactions/inspect'
import { scoreWeights } from '../src/game/worlds/singularity/ambience'
import { FinalExperiment } from '../src/game/worlds/singularity/finalExperiment'
import {
  galleryBounds,
  equipment,
  seatBoxes,
  foundations,
  shell,
  vestibule,
  plinth,
  hallX,
  seatPoint,
  dialX,
  eastDoor,
  endX,
  hallZ,
  length,
  walk,
  width,
} from '../src/game/worlds/singularity/horizon'
import { expect, it } from 'vitest'
import { canStand3D } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { arrival, collision, targets } from '../src/game/worlds/singularity/layout'
import { masonry, ribs } from '../src/game/worlds/singularity/masonry'
import { transitInstrument } from '../src/game/worlds/singularity/sanctuary'

it('walks from the observatory to the aperture and back on foot at 10 Hz', () => {
  const p = { ...arrival, x: 8, z: eastDoor }
  const motion = createPlayerMotion(p)
  const path = Array.from({ length: 55 }, (_, i) => walk((i * length) / 54))
  path.push([dialX + 4, 0, hallZ], [dialX, 0, hallZ + 3.5], [endX + 1.5, 0, hallZ])
  for (const [x, , z] of [...path, ...path.reverse(), [8, 0, eastDoor]]) {
    p.yaw = Math.atan2(p.x - x, p.z - z)
    for (let t = Math.hypot(x - p.x, z - p.z) / 2.6; t > 0; t -= 0.1)
      stepPlayer(p, motion, 0, 1, false, Math.min(0.1, t), collision)
    expect(p.x).toBeCloseTo(x, 5)
    expect(p.z).toBeCloseTo(z, 5)
    expect(motion.grounded).toBe(true)
  }
})

it('guards both rails and the widening bays even during a jump', () => {
  for (let s = 0; s < length; s += 0.15)
    for (const side of [-1, 1]) {
      const [x, , z] = walk(s, side * width(s))
      expect(canStand3D(x, 0.8, z, collision)).toBe(false)
    }
})

it('gates the preview handoff on measurement and an explicit one-shot choice', () => {
  const last = new FinalExperiment()
  for (const reduced of [false, true]) {
    expect(last.activate()).toBeUndefined()
    last.inspect()
    expect(last.activate()).toBeUndefined()
    last.advance(0.05, reduced)
    expect(last.phase).toBe(reduced ? 'measured' : 'aligning')
    for (let i = 0; i < 50; i++) last.advance(0.05, reduced)
    expect(last.phase).toBe('measured')
    expect(last.activate()).toEqual({ destination: 'void', status: 'preview-ready' })
    expect(last.activate()).toBeUndefined()
    last.dismiss()
    expect(last.phase).toBe('idle')
    expect(last.alignment).toBe(0)
  }
})

it('keeps the aisle clear, blocks equipment and recovers corrupted bridge and hall poses', () => {
  for (const [[x, y, z]] of [
    ...galleryBounds,
    ...equipment,
    ...seatBoxes,
    ...foundations,
    ...shell,
    ...vestibule,
    ...plinth,
  ])
    expect(canStand3D(x, y > 10 ? y : 0, z, collision)).toBe(false)
  for (const side of [-1, 1]) {
    for (let x = endX; x <= hallX; x += 0.25) expect(canStand3D(x, 0, hallZ + side * 11.5, collision)).toBe(false)
    for (let z = 0.1; z < 11.5; z += 0.22) {
      expect(canStand3D(endX, 0, hallZ + side * z, collision)).toBe(false)
      if (z >= 2.76) expect(canStand3D(hallX, 0, hallZ + side * z, collision)).toBe(false)
    }
  }
  for (const [x, , z] of [walk(85), walk(48), walk(14), [dialX, 0, hallZ + 3.2]]) {
    const player = { ...arrival, x, z }
    const motion = createPlayerMotion(player)
    expect(canStand3D(x, 0, z, collision)).toBe(true)
    player.z = Infinity
    stepPlayer(player, motion, 0, 0, false, 0.08, collision)
    expect([player.x, player.z, motion.grounded]).toEqual([x, z, true])
  }
})

it('uses the same short ray at the meridian seat and the final transit', () => {
  for (const [eye, point, id] of [
    [walk(84, -1.29, 1.7), [seatPoint[0], 0.52, seatPoint[2]], 'horizon-bench'],
    [[dialX + 2.26, 1.7, hallZ], [dialX, 1.72, hallZ], 'last-experiment'],
  ] as const) {
    const origin = new Vector3(...eye)
    const direction = new Vector3(...point).sub(origin).normalize()
    expect(findInspectable(new Ray(origin, direction), targets, collision.occluders)?.id).toBe(id)
    origin.addScaledVector(direction, -2)
    expect(findInspectable(new Ray(origin, direction), targets, collision.occluders)).toBeNull()
  }
})

it('crossfades continuously through both thresholds without leaking into the laboratory mix', () => {
  expect(scoreWeights(-23, -18)).toEqual({ station: 1, walk: 0, last: 0 })
  expect(scoreWeights(40, eastDoor)).toEqual({ station: 0, walk: 1, last: 0 })
  expect(scoreWeights(dialX, hallZ)).toEqual({ station: 0, walk: 0, last: 1 })
  for (const z of [hallZ, eastDoor]) {
    let previous = scoreWeights(10, z)
    for (let x = 10; x < 64; x += 0.1) {
      const weights = scoreWeights(x, z)
      expect(weights.station + weights.walk + weights.last).toBeCloseTo(1)
      expect(Math.abs(previous.walk - weights.walk)).toBeLessThan(0.02)
      previous = weights
    }
  }
})

it('disposes the shared stone, moving frame and both sets of rib instances once', () => {
  for (const quality of ['low', 'standard', 'high'] as const) {
    const shop = masonry(quality)
    const root = new Group()
    ribs(shop, root, [new Matrix4(), new Matrix4().makeTranslation(0, 0, 10)])
    ribs(shop, root, [new Matrix4()], true)
    transitInstrument(shop, root)
    const counts = new Map<object, number>()
    function watch(resource: { addEventListener: (kind: 'dispose', listener: () => void) => void }) {
      if (counts.has(resource)) return
      counts.set(resource, 0)
      resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource)! + 1))
    }
    let instances = 0
    root.traverse((object) => {
      if (!(object instanceof Mesh)) return
      if (object instanceof InstancedMesh) {
        watch(object)
        instances++
      }
      watch(object.geometry)
      watch(object.material)
      for (const value of Object.values(object.material)) if (value instanceof Texture) watch(value)
    })
    expect(instances).toBe(6)
    shop.dispose()
    expect([...counts.values()].every((count) => count === 1)).toBe(true)
  }
})
