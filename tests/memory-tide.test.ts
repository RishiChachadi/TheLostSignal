import { describe, expect, it, vi } from 'vitest'
import { createPlayer, createPlayerMotion, resetPlayer, resetPlayerMotion, stepPlayer } from '../src/game/core/player'
import { createStationAudio } from '../src/game/signal/canyonAudio'
import {
  defaultWorldProgress, discoverWorldEntry, PROGRESS_KEY, readWorldProgress, recordWorldTransition,
} from '../src/game/state/progress'
import { BASIN_BOUNDS, WATER_Y } from '../src/game/worlds/memoryTide/layout'
import { buildCourtyard } from '../src/game/worlds/memoryTide/buildCourtyard'
import { memoryTideWorld } from '../src/game/worlds/memoryTide/world'
import { receiverWorld } from '../src/game/worlds/receiver/world'
import { preloadSurfaceLibrary } from '../src/game/rendering/materials/surfaceLibrary'
import { DEFAULT_MOVEMENT_CONFIG, resolveWorldSpawn, worldMetadataRegistry } from '../src/game/worlds/registry'

function walkToward(
  player: ReturnType<typeof createPlayer>,
  motion: ReturnType<typeof createPlayerMotion>,
  targetX: number,
  targetZ: number,
  maxSeconds = 8,
) {
  const collision = memoryTideWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
  const fallback = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], 'arrival')
  const dt = 1 / 60
  const steps = Math.ceil(maxSeconds / dt)
  for (let i = 0; i < steps; i++) {
    const dx = targetX - player.x
    const dz = targetZ - player.z
    if (Math.hypot(dx, dz) < 0.16) break
    player.yaw = Math.atan2(-dx, -dz)
    stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
  }
}

