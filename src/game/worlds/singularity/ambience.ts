import { inside, openRooms, type Instruments } from './labs'
import type { WorldAmbience } from '../types'
import { hallX, hallZ } from './horizon'

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// Crossfade by position. Neither the oscillators nor the musical clock restart on a return visit.
export function scoreWeights(x: number, z: number) {
  const away = Math.max(smooth((x - 11) / 13), smooth((-z - 22) / 12))
  const last = smooth((hallX + 5 - x) / 12) * smooth((12 - Math.abs(z - hallZ)) / 6)
  return { station: 1 - away, walk: away * (1 - last), last }
}

export function observatoryAmbience(
  context: AudioContext,
  volume: () => number,
  instruments: Instruments,
): WorldAmbience {
  const master = context.createGain()
  const hall = context.createGain()
  const mechanical = context.createGain()
  master.gain.value = 0
  hall.gain.value = 0
  mechanical.gain.value = 0
  hall.connect(master)
  mechanical.connect(master)
  master.connect(context.destination)

  function tone(frequency: number, level: number, bus: GainNode, waveform: OscillatorType = 'sine') {
    const oscillator = context.createOscillator()
    const voice = context.createGain()
    oscillator.type = waveform
    oscillator.frequency.value = frequency
    voice.gain.value = level
    oscillator.connect(voice).connect(bus)
    oscillator.start()
  }

  const foundation = context.createGain()
  foundation.gain.value = 0
  foundation.connect(master)
  tone(48.9, 0.086, foundation)
  tone(73.42, 0.029, foundation)
  const score = [73.42, 110.01, 164.82, 220.22, 277.18, 329.63, 146.84, 147.09, 369.99].map((hz, i) => {
    const channel = context.createGain()
    const pan = context.createStereoPanner()
    pan.pan.value = (i % 2 ? 1 : -1) * (i < 6 ? 0.56 : 0.12)
    channel.gain.value = 0
    channel.connect(pan).connect(master)
    tone(hz, 1, channel)
    return channel.gain
  })
  let elapsed = 0,
    previous = 0
  tone(146.84, 0.05, hall)
  tone(220.25, 0.018, hall)
  tone(293.67, 0.011, hall)
  tone(392.0, 0.007, hall)
  tone(83.2, 0.024, mechanical, 'triangle')
  tone(166.69, 0.012, mechanical)

  // A fixed bank of six voices shares the existing gesture-owned graph.
  const voices = [976, 1260, 111, 222.4, 195.998, 293.665].map((hz, i) => {
    const gain = context.createGain()
    gain.gain.value = 0
    const pan = context.createStereoPanner()
    pan.pan.value = i % 2 ? 0.47 : -0.47
    gain.connect(pan).connect(master)
    tone(hz, 1, gain)
    return gain.gain
  })
  const ticks = [0, 0]
  function laboratories(x: number, z: number, time: number) {
    const { relativity, quantum, chaos } = instruments
    const room = openRooms.find((r) => inside(r, x, z))
    const level = Math.min(1, Math.max(0, (-x - 11) / 6))
    for (let i = 0; i < 2; i++) {
      const t = Math.floor(i ? relativity.tau : relativity.t)
      if (room?.id === 'relativity' && t > ticks[i] && !relativity.paused) {
        voices[i].setValueAtTime(0.042 * level, time)
        voices[i].setTargetAtTime(0, time + 0.002, 0.014)
      }
      ticks[i] = t
      const hum =
        room?.id === 'quantum'
          ? level *
            (0.038 - i * 0.021) *
            (1 + 0.07 * Math.sin(time * 0.83) + (quantum.events && !quantum.paused ? 0.18 : 0))
          : 0
      voices[i + 2].setTargetAtTime(hum, time, 0.21)
      const velocity = Math.abs((i ? chaos.b : chaos.a)[3])
      const swell =
        room?.id === 'chaos' ? level * (0.009 + (chaos.paused ? 0 : Math.min(0.034, 0.004 * velocity))) : 0
      voices[i + 4].setTargetAtTime(swell, time, 0.18)
    }
  }

  let listening = false
  return {
    tick(_distance, _sheltered, x, z) {
      if (!listening || context.state !== 'running') return
      const time = context.currentTime
      laboratories(x, z, time)
      elapsed += Math.min(0.2, time - previous)
      previous = time
      const mix = scoreWeights(x, z)
      foundation.gain.setTargetAtTime(mix.station, time, 0.45)
      const breath = 0.08 + 0.92 * smooth(0.72 + 0.64 * Math.cos(elapsed * 0.174))
      score.forEach((gain, i) => {
        const phase = 0.5 + 0.5 * Math.cos(elapsed * (0.26 + 0.019 * i) - i * 1.43)
        const level =
          i < 6
            ? mix.walk * breath * (i === 0 ? 0.071 : (0.081 * phase ** 2) / (1 + 0.34 * i))
            : mix.last * (i === 8 ? 0.009 * phase ** 4 : 0.043 * (0.63 + 0.37 * phase))
        gain.setTargetAtTime(level, time, 0.29)
      })
      const reveal = Math.min(1, Math.max(0, (12.6 - z) / 8))
      const instruments = Math.max(
        0,
        1 - Math.min(Math.hypot(x + 4.35, z + 8.35), Math.hypot(x - 6.82, z + 10.35)) / 5,
      )
      hall.gain.setTargetAtTime(mix.station * reveal ** 2 * (0.66 + 0.08 * Math.sin(time * 0.19)), time, 0.85)
      mechanical.gain.setTargetAtTime(instruments ** 2 * (0.35 + 0.15 * Math.sin(time * 0.81)), time, 0.32)
    },
    listen(active, level = 1) {
      listening = active
      previous = context.currentTime
      master.gain.setTargetAtTime(active ? level * volume() * 0.48 : 0, context.currentTime, 0.09)
    },
  }
}
