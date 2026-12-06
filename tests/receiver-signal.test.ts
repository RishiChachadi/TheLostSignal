import { expect, it, vi } from 'vitest'
import { advanceLock, BLOCK, createReceiverSignal, generateSignal, LOCK_MS, TICK } from '../src/game/signal/receiverSignal'
import { createRadioAudio } from '../src/game/signal/radioAudio'
import { readTransmissions, receiverTransmission, recoverTransmission } from '../src/game/signal/transmissions'
import { initialSession, transition } from '../src/game/state/session'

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
