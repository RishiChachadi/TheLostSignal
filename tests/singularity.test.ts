import { describe, expect, it } from 'vitest'
import { Ray, Vector3 } from 'three'
import {
  blackHoleCenter, celestialTiers, createAccretionAtlas, createBlackHoleRenderer, createStarAtlas,
} from '../src/game/rendering/celestial/blackHoleAssets'
import { canStand3D } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { findInspectable } from '../src/game/interactions/inspect'
import { isWorldId, worldList } from '../src/game/worlds/registry'
import {
  armillary, arrival, bench, collision, entrances, hallHalfWidth, railFront, targets, telescope, windowFront,
} from '../src/game/worlds/singularity/layout'
import { panel } from '../src/game/worlds/singularity/kit'

describe('Singularity rendering', () => {
  it('preserves the shadow and centre across tiers and disposes all owned GPU objects', () => {
    for (const quality of ['low', 'standard', 'high'] as const) {
      const resource = createBlackHoleRenderer(quality)
      const { material, geometry } = resource
      expect(material.uniforms.center.value.toArray()).toEqual([...blackHoleCenter])
      expect(material.uniforms.shadowRadius.value).toBe(18)
      expect(material.uniforms.drift.value).toBe(0)
      expect(material.defines.DETAIL).toBe(celestialTiers[quality].detail)
      expect(material.uniforms.stars.value.image.width).toBe(celestialTiers[quality].atlasWidth)
      expect(material.depthWrite).toBe(false)
      const owned = [geometry, material, ...['stars', 'dust', 'filaments'].map(key => material.uniforms[key].value)]
      let released = 0
      owned.forEach(resource => resource.addEventListener('dispose', () => released++))
      resource.dispose()
      expect(released).toBe(owned.length)
    }
  })

  it('seeds stable star brightness and accretion filaments', () => {
    for (const create of [() => createStarAtlas('low'), createAccretionAtlas]) {
      const a = create()
      const b = create()
      const first = a.image.data!
      const second = b.image.data!
      expect(first.every((byte, index) => byte === second[index])).toBe(true)
      expect(new Set(first).size).toBeGreaterThan(70)
      a.dispose()
      b.dispose()
    }
  })

  it('orients upward floor panels and generates increasing metre UVs', () => {
    const slab = panel((u, v) => [2 * u, 0, -3 * v], 4, 3, [2, 3])
    expect(slab.getAttribute('normal').getY(8)).toBeCloseTo(1)
    expect(slab.getAttribute('uv').getX(19)).toBe(2)
    expect(slab.getAttribute('uv').getY(19)).toBe(3)
    slab.dispose()
  })
})

describe('Observatory access', () => {
  it('walks through the passage seam and jumps without allowing traversal through the viewport or baffle', () => {
    const player = { ...arrival }
    const motion = createPlayerMotion(arrival)
    const advance = (strafe: number, forward: number, frames: number, jump = false) => {
      for (let i = 0; i < frames; i++) stepPlayer(player, motion, strafe, forward, jump && i === 0, 1 / 60, collision)
    }
    advance(0, 1, 201)
    expect(player.z).toBeLessThan(14.4)
    expect(player.z).toBeGreaterThan(12.9)
    advance(0, 1, 160)
    expect(player.z).toBeCloseTo(10.0, 1)
    advance(1, 0, 82)
    expect(player.x).toBeGreaterThan(-2.5)
    advance(0, 1, 220, true)
    expect(motion.grounded).toBe(true)
    advance(0, 1, 600, true)
    expect(player.z).toBeGreaterThan(railFront(player.x) + .20)
    expect(player.z).toBeLessThan(railFront(player.x) + .49)
    expect(canStand3D(0, 1.4, windowFront(0), collision)).toBe(false)
  })

  it('grounds both instruments, the closed doors and bench in collision while preserving the aisle', () => {
    for (const { x, z } of [armillary, telescope, bench]) {
      expect(canStand3D(x, 0, z, collision)).toBe(false)
    }
    for (const { side, z } of entrances) {
      expect(canStand3D(side * (hallHalfWidth - .52), .49, z, collision)).toBe(false)
    }
    expect(canStand3D(0, 0, -4, collision)).toBe(true)
  })

  it('inspects the bench from nearby and points the seated eye at the fixed lens', () => {
    const eye = new Vector3(bench.x, 1.7, bench.z + 1.35)
    const aim = new Vector3(bench.x, .52, bench.z).sub(eye).normalize()
    const hit = findInspectable(new Ray(eye, aim), targets, collision.occluders)
    expect(hit?.id).toBe('observation-bench')
    expect(findInspectable(new Ray(eye.clone().addScaledVector(aim, -3), aim), targets, collision.occluders)).toBeNull()
    const seat = targets.find(target => target.id === hit?.id)?.seat
    expect(seat?.target).toEqual(blackHoleCenter)
    expect(seat?.position[1]).toBeCloseTo(1.23)
  })

  it('stays outside saved world IDs and production connections', () => {
    expect(isWorldId('singularity')).toBe(false)
    expect(worldList.flatMap(world => world.connections.map(connection => connection.targetWorldId)))
      .not.toContain('singularity')
  })
})
