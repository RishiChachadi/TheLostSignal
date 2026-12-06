import { describe, expect, it } from 'vitest'
import { canStand, moveWithCollisions } from '../src/game/core/collision'
import { createPlayer, look, resetPlayer, walk } from '../src/game/core/player'
import { floors, obstacles, spawn } from '../src/game/worlds/receiver/layout'

describe('Receiver traversal', () => {
  it('crosses the entrance seam with the full player footprint', () => {
    const player = createPlayer()
    moveWithCollisions(player, 3, 0, floors, obstacles)
    expect(player.x).toBeCloseTo(-4.35)
    expect(player.z).toBe(spawn.z)
  })

  it('blocks solid walls, the desk, chair, cabinet and the exit', () => {
    for (const position of [
      { x: -5.72, z: -3 }, { x: -4.9, z: 4.18 }, { x: -4.58, z: -1.2 },
      { x: -3.32, z: -0.24 }, { x: -0.22, z: 3.7 }, { x: 3.25, z: 4.08 },
      { x: 0.8, z: 0.92 },
    ]) expect(canStand(position, floors, obstacles)).toBe(false)
    expect(canStand({ x: 3.6, z: 2.6 }, floors, obstacles)).toBe(true)
  })

  it('keeps the observation bay usable and prevents crossing either open edge', () => {
    const player = { x: 0, z: -3.5 }
    moveWithCollisions(player, 0, -10, floors, obstacles)
    expect(player.z).toBeLessThan(-4.5)
    expect(player.z).toBeGreaterThan(-4.73)
    expect(canStand({ x: -2.22, z: -4.72 }, floors, obstacles)).toBe(false)

    const east = { x: 4, z: 0 }
    moveWithCollisions(east, 10, 0, floors, obstacles)
    expect(east.x).toBeLessThanOrEqual(5.47)
    expect(east.x).toBeGreaterThan(5.3)
    expect(canStand({ x: 9.5, z: -5.6 }, floors, obstacles)).toBe(false)
  })

  it('slides along walls without tunneling even with a large delta', () => {
    const player = { x: -5, z: 1.2 }
    moveWithCollisions(player, -2, 0.6, floors, obstacles)
    expect(player.x).toBeGreaterThanOrEqual(-5.33)
    expect(player.z).toBeCloseTo(1.8)
  })

  it('normalizes diagonal walking and resets the full player pose', () => {
    const straight = createPlayer()
    const diagonal = createPlayer()
    walk(straight, 0, 1, 0.05)
    walk(diagonal, 1, 1, 0.05)
    expect(Math.hypot(straight.x - spawn.x, straight.z - spawn.z)).toBeCloseTo(
      Math.hypot(diagonal.x - spawn.x, diagonal.z - spawn.z),
    )
    look(diagonal, 400, -900, 1.5)
    expect(diagonal.pitch).toBe(1.48)
    resetPlayer(diagonal)
    expect(diagonal).toEqual(spawn)
    expect(diagonal).not.toBe(spawn)
  })

  it('walks and strafes along the latest yaw independently of pitch', () => {
    const player = { x: 0, z: -2, yaw: -Math.PI / 2, pitch: 0 }
    const pitched = { ...player }
    look(player, -Math.PI / (2 * 0.0024), 0, 1)
    look(pitched, -Math.PI / (2 * 0.0024), -550, 1)
    walk(player, 1, 1, 0.08)
    walk(pitched, 1, 1, 0.08)
    const axisDistance = 2.6 * 0.08 / Math.sqrt(2)
    expect(player.x).toBeCloseTo(axisDistance)
    expect(player.z).toBeCloseTo(-2 - axisDistance)
    expect(pitched.x).toBe(player.x)
    expect(pitched.z).toBe(player.z)
    expect(pitched.pitch).toBeCloseTo(1.32)
  })

  it('preserves the latest look angles when movement is blocked', () => {
    const player = { x: 5.47, z: -2, yaw: 0, pitch: 0 }
    look(player, 0, 220, 1)
    const looking = { ...player }
    walk(player, 1, 0, 0.08)
    expect(player).toEqual(looking)
  })
})
