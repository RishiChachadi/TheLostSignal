import { describe, expect, it, vi } from 'vitest'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { createStationAudio, createStationAudioSession } from '../src/game/signal/canyonAudio'
import {
  clearWorldProgress, defaultWorldProgress, discoverWorldEntry, importSingularityArchive, PROGRESS_KEY, readWorldProgress,
  recordWorldTransition, saveWorldProgress, unlockWorld,
} from '../src/game/state/progress'
import { initialSession, transition } from '../src/game/state/session'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import {
  getWorldMetadata, loadWorldDefinition, resolveWorldSpawn, validateWorldRegistry, worldMetadataRegistry,
} from '../src/game/worlds/registry'
import type { WorldDefinition } from '../src/game/worlds/types'

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value) },
    removeItem: (key: string) => { map.delete(key) },
    map,
  }
}

describe('Multi-world registry and connections', () => {
  it('validates all worlds, spawns, connections, and gravity vectors cleanly', () => {
    expect(validateWorldRegistry(worldMetadataRegistry)).toEqual([])
    expect(getWorldMetadata('receiver')?.name).toBe('The Receiver')
    expect(getWorldMetadata('memory-tide')?.name).toBe('Memory Tide')
    expect(getWorldMetadata('nonexistent')).toBeNull()
  })

  it('catches broken connection targets, missing spawns, and invalid gravity vectors', () => {
    const broken = {
      ...worldMetadataRegistry,
      receiver: {
        ...worldMetadataRegistry.receiver,
        defaultSpawnId: 'missing-spawn',
        movement: {
          ...worldMetadataRegistry.receiver.movement,
          gravity: { magnitude: 0, direction: [0, 0, 0] as const },
        },
        connections: [
          {
            ...worldMetadataRegistry.receiver.connections[0],
            targetSpawnId: 'bad-target-spawn',
          },
        ],
      },
    }
    const errors = validateWorldRegistry(broken)
    expect(errors.length).toBeGreaterThanOrEqual(3)
  })

  it('resolves valid spawns and falls back to defaultSpawnId on unknown IDs', () => {
    const meta = worldMetadataRegistry.receiver
    expect(resolveWorldSpawn(meta, 'passage-return').id).toBe('passage-return')
    expect(resolveWorldSpawn(meta, 'does-not-exist').id).toBe('entry')
  })

  it('supports lazy world loading and rejects failed loads cleanly', async () => {
    const loaded = await loadWorldDefinition('memory-tide')
    expect(loaded.metadata.id).toBe('memory-tide')

    const mockWorld: WorldDefinition = {
      metadata: worldMetadataRegistry.receiver,
      Scene: () => null,
      getCollision: () => ({ floors: [], obstacles: [], ceilings: [], occluders: [] }),
      getInspectables: () => [],
    }
    const custom = await loadWorldDefinition('receiver', { receiver: async () => mockWorld })
    expect(custom).toBe(mockWorld)

    await expect(
      loadWorldDefinition('memory-tide', { 'memory-tide': async () => { throw new Error('network down') } }),
    ).rejects.toThrow('network down')
  })

  it('supports transitioning session state cleanly and cancelling/pausing interrupted transitions', () => {
    const playing = transition(initialSession, 'play')
    const transitioning = transition(playing, 'transition')
    expect(transitioning.phase).toBe('transitioning')
    expect(transition(transitioning, 'play').phase).toBe('playing')
    expect(transition(transitioning, 'pause').phase).toBe('paused')
  })
})

