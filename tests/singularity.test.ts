import { describe, expect, it } from 'vitest'
import { Ray, Vector3 } from 'three'
import {
  blackHoleCenter, celestialTiers, createAccretionAtlas, createBlackHoleRenderer, createStarAtlas,
} from '../src/game/rendering/celestial/blackHoleAssets'
import { canStand3D, supportFloorY } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { findInspectable } from '../src/game/interactions/inspect'
import { isWorldId, worldMetadataRegistry } from '../src/game/worlds/registry'
import {
  armillary, arrival, bench, collision, entrances, galleryElevation, hallHalfWidth, passageEnd,
  railFront, structuralWindowPosts, targets, telescope, windowFront, windowPosts,
} from '../src/game/worlds/singularity/layout'
import { openRooms, labLayout, world } from '../src/game/worlds/singularity/labs'
import { floorUV } from '../src/game/worlds/singularity/floorFinish'
import { panel } from '../src/game/worlds/singularity/kit'

describe('Singularity rendering', () => {
  it('preserves the shadow and centre across tiers and disposes all owned GPU objects', () => {
    for (const quality of ['low', 'standard', 'high'] as const) {
      const resource = createBlackHoleRenderer(quality)
      const { material, geometry } = resource
      expect(material.uniforms.center.value.toArray()).toEqual([...blackHoleCenter])
      expect(material.uniforms.shadowRadius.value).toBe(23.8)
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

  it('projects the shadow center between window frames from the hero and seated poses', () => {
    const [hx, , hz] = blackHoleCenter
    for (const [x, z] of [[-1.1, -2.15], [bench.x, bench.z]]) {
      let projectedX = x
      for (let i = 0; i < 4; i++) {
        const fraction = (windowFront(projectedX) - z) / (hz - z)
        projectedX = x + (hx - x) * fraction
      }
      expect(Math.min(...windowPosts.map(post => Math.abs(projectedX - post)))).toBeGreaterThan(1)
      expect(Math.min(...structuralWindowPosts.map(post => Math.abs(projectedX - post)))).toBeGreaterThan(4)
    }
  })

  it('uses a single world-aligned and upright floor texture projection from hall to passage', () => {
    expect(floorUV(-12, -19)).toEqual([0, 1])
    expect(floorUV(12, 24)).toEqual([1, 0])
    expect(floorUV(0, 2.1)[0]).toBe(floorUV(0, -7.75)[0])
    expect(floorUV(0, 2.1)[1]).toBeLessThan(floorUV(0, -7.75)[1])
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

  it('grounds both instruments, the door jambs and bench in collision while preserving the aisle', () => {
    for (const { x, z } of [armillary, telescope, bench]) {
      expect(canStand3D(x, 0, z, collision)).toBe(false)
    }
    for (const { side, z } of entrances) {
      expect(canStand3D(side * (hallHalfWidth - .52), .49, z, collision)).toBe(true)
      for (const edge of [-1, 1]) expect(canStand3D(side * hallHalfWidth, 0, z + edge * 1.6, collision)).toBe(false)
    }
    expect(canStand3D(0, 0, -4, collision)).toBe(true)
  })

  it('keeps the side walls and span of the panorama guarded and supports a walk back through the arrival seam', () => {
    for (const x of [-10.4, -7.5, -2, 0, 2, 7.5, 10.4]) {
      expect(canStand3D(x, .51, railFront(x), collision)).toBe(false)
    }
    for (const side of [-1, 1]) {
      for (const z of [-12, 0, 12]) expect(canStand3D(side * hallHalfWidth, .51, z, collision)).toBe(false)
      expect(supportFloorY(side * 9.4, 4.6, galleryElevation, collision.floors)).toBe(0)
    }
    expect(canStand3D(arrival.x, 0, passageEnd, collision)).toBe(false)
    const player = { ...arrival, z: 13.1, yaw: Math.PI }
    const motion = createPlayerMotion(player)
    for (let i = 0; i < 180; i++) stepPlayer(player, motion, 0, 1, false, 1 / 60, collision)
    expect(player.z).toBeGreaterThan(20.5)
    expect(motion.grounded).toBe(true)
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

  for (const r of openRooms) it('walks both ways through ' + r.id + ' and protects the instruments', () => {
    const player = { ...arrival, x: -8, z: r.door, yaw: Math.PI / 2 }
    const motion = createPlayerMotion(player)
    for (const direction of [1, -1]) {
      for (let i = 0; i < 35; i++) stepPlayer(player, motion, 0, direction, false, .1, collision)
      expect(player.x).toBeCloseTo(direction === 1 ? -17.1 : -8, 5)
      expect(motion.grounded).toBe(true)
    }
    const lab = labLayout(r)
    for (const [[x, , z]] of [...lab.blockers, lab.consoleBox]) {
      expect(canStand3D(x, 0, z, collision)).toBe(false)
    }
    const eye = new Vector3(...world(r, 0, 1.7, r.desk + 1.5))
    const aim = new Vector3(...world(r, 0, 1.15, r.desk)).sub(eye).normalize()
    expect(findInspectable(new Ray(eye, aim), targets, collision.occluders)?.id).toBe(r.id)
    expect(findInspectable(new Ray(eye.clone().addScaledVector(aim, -1.6), aim), targets, collision.occluders)).toBeNull()
    for (const side of [-1, 1]) {
      const [x, , z] = world(r, side * (r.half - (r.id === 'quantum' ? .98 : 1.55)), 0, 0)
      expect(canStand3D(x, 0, z, collision)).toBe(true)
    }
  })

  for (const r of openRooms) it('can circle ' + r.id + ' and recover the last safe pose', () => {
    const [width, rear, front] = {
      relativity: [6.1, -3.7, 3.24], quantum: [3, -2.34, 1.8], chaos: [5.65, -3.5, 3.1],
    }[r.id]
    const [x, , z] = world(r, 0, 0, front)
    const player = { ...arrival, x, z }
    const motion = createPlayerMotion(player)
    for (const [u, v] of [[width, front], [width, rear], [-width, rear], [-width, front], [0, front]]) {
      const [tx, , tz] = world(r, u, 0, v)
      player.yaw = Math.atan2(player.x - tx, player.z - tz)
      let seconds = Math.hypot(player.x - tx, player.z - tz) / 2.6
      for (; seconds > 0; seconds -= .1) stepPlayer(player, motion, 0, 1, false, Math.min(.1, seconds), collision)
      expect(player.x).toBeCloseTo(tx, 6)
      expect(player.z).toBeCloseTo(tz, 6)
      expect(motion.grounded).toBe(true)
    }
    player.x = NaN
    stepPlayer(player, motion, 0, 0, false, .01, collision)
    expect(player.x).toBeCloseTo(x, 6)
    expect(player.z).toBeCloseTo(z, 6)
  })

  it('links the two saved world spawns at the dials', () => {
    expect(isWorldId('singularity')).toBe(true)
    const { anomaly, singularity } = worldMetadataRegistry
    const departure = anomaly.connections.find(connection => connection.targetWorldId === 'singularity')!
    expect(departure.targetSpawnId).toBe(arrival.id)
    expect(singularity.connections[0].targetSpawnId).toBe(departure.returnSpawnId)
    expect(singularity.connections.map(connection => connection.targetWorldId)).toEqual(['anomaly'])
    expect(canStand3D(arrival.x, arrival.y, arrival.z, collision)).toBe(true)
  })
})
