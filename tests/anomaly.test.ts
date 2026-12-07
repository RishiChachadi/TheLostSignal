import { PerspectiveCamera } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  ANOMALY_KEY, clearProgressStorage, createAnomalyRuntime, isAnomalyTransformed, isExitUnlocked,
  readAnomalies, saveAnomalyState, staircaseAnomaly, stepAnomaly,
} from '../src/game/anomalies/anomaly'
import { VisibilityMonitor } from '../src/game/anomalies/visibility'
import { canStand, moveWithCollisions } from '../src/game/core/collision'
import { occluders } from '../src/game/interactions/inspect'
import { createStationAudioSession } from '../src/game/signal/canyonAudio'
import { readTransmissions, receiverTransmission, recoverTransmission, TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { getFloors, getObstacles } from '../src/game/worlds/receiver/layout'

describe('Anomaly progression state machine', () => {
  it('progresses from dormant through armed, unobserved, transformed, to discovered', () => {
    const runtime = createAnomalyRuntime()
    expect(runtime.state).toBe('dormant')

    // Remains dormant while still operating the receiver.
    expect(stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: true, playing: false,
      elapsedMs: 100, anyPoseObserved: false, transformedObserved: false,
    })).toBe('dormant')

    // Arms once transmission is recovered and instrument mode is exited.
    expect(stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: false, playing: false,
      elapsedMs: 100, anyPoseObserved: false, transformedObserved: false,
    })).toBe('armed')

    // Cannot enter unobserved during the normality window even when looking away.
    for (let i = 0; i < 20; i++) {
      stepAnomaly(runtime, {
        hasTriggerTransmission: true, operating: false, playing: true,
        elapsedMs: 190, anyPoseObserved: false, transformedObserved: false,
      })
    }
    expect(runtime.state).toBe('armed')

    // Prevents transformation while either staircase pose is observed.
    for (let i = 0; i < 10; i++) {
      stepAnomaly(runtime, {
        hasTriggerTransmission: true, operating: false, playing: true,
        elapsedMs: 150, anyPoseObserved: true, transformedObserved: false,
      })
    }
    expect(runtime.state).toBe('armed')

    // Rapid camera sweep shorter than unobservedHoldMs resets when observed again.
    stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: false, playing: true,
      elapsedMs: 200, anyPoseObserved: false, transformedObserved: false,
    })
    stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: false, playing: true,
      elapsedMs: 200, anyPoseObserved: false, transformedObserved: false,
    })
    expect(runtime.state).toBe('unobserved')
    stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: false, playing: true,
      elapsedMs: 50, anyPoseObserved: true, transformedObserved: false,
    })
    expect(runtime.state).toBe('armed')
    expect(runtime.unobservedMs).toBe(0)

    // Continuous unobserved interval completes transformation.
    for (let i = 0; i < 5; i++) {
      stepAnomaly(runtime, {
        hasTriggerTransmission: true, operating: false, playing: true,
        elapsedMs: 150, anyPoseObserved: false, transformedObserved: false,
      })
    }
    expect(runtime.state).toBe('transformed')
    expect(isAnomalyTransformed(runtime.state)).toBe(true)
    expect(isExitUnlocked(runtime.state)).toBe(false)

    // Looking at the transformed staircase continuously leads to discovery.
    for (let i = 0; i < 3; i++) {
      stepAnomaly(runtime, {
        hasTriggerTransmission: true, operating: false, playing: true,
        elapsedMs: 150, anyPoseObserved: true, transformedObserved: true,
      })
    }
    expect(runtime.state).toBe('discovered')
    expect(isExitUnlocked(runtime.state)).toBe(true)
  })

  it('does not reset or duplicate progression on repeated trigger events', () => {
    const runtime = createAnomalyRuntime('transformed')
    expect(stepAnomaly(runtime, {
      hasTriggerTransmission: true, operating: false, playing: true,
      elapsedMs: 50, anyPoseObserved: false, transformedObserved: false,
    })).toBe('transformed')

    const discovered = createAnomalyRuntime('discovered')
    expect(stepAnomaly(discovered, {
      hasTriggerTransmission: true, operating: false, playing: true,
      elapsedMs: 50, anyPoseObserved: false, transformedObserved: false,
    })).toBe('discovered')
  })
})

