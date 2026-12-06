export const tuning = { min: 240, max: 720, step: 8, initial: 320 }
export const amplification = { min: 25, max: 250, step: 5, initial: 100 }
export const BLOCK = 256
export const SAMPLE_RATE = 2048
export const TICK = 50
export const LOCK_MS = 2400
export const MIN_QUALITY = 0.71
export const MIN_LEVEL = 0.46
export const MAX_CLIPPING = 0.025
export const CARRIER_STRENGTH = 0.36
const half = BLOCK / 2
const tau = Math.PI * 2
const pilotRatio = 0.52

export interface SignalReading {
  quality: number
  strength: number
  clipping: number
  level: number
  candidate: boolean
}

export function generateSignal(buffer: Float32Array, seed: number, carrier = 448) {
  const phase = (seed % 101) * 0.071
  let state = seed >>> 0
  for (let i = 0; i < buffer.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const t = tau * i / SAMPLE_RATE
    const pilot = i < half ? 1 : pilotRatio
    buffer[i] = 0.69 * pilot * Math.sin(t * carrier + phase)
      + 0.46 * Math.sin(t * 288 + 0.4) + 0.39 * Math.sin(t * 592 + phase * 0.51)
      + 0.22 * Math.sin(t * 704 - 0.8) + (state / 4294967296 - 0.5) * 0.58
  }
}

export function createReceiverSignal() {
  const input = new Float32Array(BLOCK)
  const waveform = new Float32Array(BLOCK)
  const cosine = new Float64Array(BLOCK)
  const sine = new Float64Array(BLOCK)
  let previousFrequency = -1
  return {
    waveform,
    analyze(frequency: number, gain: number, seed: number) {
      generateSignal(input, seed)
      if (previousFrequency !== frequency) {
        for (let i = 0; i < BLOCK; i++) {
          const angle = tau * i * frequency / SAMPLE_RATE
          cosine[i] = Math.cos(angle)
          sine[i] = Math.sin(angle)
        }
        previousFrequency = frequency
      }
      let a = 0, b = 0, c = 0, d = 0
      for (let i = 0; i < half; i++) {
        a += input[i] * cosine[i]
        b += input[i] * sine[i]
        c += input[i + half] * cosine[i + half]
        d += input[i + half] * sine[i + half]
      }
      const first = Math.hypot(a, b) * 2 / half
      const second = Math.hypot(c, d) * 2 / half
      const alignment = (a * c + b * d) / Math.max(1e-8, Math.hypot(a, b) * Math.hypot(c, d))
      const pilot = Math.max(0, 1 - Math.abs(second / Math.max(0.001, first) - pilotRatio) / 0.32)
      const strength = Math.min(1, first / 0.64)
      const quality = strength * (0.30 + 0.70 * Math.max(0, alignment) * pilot)
      let clipped = 0
      for (let i = 0; i < BLOCK; i++) {
        const filtered = i < half ? a * cosine[i] + b * sine[i] : c * cosine[i] + d * sine[i]
        const sample = gain * (filtered * 2 / half + input[i] * 0.10)
        if (Math.abs(sample) >= 1) clipped++
        waveform[i] = Math.max(-1, Math.min(1, sample))
      }
      const clipping = clipped / BLOCK
      const level = gain * first
      return {
        quality, strength, clipping, level,
        candidate: quality > MIN_QUALITY && level >= MIN_LEVEL && clipping < MAX_CLIPPING,
      }
    },
  }
}

export function describeSignalStatus(sample: SignalReading, recovered: boolean) {
  if (recovered) return 'Transmission recovered'
  if (sample.clipping >= MAX_CLIPPING) return 'Overload · lower gain'
  if (sample.candidate) return 'Holding signal'
  if (sample.quality > MIN_QUALITY && sample.level < MIN_LEVEL) return 'Weak signal · raise gain'
  return sample.strength > CARRIER_STRENGTH ? 'Carrier detected' : 'Searching'
}

export function advanceLock(held: number, candidate: boolean, elapsed: number) {
  return candidate && elapsed <= TICK * 4 ? Math.min(LOCK_MS, held + Math.max(0, elapsed)) : 0
}
