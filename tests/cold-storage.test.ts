import { describe, expect, it } from 'vitest'
import { createPlayerMotion, resetPlayer, resetPlayerMotion, stepPlayer, type Player } from '../src/game/core/player'
import { clearWorldProgress, discoverWorldEntry, readWorldProgress, recordWorldTransition, unlockWorld } from '../src/game/state/progress'
import { buildColdStorageFacility } from '../src/game/worlds/coldStorage/buildFacility'
import { coldStorageWorld } from '../src/game/worlds/coldStorage/world'
import { DEFAULT_MOVEMENT_CONFIG, validateWorldRegistry, worldMetadataRegistry } from '../src/game/worlds/registry'

function makeMemoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value) },
    removeItem: (key: string) => { map.delete(key) },
  }
}

describe('Cold Storage (M10)', () => {
  it('registers World 02 cleanly with valid bidirectional connections to Memory Tide', () => {
    expect(validateWorldRegistry(worldMetadataRegistry)).toEqual([])
    const meta = worldMetadataRegistry['cold-storage']
    expect(meta.code).toBe('WORLD 02')
    expect(meta.connections[0].targetWorldId).toBe('memory-tide')
    expect(worldMetadataRegistry['memory-tide'].connections[1].targetWorldId).toBe('cold-storage')
  })

  it('builds finite, bounded Cold Storage facility batches for all three presets', () => {
    for (const quality of ['low', 'standard', 'high']) {
      const batches = buildColdStorageFacility(quality !== 'low', quality === 'high')
      let totalTris = 0
      for (const geo of Object.values(batches)) {
        if (!geo) continue
        const pos = geo.getAttribute('position')
        expect(pos.count).toBeGreaterThan(0)
        expect(pos.array.every(Number.isFinite)).toBe(true)
        totalTris += geo.index ? geo.index.count / 3 : pos.count / 3
        geo.dispose()
      }
      expect(totalTris).toBeGreaterThan(1500)
      expect(totalTris).toBeLessThan(42000)
    }
  }, 15_000)

  it('traverses the 18-step exterior staircase smoothly up and down at both 60 Hz and 15 Hz', () => {
    const collision = coldStorageWorld.getCollision({ doorOpen: true, anomalyState: 'resolved', worldDiscoveries: [] })
    const fallback = coldStorageWorld.metadata.spawns.terrace
    for (const dt of [1 / 60, 1 / 15]) {
      const player: Player = { x: 5.4, y: 3.24, z: 3.5, yaw: Math.PI, pitch: 0 }
      const motion = createPlayerMotion({ ...fallback, x: 5.4, y: 3.24, z: 3.5, yaw: Math.PI, pitch: 0 })
      const steps = Math.round(4.5 / dt)
      for (let i = 0; i < steps; i++) {
        stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      }
      expect(player.z).toBeGreaterThan(11.1)
      expect(motion.y).toBeCloseTo(0, 2)
      expect(motion.grounded).toBe(true)

      // Walk back up the stairs to EL +3.24 m without jumping
      player.yaw = 0
      for (let i = 0; i < steps; i++) {
        stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      }
      expect(player.z).toBeLessThan(4.0)
      expect(motion.y).toBeCloseTo(3.24, 2)
      expect(motion.grounded).toBe(true)
    }
  })

  it('enforces railings, cliff boundaries, ceiling clearances, and departure tunnel limits even when jumping', () => {
    const collision = coldStorageWorld.getCollision({ doorOpen: true, anomalyState: 'resolved', worldDiscoveries: [] })
    const fallback = coldStorageWorld.metadata.spawns.terrace

    // 1. South terrace railing blocks walking or jumping off the cliff at Z = 4.2
    const player: Player = { x: -2.0, y: 3.24, z: 3.4, yaw: Math.PI, pitch: 0 }
    const motion = createPlayerMotion({ ...fallback, x: -2.0, y: 3.24, z: 3.4, yaw: Math.PI, pitch: 0 })
    for (let i = 0; i < 90; i++) {
      stepPlayer(player, motion, 0, 1, i % 25 === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    }
    expect(player.z).toBeLessThan(3.95)
    expect(motion.y).toBeGreaterThanOrEqual(3.24)

    // 2. Departure tunnel ceiling (bottomY = 2.95) clamps upward jump headroom (max foot Y <= 1.15)
    const tunnelPlayer: Player = { x: 22.5, y: 0, z: 12.7, yaw: -Math.PI / 2, pitch: 0 }
    const tunnelMotion = createPlayerMotion({ ...fallback, x: 22.5, y: 0, z: 12.7, yaw: -Math.PI / 2, pitch: 0 })
    let maxY = 0
    for (let i = 0; i < 40; i++) {
      stepPlayer(tunnelPlayer, tunnelMotion, 0, 0, i === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      maxY = Math.max(maxY, tunnelMotion.y)
    }
    expect(maxY).toBeLessThanOrEqual(1.16)

    // 3. Out-of-bounds drop recovers cleanly back to safePose
    tunnelMotion.y = -6.0
    stepPlayer(tunnelPlayer, tunnelMotion, 0, 0, false, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    expect(tunnelMotion.y).toBeGreaterThanOrEqual(-0.1)
  })

  it('offers inspection, activation and completion in order without changing the saved ID', () => {
    const state = { doorOpen: true, anomalyState: 'resolved' as const }
    for (const [phase, id, action] of [
      ['idle', 'inspect-frozen-reel', 'prepare'],
      ['armed', 'activate-restoration', 'start'],
      ['running', 'restoration-running', undefined],
    ] as const) {
      const target = coldStorageWorld.getInspectables({ ...state, restorationPhase: phase }).find((item) => item.id === id)
      expect(target?.id).toBe(id)
      expect(target?.restorationAction).toBe(action)
      expect(target?.discoveryId).toBeUndefined()
    }
    const legacy = coldStorageWorld.getInspectables({ ...state, worldDiscoveries: ['cold-restoration-bench'] })
    expect(legacy.find((item) => item.id === 'restoration-complete')?.restorationAction).toBeUndefined()
    expect(legacy.some((item) => item.id === 'activate-restoration')).toBe(false)
  })

  it('persists Cold Storage discoveries, gates The Anomaly threshold, and resets cleanly', () => {
    const storage = makeMemoryStorage()
    let progress = readWorldProgress(storage)
    progress = unlockWorld(storage, progress, 'memory-tide')
    progress = recordWorldTransition(storage, progress, 'cold-storage', 'arrival', 'memory-tide', 'departure-return')
    progress = discoverWorldEntry(storage, progress, 'cold-storage', 'cold-restoration-bench')
    progress = discoverWorldEntry(storage, progress, 'cold-storage', 'cold-mountain-overlook')

    const reloaded = readWorldProgress(storage)
    expect(reloaded.currentWorldId).toBe('cold-storage')
    expect(reloaded.unlockedWorlds).toContain('cold-storage')
    expect(reloaded.worldDiscoveries['cold-storage']).toEqual([
      'cold-restoration-bench',
      'cold-mountain-overlook',
    ])

    const inspectables = coldStorageWorld.getInspectables({
      doorOpen: true,
      anomalyState: 'resolved',
      worldDiscoveries: reloaded.worldDiscoveries['cold-storage'],
    })
    expect(inspectables.find((i) => i.id === 'restoration-complete')?.name).toBe('Restoration Workstation')
    expect(inspectables.find((i) => i.id === 'portal-anomaly')?.name).toBe('The Anomaly Threshold')
    expect(inspectables.find((i) => i.id === 'interact-observation-bench')?.seat).toBeDefined()

    clearWorldProgress(storage)
    const afterReset = readWorldProgress(storage)
    expect(afterReset.currentWorldId).toBe('receiver')
    expect(afterReset.worldDiscoveries).toEqual({})

    const p: Player = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }
    const m = createPlayerMotion()
    resetPlayer(p, coldStorageWorld.metadata.spawns.arrival)
    resetPlayerMotion(m, coldStorageWorld.metadata.spawns.arrival)
    expect(p.x).toBeCloseTo(-18.4, 2)
    expect(m.y).toBeCloseTo(3.24, 2)
  })
})

import { guardRuns, coldStorageFloors } from '../src/game/worlds/coldStorage/layout'
import { buildTerrainPatch } from '../src/game/worlds/coldStorage/MountainTerrain'

it('seats every railing plate on a slab and guards both sides of the lower walk', () => {
  for (const [x,,z,u,,w,n] of guardRuns) {
    for (let i=0; i<=n; i++) {
      const px=x+(u-x)*i/n, pz=z+(w-z)*i/n
      expect(coldStorageFloors.some(f => px >= f.minX+.055 && px <= f.maxX-.055 &&
        pz >= f.minZ+.055 && pz <= f.maxZ-.055)).toBe(true)
    }
  }
  expect(guardRuns.filter(([x,,z,u]) => x <= 9 && u >= 20.4 && z > 10)).toHaveLength(2)
})

it('keeps triangles adjacent to the decks below the walking surface', () => {
  for (const n of [54,82,158]) {
    const high=n===158
    const g=high ? buildTerrainPatch(-76,85,-68,48,158,120,0,true) : buildTerrainPatch(-58,66,-42,48,n,n)
    const p=g.attributes.position
    for (const f of coldStorageFloors) {
      let peak=-Infinity
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i), z=p.getZ(i)
        if(x>=f.minX-1 && x<=f.maxX+1 && z>=f.minZ-.95 && z<=f.maxZ+.95)
          peak=Math.max(peak,p.getY(i))
      }
      expect(peak).toBeLessThan(f.topY!)
    }
    g.dispose()
  }
})
