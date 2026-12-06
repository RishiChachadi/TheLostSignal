import { expect, it, vi } from 'vitest'
import {
  advanceLock, BLOCK, CARRIER_STRENGTH, createReceiverSignal, describeSignalStatus,
  generateSignal, LOCK_MS, MAX_CLIPPING, MIN_LEVEL, MIN_QUALITY, TICK,
} from '../src/game/signal/receiverSignal'
import { createRadioAudio, createRadioAudioSession } from '../src/game/signal/radioAudio'
import { readTransmissions, receiverTransmission, recoverTransmission } from '../src/game/signal/transmissions'
import { initialSession, transition } from '../src/game/state/session'
import { knobRotation } from '../src/game/worlds/receiver/InstrumentFace'

it('generates repeatable interference and noise around the transmitted carrier', () => {
  const a = new Float32Array(BLOCK)
  const b = new Float32Array(BLOCK)
  generateSignal(a, 431)
  generateSignal(b, 431)
  expect(a).toEqual(b)
  generateSignal(b, 432)
  expect(a).not.toEqual(b)
  generateSignal(b, 431, 0)
  expect(a).not.toEqual(b)
})

it('rejects adjacent settings and strong interfering carriers from measured pilot metrics', () => {
  const signal = createReceiverSignal()
  for (const seed of [431, 463, 514, 601]) {
    expect(signal.analyze(448, 1, seed).candidate).toBe(true)
    for (const frequency of [280, 288, 320, 440, 456, 592, 704]) {
      expect(signal.analyze(frequency, 1, seed).candidate).toBe(false)
    }
    expect(signal.analyze(288, 1, seed).strength).toBeGreaterThan(0.5)
  }
})

it('amplifies signal and noise together, and prevents lock when weak or clipping', () => {
  const signal = createReceiverSignal()
  const weak = signal.analyze(448, 0.4, 431)
  const peak = Math.max(...signal.waveform.map(Math.abs))
  const normal = signal.analyze(448, 1, 431)
  expect(normal.quality).toBe(weak.quality)
  expect(Math.max(...signal.waveform.map(Math.abs))).toBeCloseTo(peak * 2.5)
  expect(weak.candidate).toBe(false)
  expect(signal.analyze(448, 2.5, 431).clipping).toBeGreaterThan(0.1)
  expect(signal.analyze(448, 2.5, 431).candidate).toBe(false)
  expect(Math.max(...signal.waveform)).toBe(1)
})

it('requires continuous good reception and resets across invalid or interrupted samples', () => {
  let held = 0
  for (let frame = 0; frame < LOCK_MS / TICK - 1; frame++) held = advanceLock(held, true, TICK)
  expect(held).toBe(LOCK_MS - TICK)
  expect(advanceLock(held, true, TICK)).toBe(LOCK_MS)
  expect(advanceLock(held, false, TICK)).toBe(0)
  expect(advanceLock(held, true, 1000)).toBe(0)
})

it('persists one recovered record and routes instrument exit through pause', () => {
  let data: string | null = null
  const storage = { getItem: () => data, setItem: (_: string, value: string) => { data = value } }
  const event = { type: 'signal-recovered', transmission: receiverTransmission } as const
  const ids = recoverTransmission(storage, [], event)
  expect(readTransmissions(storage)).toEqual(['001'])
  expect(recoverTransmission(storage, ids, event)).toBe(ids)
  const active = transition(transition(initialSession, 'play'), 'operate')
  expect(active.phase).toBe('instrument')
  expect(transition(active, 'play')).toBe(active)
  expect(transition(active, 'pause').phase).toBe('paused')
})

