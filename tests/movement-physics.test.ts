import { describe, expect, it } from 'vitest'
import { canStand3D, type CollisionWorld } from '../src/game/core/collision'
import { createPlayer, createPlayerMotion, resetPlayer, resetPlayerMotion, stepPlayer } from '../src/game/core/player'
import { memoryTideWorld } from '../src/game/worlds/memoryTide/world'
import { receiverWorld } from '../src/game/worlds/receiver/world'
import { DEFAULT_MOVEMENT_CONFIG, resolveWorldSpawn, worldMetadataRegistry } from '../src/game/worlds/registry'

function simulateSteps(
  seconds: number,
  stepDt: number,
  cb: (dt: number, stepIndex: number) => void,
) {
  const count = Math.round(seconds / stepDt)
  for (let i = 0; i < count; i++) cb(stepDt, i)
}

describe('3D vertical physics, jumping, and collision', () => {
  it('reaches deterministic unobstructed jump apex (~0.52 m) across frame rates', () => {
    const flatWorld: CollisionWorld = {
      floors: [{ minX: -10, maxX: 10, minZ: -10, maxZ: 10, topY: 0, minY: -0.5 }],
      obstacles: [],
      ceilings: [],
    }
    const peaks: number[] = []
    for (const stepDt of [1 / 30, 1 / 60, 1 / 120]) {
      const player = createPlayer()
      resetPlayer(player, { id: 'origin', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
      const motion = createPlayerMotion({ id: 'origin', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
      let peak = 0
      simulateSteps(0.85, stepDt, (dt, index) => {
        stepPlayer(player, motion, 0, 0, index === 0, dt, flatWorld, DEFAULT_MOVEMENT_CONFIG)
        peak = Math.max(peak, motion.y)
      })
      peaks.push(peak)
      expect(motion.grounded).toBe(true)
      expect(motion.y).toBe(0)
      expect(motion.vy).toBe(0)
    }
    for (const peak of peaks) {
      expect(peak).toBeGreaterThan(0.50)
      expect(peak).toBeLessThan(0.54)
    }
  })

  it('prevents double jumping while airborne until cleanly landed', () => {
    const flatWorld: CollisionWorld = {
      floors: [{ minX: -5, maxX: 5, minZ: -5, maxZ: 5, topY: 0 }],
      obstacles: [],
      ceilings: [],
    }
    const player = createPlayer()
    resetPlayer(player, { id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    const motion = createPlayerMotion({ id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    stepPlayer(player, motion, 0, 0, true, 1 / 60, flatWorld)
    expect(motion.grounded).toBe(false)
    const vyBefore = motion.vy
    stepPlayer(player, motion, 0, 0, true, 1 / 60, flatWorld)
    expect(motion.vy).toBeLessThan(vyBefore)
  })

  it('stops upward jumps cleanly against overhead ceilings', () => {
    const lowRoofWorld: CollisionWorld = {
      floors: [{ minX: -5, maxX: 5, minZ: -5, maxZ: 5, topY: 0 }],
      obstacles: [],
      ceilings: [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2, bottomY: 2.08, topY: 2.6 }],
    }
    const player = createPlayer()
    resetPlayer(player, { id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    const motion = createPlayerMotion({ id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    let maxFootY = 0
    simulateSteps(0.7, 1 / 60, (dt, index) => {
      stepPlayer(player, motion, 0, 0, index === 0, dt, lowRoofWorld, DEFAULT_MOVEMENT_CONFIG)
      maxFootY = Math.max(maxFootY, motion.y)
    })
    // Player height 1.80 under bottomY 2.08 caps feet at <= 0.28 m.
    expect(maxFootY).toBeLessThanOrEqual(0.281)
    expect(motion.grounded).toBe(true)
  })

  it('walks smoothly up 0.18 m stepwell stairs and requires a jump for 0.40 m plinths', () => {
    const collision = memoryTideWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
    const arrival = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], 'arrival')
    const player = createPlayer()
    resetPlayer(player, { id: 'north-stair-top', x: 0, y: 1.44, z: -14.0, yaw: Math.PI, pitch: 0 })
    const motion = createPlayerMotion({ id: 'north-stair-top', x: 0, y: 1.44, z: -14.0, yaw: Math.PI, pitch: 0 })

    // Walk south down north terrace stairs at x = -2.0 (y = 1.44 -> 0.00 in 0.18 m steps) without jumping.
    resetPlayer(player, { id: 'north-stair-top', x: -2.0, y: 1.44, z: -14.0, yaw: Math.PI, pitch: 0 })
    resetPlayerMotion(motion, { id: 'north-stair-top', x: -2.0, y: 1.44, z: -14.0, yaw: Math.PI, pitch: 0 })
    simulateSteps(1.8, 1 / 60, (dt) => {
      stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, arrival)
    })
    expect(motion.y).toBe(0)
    expect(motion.grounded).toBe(true)

    // Walk back north up 0.18 m stairs -> 1.44 m terrace cleanly without jumping.
    simulateSteps(1.8, 1 / 60, (dt) => {
      stepPlayer(player, motion, 0, -1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, arrival)
    })
    expect(motion.y).toBeCloseTo(1.44)

    // Approach optional 0.40 m sheer plinth at x = -11.4, z = -2.5 from basin y = 0: walking alone blocks cleanly.
    resetPlayer(player, { id: 'courtyard', x: -10.8, y: 0, z: -2.5, yaw: Math.PI / 2, pitch: 0 })
    resetPlayerMotion(motion, { id: 'courtyard', x: -10.8, y: 0, z: -2.5, yaw: Math.PI / 2, pitch: 0 })
    simulateSteps(0.6, 1 / 60, (dt) => {
      stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, arrival)
    })
    expect(player.x).toBeGreaterThanOrEqual(-11.16)
    expect(motion.y).toBe(0)

    // Jump onto the 0.40 m sheer stone plinth cleanly.
    simulateSteps(0.75, 1 / 60, (dt, index) => {
      stepPlayer(player, motion, 0, 1, index === 0, dt, collision, DEFAULT_MOVEMENT_CONFIG, arrival)
    })
    expect(player.x).toBeLessThan(-11.45)
    expect(motion.y).toBeCloseTo(0.4)
    expect(motion.grounded).toBe(true)
  })

  it('prevents jumping over sealed exit, parapets, passage walls, or workstation obstacles in Receiver', () => {
    const sealed = receiverWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
    const entry = resolveWorldSpawn(worldMetadataRegistry.receiver, 'entry')
    const checkpoints = [
      { label: 'north parapet', x: 0, z: -4.65, yaw: 0 },
      { label: 'east parapet', x: 5.35, z: 0, yaw: -Math.PI / 2 },
      { label: 'sealed exit', x: 3.25, z: 3.85, yaw: Math.PI },
      { label: 'desk', x: -4.1, z: -0.77, yaw: Math.PI / 2 },
      { label: 'cabinet', x: -0.22, z: 3.3, yaw: Math.PI },
    ]
    for (const point of checkpoints) {
      const player = { x: point.x, z: point.z, yaw: point.yaw, pitch: 0 }
      const motion = createPlayerMotion({ id: 'test', y: 0, ...player })
      simulateSteps(0.8, 1 / 60, (dt, idx) => {
        stepPlayer(player, motion, 0, 1, idx % 10 === 0, dt, sealed, DEFAULT_MOVEMENT_CONFIG, entry)
      })
      expect(canStand3D(player.x, motion.y, player.z, sealed), point.label).toBe(true)
    }
    // Specifically verify player could not cross past closed exit z <= 4.08 or north parapet z >= -4.85.
    const exitTester = { x: 3.25, z: 3.85, yaw: Math.PI, pitch: 0 }
    const exitMotion = createPlayerMotion({ id: 'exit-test', y: 0, ...exitTester })
    simulateSteps(0.9, 1 / 60, (dt, idx) => {
      stepPlayer(exitTester, exitMotion, 0, 1, idx === 0, dt, sealed, DEFAULT_MOVEMENT_CONFIG, entry)
    })
    expect(exitTester.z).toBeLessThanOrEqual(4.0)
  })

  it('clamps huge frame times and recovers cleanly from out-of-bounds or corrupt states', () => {
    const sealed = receiverWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
    const entry = resolveWorldSpawn(worldMetadataRegistry.receiver, 'entry')
    const player = createPlayer()
    resetPlayer(player, entry)
    const motion = createPlayerMotion(entry)

    // Large 4-second resumed tab delta should not tunnel or sink through floor.
    stepPlayer(player, motion, 1, 0, true, 4.0, sealed, DEFAULT_MOVEMENT_CONFIG, entry)
    expect(motion.y).toBeGreaterThanOrEqual(0)
    expect(canStand3D(player.x, motion.y, player.z, sealed)).toBe(true)

    // Out-of-bounds fall / NaN recovers deterministically to safePose or spawn.
    motion.y = -12
    stepPlayer(player, motion, 0, 0, false, 1 / 60, sealed, DEFAULT_MOVEMENT_CONFIG, entry)
    expect(motion.y).toBe(0)
    expect(motion.grounded).toBe(true)

    player.x = Number.NaN
    stepPlayer(player, motion, 0, 0, false, 1 / 60, sealed, DEFAULT_MOVEMENT_CONFIG, entry)
    expect(Number.isFinite(player.x)).toBe(true)
    expect(canStand3D(player.x, motion.y, player.z, sealed)).toBe(true)
  })

  it('respects configurable gravity magnitude in MovementConfig', () => {
    const flatWorld: CollisionWorld = {
      floors: [{ minX: -5, maxX: 5, minZ: -5, maxZ: 5, topY: 0 }],
      obstacles: [],
      ceilings: [],
    }
    const lowGravityConfig = {
      ...DEFAULT_MOVEMENT_CONFIG,
      gravity: { magnitude: 4.905, direction: [0, -1, 0] as const },
    }
    const player = createPlayer()
    resetPlayer(player, { id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    const motion = createPlayerMotion({ id: 'o', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
    let peak = 0
    simulateSteps(1.5, 1 / 60, (dt, index) => {
      stepPlayer(player, motion, 0, 0, index === 0, dt, flatWorld, lowGravityConfig)
      peak = Math.max(peak, motion.y)
    })
    // Half gravity doubles unobstructed peak height (~1.04 m).
    expect(peak).toBeGreaterThan(1.0)
    expect(peak).toBeLessThan(1.08)
  })
})