describe('Visibility monitor', () => {
  it('treats south/desk views as unobserved and detects transformed sightlines from the bay', () => {
    const monitor = new VisibilityMonitor()
    const camera = new PerspectiveCamera(58, 960 / 600, 0.07, 390)

    // Facing south toward the archive cabinet: both original and alternate poses are out of view.
    camera.position.set(-0.22, 1.7, 2.54)
    camera.rotation.set(0, Math.PI, 0, 'YXZ')
    expect(monitor.evaluate(camera, occluders)).toEqual({ anyPoseObserved: false, transformedObserved: false })

    // Inside the enclosed entrance corridor looking north: solid west wall blocks sightline.
    camera.position.set(-7.35, 1.7, 3.47)
    camera.rotation.set(0, -0.35, 0, 'YXZ')
    expect(monitor.evaluate(camera, occluders).transformedObserved).toBe(false)

    // At the north observation bay looking out across the canyon: clearly observes transformed stair.
    camera.position.set(0, 1.7, -4.4)
    camera.rotation.set(0.1, -0.45, 0, 'YXZ')
    const bay = monitor.evaluate(camera, occluders)
    expect(bay.anyPoseObserved).toBe(true)
    expect(bay.transformedObserved).toBe(true)
  })
})

describe('Exit door collision and transitional passage bounds', () => {
  it('blocks the exit when closed and allows safe traversal up to the passage boundary when open', () => {
    const closedFloors = getFloors(false)
    const closedObstacles = getObstacles(false)
    const playerClosed = { x: 3.25, z: 3.7 }
    moveWithCollisions(playerClosed, 0, 4, closedFloors, closedObstacles)
    expect(playerClosed.z).toBeLessThan(4.0)

    const openFloors = getFloors(true)
    const openObstacles = getObstacles(true)
    const playerOpen = { x: 3.25, z: 3.7 }
    moveWithCollisions(playerOpen, 0, 8, openFloors, openObstacles)
    expect(playerOpen.z).toBeGreaterThan(9.5)
    expect(playerOpen.z).toBeLessThanOrEqual(9.9)
    expect(canStand({ x: 3.25, z: 10.3 }, openFloors, openObstacles)).toBe(false)
    expect(canStand({ x: 4.16, z: 5.0 }, openFloors, openObstacles)).toBe(false)
  })
})

describe('Anomaly persistence, migration, and progress reset', () => {
  it('persists anomaly state, migrates M04.1 saves cleanly, and clears on progress reset', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value) },
      removeItem: (key: string) => { store.delete(key) },
    }

    // Simulate a Milestone 04.1 save: transmission 001 present, no anomaly key yet.
    recoverTransmission(storage, [], { type: 'signal-recovered', transmission: receiverTransmission })
    expect(readTransmissions(storage)).toEqual(['001'])
    expect(readAnomalies(storage)).toEqual({})

    // Malformed anomaly storage degrades cleanly without throwing or corrupting transmissions.
    store.set(ANOMALY_KEY, '{"anomaly-001":"invalid","other":123}')
    expect(readAnomalies(storage)).toEqual({})
    expect(readTransmissions(storage)).toEqual(['001'])

    saveAnomalyState(storage, staircaseAnomaly.id, 'transformed')
    expect(readAnomalies(storage)).toEqual({ [staircaseAnomaly.id]: 'transformed' })
    saveAnomalyState(storage, staircaseAnomaly.id, 'discovered')
    expect(readAnomalies(storage)).toEqual({ [staircaseAnomaly.id]: 'discovered' })

    clearProgressStorage(storage)
    expect(store.has(TRANSMISSION_KEY)).toBe(false)
    expect(store.has(ANOMALY_KEY)).toBe(false)
    expect(readTransmissions(storage)).toEqual([])
    expect(readAnomalies(storage)).toEqual({})
  })
})

describe('Station ambient audio session', () => {
  it('enables cleanly, triggers resonance once, and disposes on pause/exit', async () => {
    const param = () => ({ value: 0, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() })
    const node = () => {
      const r = { gain: param(), frequency: param(), Q: param(), type: 'sine', connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() }
      r.connect.mockImplementation((next: unknown) => next)
      return r
    }
    const nodes = Array.from({ length: 13 }, node)
    let idx = 0
    const context = {
      sampleRate: 40, currentTime: 1, state: 'suspended', destination: {},
      createGain: () => nodes[idx++], createOscillator: () => nodes[idx++],
      createBufferSource: () => nodes[idx++], createBiquadFilter: () => nodes[idx++],
      createBuffer: () => ({ getChannelData: () => new Float32Array(80) }),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    }
    const session = createStationAudioSession(() => context as unknown as AudioContext)
    await session.enable()
    session.triggerResonance()
    session.triggerResonance()
    expect(idx).toBe(9)
    session.update(true, 0.5)
    session.inspect()
    // No cue starts while the context is suspended.
    session.play('shuffle')
    expect(idx).toBe(9)
    context.state = 'running'
    session.play('step')
    expect(idx).toBe(9)
    session.play('shuffle')
    expect(nodes[9].start).toHaveBeenCalledOnce()
    expect(idx).toBe(12)
    session.update(true, 0)
    expect(nodes[9].disconnect).toHaveBeenCalledOnce()
    context.state = 'suspended'
    session.disable()
    expect(session.enabled).toBe(false)
    expect(context.close).toHaveBeenCalledOnce()
  })
})