it('starts the bounded audio graph, ramps mute, and disposes exactly once', async () => {
  vi.useFakeTimers()
  const param = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const node = () => {
    const result = { gain: param(), frequency: param(), connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() }
    result.connect.mockImplementation((next: unknown) => next)
    return result
  }
  const [master, hiss, carrier, osc, noise, filter] = Array.from({ length: 6 }, node)
  const context = {
    sampleRate: 40, currentTime: 1, state: 'running', destination: {},
    createGain: vi.fn().mockReturnValueOnce(master).mockReturnValueOnce(hiss).mockReturnValueOnce(carrier),
    createOscillator: () => osc, createBufferSource: () => noise, createBiquadFilter: () => filter,
    createBuffer: () => ({ getChannelData: () => new Float32Array(40) }), close: vi.fn().mockResolvedValue(undefined),
  }
  vi.stubGlobal('window', globalThis)
  try {
    const audio = createRadioAudio(context as unknown as AudioContext)
    expect(noise.start).toHaveBeenCalledOnce()
    audio.update(0.8, false, false)
    expect(master.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.065, 1, 0.035)
    audio.update(0.8, false, true)
    expect(master.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 1, 0.035)
    audio.close()
    audio.close()
    await vi.advanceTimersByTimeAsync(100)
    expect(osc.stop).toHaveBeenCalledOnce()
    expect(master.disconnect).toHaveBeenCalledOnce()
    expect(context.close).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
})

it('sweeps physical knob angles clockwise and keeps detector and status thresholds consistent', () => {
  expect(knobRotation(0)).toBeCloseTo(2.32)
  expect(knobRotation(0.5)).toBeCloseTo(0)
  expect(knobRotation(1)).toBeCloseTo(-2.32)
  expect(knobRotation(0)).toBeGreaterThan(knobRotation(0.5))
  expect(knobRotation(0.5)).toBeGreaterThan(knobRotation(1))

  expect(describeSignalStatus({
    quality: MIN_QUALITY - 0.002, strength: CARRIER_STRENGTH + 0.1, clipping: 0, level: MIN_LEVEL - 0.1, candidate: false,
  }, false)).toBe('Carrier detected')
  expect(describeSignalStatus({
    quality: MIN_QUALITY + 0.01, strength: 0.9, clipping: 0, level: MIN_LEVEL - 0.01, candidate: false,
  }, false)).toBe('Weak signal · raise gain')
  expect(describeSignalStatus({
    quality: MIN_QUALITY + 0.1, strength: 0.9, clipping: MAX_CLIPPING, level: 0.9, candidate: false,
  }, false)).toBe('Overload · lower gain')
  expect(describeSignalStatus({
    quality: MIN_QUALITY + 0.1, strength: 0.9, clipping: 0, level: MIN_LEVEL, candidate: true,
  }, false)).toBe('Holding signal')
  expect(describeSignalStatus({
    quality: 0, strength: 0, clipping: 0, level: 0, candidate: false,
  }, true)).toBe('Transmission recovered')
})

it('recovers cleanly from malformed or throwing transmission storage', () => {
  expect(readTransmissions({ getItem: () => 'not-json[' })).toEqual([])
  expect(readTransmissions({ getItem: () => '{"id":"001"}' })).toEqual([])
  expect(readTransmissions({ getItem: () => '["999","001","001"]' })).toEqual(['001'])
  expect(readTransmissions({ getItem: () => { throw new Error('denied') } })).toEqual([])
})

function mockAudioContext(resumeImpl: () => Promise<void>) {
  const param = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const node = () => {
    const result = { gain: param(), frequency: param(), connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() }
    result.connect.mockImplementation((next: unknown) => next)
    return result
  }
  const [master, hiss, carrier, osc, noise, filter] = Array.from({ length: 6 }, node)
  const context = {
    sampleRate: 40, currentTime: 1, state: 'suspended', destination: {},
    createGain: vi.fn().mockReturnValueOnce(master).mockReturnValueOnce(hiss).mockReturnValueOnce(carrier),
    createOscillator: () => osc, createBufferSource: () => noise, createBiquadFilter: () => filter,
    createBuffer: () => ({ getChannelData: () => new Float32Array(40) }),
    resume: vi.fn(resumeImpl),
    close: vi.fn().mockResolvedValue(undefined),
  }
  return { context: context as unknown as AudioContext, master }
}

it('serializes rapid audio toggles, handles failed init, and cancels pending init on exit', async () => {
  let resolveResume!: () => void
  const first = mockAudioContext(() => new Promise<void>((resolve) => { resolveResume = resolve }))
  const createContext = vi.fn(() => first.context)
  const session = createRadioAudioSession(createContext)

  const click1 = session.toggle(() => ({ quality: 0.8, recovered: false }))
  const click2 = session.toggle(() => ({ quality: 0.8, recovered: false }))
  expect(createContext).toHaveBeenCalledOnce()
  expect(session.muted).toBe(true)
  resolveResume()
  expect(await click1).toBe(false)
  expect(await click2).toBe(true)
  expect(session.muted).toBe(false)

  // Exiting instrument mode while resume() is pending disposes and suppresses late unmute.
  session.dispose()
  expect(first.context.close).toHaveBeenCalledOnce()
  expect(session.muted).toBe(true)

  let resolveInterrupted!: () => void
  const second = mockAudioContext(() => new Promise<void>((resolve) => { resolveInterrupted = resolve }))
  const interruptedSession = createRadioAudioSession(() => second.context)
  const pendingToggle = interruptedSession.toggle(() => ({ quality: 0.5, recovered: false }))
  interruptedSession.dispose()
  resolveInterrupted()
  expect(await pendingToggle).toBe(true)
  expect(interruptedSession.muted).toBe(true)
  expect(second.context.close).toHaveBeenCalledOnce()

  // Failed resume cleans up and allows a subsequent retry.
  const failing = mockAudioContext(() => Promise.reject(new Error('blocked')))
  const recovery = mockAudioContext(() => Promise.resolve())
  let attempt = 0
  const retrySession = createRadioAudioSession(() => (attempt++ === 0 ? failing.context : recovery.context))
  expect(await retrySession.toggle(() => ({ quality: 0.4, recovered: false }))).toBe(true)
  expect(failing.context.close).toHaveBeenCalledOnce()
  expect(await retrySession.toggle(() => ({ quality: 0.9, recovered: true }))).toBe(false)
  expect(recovery.master.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.065, 1, 0.035)
})