describe('Multi-world persistence and M07A.5 compatibility', () => {
  it('migrates M05/M07A.5 saves with resolved anomaly without erasing transmissions or anomalies', () => {
    const storage = memoryStorage({
      [TRANSMISSION_KEY]: JSON.stringify(['001']),
      [ANOMALY_KEY]: JSON.stringify({ 'anomaly-001': 'resolved' }),
    })
    const progress = readWorldProgress(storage)
    expect(progress.currentWorldId).toBe('receiver')
    expect(progress.currentSpawnId).toBe('entry')
    expect(progress.unlockedWorlds).toEqual(['receiver', 'memory-tide'])
    expect(storage.getItem(TRANSMISSION_KEY)).toBe('["001"]')
  })

  it('imports only recognised preview observations once and preserves the current save', () => {
    const previewKey = 'lost-signal:singularity-preview:v1'
    const original = JSON.stringify({ version: 1, worldDiscoveries: { singularity: [
      'singularity-clock-agreement', 'singularity-clock-agreement', 'unrecognised',
    ] } })
    const storage = memoryStorage({ [previewKey]: original })
    const saved = recordWorldTransition(storage, defaultWorldProgress(), 'anomaly', 'arrival')
    const migrated = importSingularityArchive(storage, saved)
    expect(migrated).toEqual({ ...saved, worldDiscoveries: { singularity: ['singularity-clock-agreement'] } })
    expect(storage.getItem(previewKey)).toBe(original)
    expect(readWorldProgress(storage)).toEqual(migrated)
    expect(importSingularityArchive(storage, migrated)).toBe(migrated)
    clearWorldProgress(storage)
    const reset = readWorldProgress(storage)
    expect(importSingularityArchive(storage, reset)).toBe(reset)
  })

  it('persists unlocked worlds, transitions, return spawns, and world discoveries accurately', () => {
    const storage = memoryStorage()
    let progress = defaultWorldProgress()
    progress = unlockWorld(storage, progress, 'memory-tide')
    progress = recordWorldTransition(storage, progress, 'memory-tide', 'arrival', 'receiver', 'passage-return')
    progress = discoverWorldEntry(storage, progress, 'memory-tide', 'stepwell-plinth')

    const reloaded = readWorldProgress(storage)
    expect(reloaded.currentWorldId).toBe('memory-tide')
    expect(reloaded.currentSpawnId).toBe('arrival')
    expect(reloaded.unlockedWorlds).toEqual(['receiver', 'memory-tide'])
    expect(reloaded.returnSpawns.receiver).toBe('passage-return')
    expect(reloaded.worldDiscoveries['memory-tide']).toEqual(['stepwell-plinth'])

    // Return to Receiver coherently preserves discoveries in Memory Tide.
    const back = recordWorldTransition(storage, reloaded, 'receiver', 'passage-return', 'memory-tide', 'arrival')
    expect(back.currentWorldId).toBe('receiver')
    expect(back.currentSpawnId).toBe('passage-return')
    expect(back.worldDiscoveries['memory-tide']).toEqual(['stepwell-plinth'])
  })

  it('recovers gracefully from malformed storage, unknown versions, invalid worlds, and unknown spawns', () => {
    expect(readWorldProgress({ getItem: () => '{bad json' })).toEqual(defaultWorldProgress())
    expect(readWorldProgress({
      getItem: () => JSON.stringify({ version: 99, currentWorldId: 'memory-tide' }),
    })).toEqual(defaultWorldProgress())
    expect(readWorldProgress({
      getItem: () => JSON.stringify({
        version: 1,
        currentWorldId: 'unknown-world',
        currentSpawnId: 'midair-99',
        unlockedWorlds: ['receiver', 'bogus'],
        worldDiscoveries: { 'memory-tide': ['stepwell-plinth', 'invalid-discovery'] },
      }),
    })).toEqual({
      version: 1,
      currentWorldId: 'receiver',
      currentSpawnId: 'entry',
      unlockedWorlds: ['receiver'],
      worldDiscoveries: { 'memory-tide': ['stepwell-plinth'] },
      returnSpawns: {},
    })

    expect(() => saveWorldProgress({ setItem: () => { throw new Error('quota') } }, defaultWorldProgress())).not.toThrow()
  })

  it('clears multi-world progress keys cleanly on reset', () => {
    const storage = memoryStorage({
      [PROGRESS_KEY]: JSON.stringify(defaultWorldProgress()),
      [ANOMALY_KEY]: JSON.stringify({ 'anomaly-001': 'resolved' }),
    })
    clearWorldProgress(storage)
    expect(storage.getItem(PROGRESS_KEY)).toBeNull()
    expect(storage.getItem(ANOMALY_KEY)).toBeNull()
  })
})

describe('Shared audio session cleanup across worlds', () => {
  it('supports courtyard ambient mode without hum and disposes active nodes cleanly', async () => {
    const createdNodes: Array<{ disconnect: ReturnType<typeof vi.fn> }> = []
    const gainNode = () => {
      const node = {
        gain: { value: 0, setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(() => node),
        disconnect: vi.fn(),
      }
      createdNodes.push(node)
      return node
    }
    const sourceNode = () => {
      const node = {
        buffer: null as unknown,
        loop: false,
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as null | (() => void),
        connect: vi.fn((dest: unknown) => dest),
        disconnect: vi.fn(),
      }
      createdNodes.push(node)
      return node
    }
    const filterNode = () => {
      const node = { type: '', frequency: { value: 0 }, Q: { value: 0 }, connect: vi.fn((dest: unknown) => dest), disconnect: vi.fn() }
      createdNodes.push(node)
      return node
    }
    const oscNode = () => {
      const node = { type: '', frequency: { value: 0 }, start: vi.fn(), stop: vi.fn(), connect: vi.fn((dest: unknown) => dest), disconnect: vi.fn() }
      createdNodes.push(node)
      return node
    }

    const fakeContext = {
      state: 'running',
      currentTime: 1,
      sampleRate: 44100,
      destination: {},
      createGain: gainNode,
      createBiquadFilter: filterNode,
      createOscillator: oscNode,
      createBufferSource: sourceNode,
      createBuffer: () => ({ getChannelData: () => new Float32Array(44100 * 2) }),
      resume: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
    } as unknown as AudioContext

    const graph = createStationAudio(fakeContext)
    graph.update(true, 0.5, false) // Courtyard ambient mode (ambientHum = false)
    const humGainNode = createdNodes.find((n) => 'gain' in n && (n as { gain: { value: number } }).gain.value === 0.046) as
      | { gain: { setTargetAtTime: ReturnType<typeof vi.fn> } }
      | undefined
    expect(humGainNode?.gain.setTargetAtTime).toHaveBeenCalledWith(0, 1, 0.25)

    const session = createStationAudioSession(() => fakeContext)
    await session.enable()
    session.update(true, 0.4, false)
    session.dispose()
    expect(fakeContext.resume).toHaveBeenCalledTimes(1)
  })
})