describe('Memory Tide (M09)', () => {
  it('keeps the entire core route walkable with zero mandatory jumps', () => {
    const arrival = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], 'arrival')
    const player = createPlayer()
    resetPlayer(player, arrival)
    const motion = createPlayerMotion(arrival)

    expect(motion.y).toBeCloseTo(1.44)

    // 1. Arrival -> down North central ghat stair to shallow basin floor (y = 0) -> North stepping stones -> Pavilion 1F
    walkToward(player, motion, -2.0, -14.2, 4)
    walkToward(player, motion, -2.0, -9.2, 3)
    expect(motion.y).toBe(0)
    walkToward(player, motion, 0, -9.95, 2)
    expect(motion.y).toBeCloseTo(0.18)
    walkToward(player, motion, 0, -2.5, 4)
    expect(motion.y).toBeCloseTo(0.72)

    // 2. Pavilion 1F -> walk around to South stair foot -> interior eastern staircase -> Pavilion 2F gallery without jumping
    walkToward(player, motion, 0, 3.4, 3.5)
    walkToward(player, motion, 2.8, 3.4, 2.5)
    walkToward(player, motion, 2.8, -3.5, 4.5)
    expect(motion.y).toBeCloseTo(3.6)
    walkToward(player, motion, 0, -3.5, 2.5)
    expect(Math.abs(player.x)).toBeLessThan(1)
    expect(motion.y).toBeCloseTo(3.6)

    // 3. Back down 2F stairs -> East stepping stones -> East Colonnade -> Gathering Bench
    walkToward(player, motion, 2.8, -3.4, 2.5)
    walkToward(player, motion, 2.8, 3.8, 5)
    expect(motion.y).toBeCloseTo(0.72)
    walkToward(player, motion, 10.6, 0, 5)
    walkToward(player, motion, 16.4, 0, 4)
    expect(motion.y).toBeCloseTo(1.08)

    // 4. South exit along East Colonnade -> South Departure Gate without jumping
    walkToward(player, motion, 16.0, 14.0, 6)
    walkToward(player, motion, 0, 20.6, 8)
    expect(motion.y).toBeCloseTo(1.44)
    expect(player.z).toBeGreaterThan(20)
  })

  it('clamps jumps under the low West colonnade lintel and contains Pavilion 2F rim & stairwell', () => {
    const collision = memoryTideWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
    const fallback = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], 'arrival')
    const player = createPlayer()
    const motion = createPlayerMotion(fallback)

    // Under West colonnade lintel (bottomY = 3.18 above y = 1.08 -> foot max <= 1.38)
    resetPlayer(player, { id: 'west-lintel', x: -16.8, y: 1.08, z: 0, yaw: 0, pitch: 0 })
    resetPlayerMotion(motion, { id: 'west-lintel', x: -16.8, y: 1.08, z: 0, yaw: 0, pitch: 0 })
    let maxY = 0
    for (let i = 0; i < 45; i++) {
      stepPlayer(player, motion, 0, 0, i === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      maxY = Math.max(maxY, motion.y)
    }
    expect(maxY).toBeLessThanOrEqual(1.385)

    // Pavilion 2F outer balustrade prevents jumping off 2F gallery
    resetPlayer(player, { id: 'pavilion-2f', x: 0, y: 3.6, z: -3.6, yaw: 0, pitch: 0 })
    resetPlayerMotion(motion, { id: 'pavilion-2f', x: 0, y: 3.6, z: -3.6, yaw: 0, pitch: 0 })
    for (let i = 0; i < 45; i++) {
      stepPlayer(player, motion, 0, 1, i === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    }
    expect(player.z).toBeGreaterThan(-4.15)
    expect(motion.y).toBeCloseTo(3.6)
  })

  it('tracks Paper Boat release, Gathering Bench discovery, Cold Storage gate cue, and M08 save migration', () => {
    const baseState = { doorOpen: false, anomalyState: 'dormant' as const }
    const initial = memoryTideWorld.getInspectables({ ...baseState, worldDiscoveries: [] })
    expect(initial.find((item) => item.id === 'interact-paper-boat')?.name).toBe('Release Paper Boat')
    expect(initial.find((item) => item.id === 'portal-cold-storage')?.message).toContain('Take time to explore')

    const releasedOnly = memoryTideWorld.getInspectables({ ...baseState, worldDiscoveries: ['boat-released'] })
    expect(releasedOnly.find((item) => item.id === 'interact-paper-boat')?.name).toBe('Paper Boat')
    expect(releasedOnly.find((item) => item.id === 'portal-cold-storage')?.message).toContain('Take time to explore')

    const bothFound = memoryTideWorld.getInspectables({
      ...baseState,
      worldDiscoveries: ['boat-released', 'memory-courtyard-fragment'],
    })
    const coldStorageGate = bothFound.find((item) => item.id === 'portal-cold-storage')
    expect(coldStorageGate?.message).toContain('frozen mountain air')
    expect(coldStorageGate?.connection?.targetWorldId).toBe('cold-storage')

    // Legacy M08 save with `terrace` spawn and `stepwell-plinth` reads cleanly under M09
    const store = new Map<string, string>([
      [PROGRESS_KEY, JSON.stringify({
        version: 1,
        currentWorldId: 'memory-tide',
        currentSpawnId: 'terrace',
        unlockedWorlds: ['receiver', 'memory-tide'],
        worldDiscoveries: { 'memory-tide': ['stepwell-plinth'] },
      })],
    ])
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => { store.set(key, val) },
    }
    const migrated = readWorldProgress(mockStorage)
    expect(migrated.worldDiscoveries['memory-tide']).toContain('stepwell-plinth')
    const spawn = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], migrated.currentSpawnId)
    expect(spawn.y).toBeCloseTo(1.08)

    let progress = defaultWorldProgress()
    progress = recordWorldTransition(mockStorage, progress, 'memory-tide', 'arrival', 'receiver', 'passage-return')
    progress = discoverWorldEntry(mockStorage, progress, 'memory-tide', 'boat-released')
    expect(progress.worldDiscoveries['memory-tide']).toEqual(['boat-released'])
    expect(WATER_Y).toBeCloseTo(0.12)
    expect(BASIN_BOUNDS.minX).toBe(-13.5)
  })

  it('triggers optional canyon splash and memory audio cues and stays silent when inactive', () => {
    const nodesCreated: string[] = []
    class FakeParam {
      value = 0
      setValueAtTime = vi.fn((v: number) => { this.value = v })
      setTargetAtTime = vi.fn((v: number) => { this.value = v })
      linearRampToValueAtTime = vi.fn()
      exponentialRampToValueAtTime = vi.fn()
      cancelScheduledValues = vi.fn()
    }
    class FakeNode {
      gain = new FakeParam()
      frequency = new FakeParam()
      Q = new FakeParam()
      type = 'sine'
      loop = false
      buffer: unknown = null
      onended: (() => void) | null = null
      connect = vi.fn(() => this)
      disconnect = vi.fn()
      start = vi.fn()
      stop = vi.fn()
    }
    const context = {
      currentTime: 0,
      sampleRate: 48000,
      state: 'running',
      destination: {},
      createGain: vi.fn(() => { nodesCreated.push('gain'); return new FakeNode() }),
      createOscillator: vi.fn(() => { nodesCreated.push('osc'); return new FakeNode() }),
      createBiquadFilter: vi.fn(() => { nodesCreated.push('filter'); return new FakeNode() }),
      createBuffer: vi.fn(() => ({ getChannelData: () => new Float32Array(1024) })),
      createBufferSource: vi.fn(() => { nodesCreated.push('src'); return new FakeNode() }),
      close: vi.fn().mockResolvedValue(undefined),
    } as unknown as AudioContext

    const audio = createStationAudio(context)
    audio.update(false, 0, false)
    const baseCount = nodesCreated.length

    // Suspended AudioContext stays completely inert without spawning transient nodes
    ;(context as { state: string }).state = 'suspended'
    audio.play('splash')
    audio.play('memory')
    expect(nodesCreated.length).toBe(baseCount)

    // Active running AudioContext synthesizes splash + memory chord nodes and cleans up
    ;(context as { state: string }).state = 'running'
    audio.update(true, 0.72, false)
    audio.play('splash')
    expect(nodesCreated.length).toBeGreaterThan(baseCount)
    const afterSplash = nodesCreated.length
    audio.play('memory')
    expect(nodesCreated.length).toBeGreaterThan(afterSplash)

    audio.close()
  })

  it('builds indexed courtyard batches cleanly for low and detailed presets and exposes walkZone thresholds & safe preload hooks', async () => {
    for (const detailed of [false, true]) {
      const batch = buildCourtyard(detailed)
      expect(batch.sandstone.getAttribute('position').count).toBeGreaterThan(100)
      expect(batch.hardware.getAttribute('position').count).toBeGreaterThan(20)
      expect(batch.concrete.getAttribute('position').count).toBeGreaterThan(20)
      expect(batch.contactShadow.getAttribute('position').count).toBeGreaterThan(20)
      expect(batch.pillarMatrices.length).toBeGreaterThan(0)
      expect(batch.kanguraTransforms.length).toBeGreaterThan(0)

      // Zero sandstone/flagstone/ornament triangles may seal the open 2F stairwell shaft above the stairs.
      let shaftCeilingTris = 0
      for (const geo of [batch.sandstone, batch.flagstone, batch.ornament]) {
        const pos = geo.getAttribute('position')
        const idx = geo.index
        const count = idx ? idx.count / 3 : pos.count / 3
        for (let t = 0; t < count; t++) {
          const a = idx ? idx.getX(t * 3) : t * 3
          const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1
          const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2
          const minX = Math.min(pos.getX(a), pos.getX(b), pos.getX(c))
          const maxX = Math.max(pos.getX(a), pos.getX(b), pos.getX(c))
          const minY = Math.min(pos.getY(a), pos.getY(b), pos.getY(c))
          const maxY = Math.max(pos.getY(a), pos.getY(b), pos.getY(c))
          const minZ = Math.min(pos.getZ(a), pos.getZ(b), pos.getZ(c))
          const maxZ = Math.max(pos.getZ(a), pos.getZ(b), pos.getZ(c))
          if (maxX > 2.25 && minX < 3.35 && maxZ > -2.40 && minZ < 2.35 && maxY > 3.62 && minY < 6.15) {
            shaftCeilingTris++
          }
        }
      }
      expect(shaftCeilingTris).toBe(0)

      for (const geo of [
        batch.sandstone, batch.flagstone, batch.ornament, batch.distant, batch.concrete,
        batch.hardware, batch.glow, batch.foliage, batch.contactShadow,
        batch.pillarGeometry, batch.balusterGeometry, batch.kanguraGeometry,
      ]) {
        geo.dispose()
      }
    }

    const toMemoryTide = worldMetadataRegistry.receiver.connections[0]
    expect(toMemoryTide.atmosphereTone).toBe('warm-emergence')
    expect(toMemoryTide.walkZone?.[0][2]).toBeCloseTo(9.9)

    const toReceiver = worldMetadataRegistry['memory-tide'].connections[0]
    expect(toReceiver.atmosphereTone).toBe('cool-descent')
    expect(toReceiver.walkZone?.[0][2]).toBeCloseTo(-22.25)

    // Preload hooks must resolve safely even without DOM Image or with missing URLs
    await expect(receiverWorld.preload?.(true)).resolves.toBeUndefined()
    await expect(memoryTideWorld.preload?.(true)).resolves.toBeUndefined()
    await expect(preloadSurfaceLibrary({
      missing: { maps: { map: '/nonexistent.webp' }, roughness: 0.9 },
    }, false)).resolves.toBeUndefined()
  })

  it('enforces staircase ascent/descent, 2F underside ceiling clamp, wall jumps, pillar slides, side blocks, plinth falls, and low-FPS stability', () => {
    const collision = memoryTideWorld.getCollision({ doorOpen: false, anomalyState: 'dormant' })
    const fallback = resolveWorldSpawn(worldMetadataRegistry['memory-tide'], 'arrival')
    const player = createPlayer()
    const motion = createPlayerMotion(fallback)

    // 1. Individual step grounding across all 16 treads (0.54 m player footprint overlaps the next +0.18 m riser cleanly <= stepHeight 0.24)
    for (let i = 0; i < 16; i++) {
      const z = 2.6 - (i + 0.5) * 0.34
      const stepY = Number((0.72 + (i + 1) * 0.18).toFixed(2))
      const expectedY = Number((0.72 + (Math.min(i + 1, 15) + 1) * 0.18).toFixed(2))
      const pose = { id: `step-${i}`, x: 2.8, y: stepY, z, yaw: 0, pitch: 0 }
      resetPlayer(player, pose)
      resetPlayerMotion(motion, pose)
      stepPlayer(player, motion, 0, 0, false, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      expect(motion.y).toBeCloseTo(expectedY, 2)
      expect(motion.grounded).toBe(true)
    }

    // 2. Complete ascent & descent at 60 FPS and low FPS (15 FPS and 0.12 s clamped steps)
    for (const dt of [1 / 60, 1 / 15, 0.12]) {
      const foot = { id: 'stair-foot', x: 2.8, y: 0.72, z: 3.4, yaw: 0, pitch: 0 }
      resetPlayer(player, foot)
      resetPlayerMotion(motion, foot)
      for (let t = 0; t < 3.6; t += dt) {
        stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      }
      expect(player.z).toBeLessThan(-2.9)
      expect(motion.y).toBeCloseTo(3.6, 2)
      expect(motion.grounded).toBe(true)

      player.yaw = Math.PI
      for (let t = 0; t < 3.05; t += dt) {
        stepPlayer(player, motion, 0, 1, false, dt, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      }
      expect(player.z).toBeGreaterThan(2.9)
      expect(motion.y).toBeCloseTo(0.72, 2)
      expect(motion.grounded).toBe(true)
    }

    // 3. Ceiling clamp beneath 2F deck underside (minY = 3.28 -> maxY = 1.48 without snapping to fallback/safePose)
    const underLip = { id: 'under-2f-lip', x: 2.8, y: 1.08, z: 2.25, yaw: Math.PI, pitch: 0 }
    resetPlayer(player, underLip)
    resetPlayerMotion(motion, underLip)
    let peakY = underLip.y
    for (let f = 0; f < 45; f++) {
      stepPlayer(player, motion, 0, 1, f === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      peakY = Math.max(peakY, motion.y)
      expect(player.z).toBeGreaterThanOrEqual(2.2)
    }
    expect(peakY).toBeLessThanOrEqual(1.485)

    // 4. Jumping against 2F South U-turn guardrail & perimeter wall cannot traverse through obstacles
    const on2fSouth = { id: '2f-south', x: 2.8, y: 3.6, z: 3.3, yaw: 0, pitch: 0 }
    resetPlayer(player, on2fSouth)
    resetPlayerMotion(motion, on2fSouth)
    for (let f = 0; f < 50; f++) {
      stepPlayer(player, motion, 0, 1, f % 25 === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    }
    expect(player.z).toBeGreaterThanOrEqual(3.0)
    expect(motion.y).toBeCloseTo(3.6, 1)

    const atWestWall = { id: 'west-wall', x: -18.4, y: 1.08, z: 0, yaw: Math.PI / 2, pitch: 0 }
    resetPlayer(player, atWestWall)
    resetPlayerMotion(motion, atWestWall)
    for (let f = 0; f < 40; f++) {
      stepPlayer(player, motion, 0, 1, f === 0, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    }
    expect(player.x).toBeGreaterThanOrEqual(-18.75)

    // 5. Diagonal movement into 1F pillar [1.4, 0.72, 1.4] slides around the plinth rather than clipping inside
    const diagPillar = { id: 'pillar-diag', x: 0.65, y: 0.72, z: 2.15, yaw: -Math.PI / 4, pitch: 0 }
    resetPlayer(player, diagPillar)
    resetPlayerMotion(motion, diagPillar)
    for (let f = 0; f < 60; f++) {
      stepPlayer(player, motion, 0, 1, false, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      const insidePillar = Math.abs(player.x - 1.4) < 0.28 + 0.269 && Math.abs(player.z - 1.4) < 0.28 + 0.269
      expect(insidePillar).toBe(false)
    }
    expect(Math.hypot(player.x - diagPillar.x, player.z - diagPillar.z)).toBeGreaterThan(0.3)

    // 6. Approaching staircase West (X = 2.15), East (X = 3.45), and North (Z = -2.84) sides on 1F is blocked past step 0
    for (const [sx, sz, yaw, check] of [
      [1.75, 0.8, -Math.PI / 2, () => expect(player.x).toBeLessThanOrEqual(1.89)],
      [3.85, 0.8, Math.PI / 2, () => expect(player.x).toBeGreaterThanOrEqual(3.71)],
      [2.8, -3.3, Math.PI, () => expect(player.z).toBeLessThanOrEqual(-3.1)],
    ] as const) {
      const side = { id: 'stair-side', x: sx, y: 0.72, z: sz, yaw, pitch: 0 }
      resetPlayer(player, side)
      resetPlayerMotion(motion, side)
      for (let f = 0; f < 40; f++) {
        stepPlayer(player, motion, 0, 1, false, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
      }
      check()
      expect(motion.y).toBeCloseTo(0.72, 2)
    }

    // 7. Falling off the elevated 0.40 m side plinth lands grounded at basin floor (y = 0)
    const plinth = { id: 'plinth', x: -12.0, y: 0.4, z: -2.5, yaw: -Math.PI / 2, pitch: 0 }
    resetPlayer(player, plinth)
    resetPlayerMotion(motion, plinth)
    for (let f = 0; f < 60; f++) {
      stepPlayer(player, motion, 0, 1, false, 1 / 60, collision, DEFAULT_MOVEMENT_CONFIG, fallback)
    }
    expect(motion.y).toBeCloseTo(0, 2)
    expect(motion.grounded).toBe(true)
  })
})
