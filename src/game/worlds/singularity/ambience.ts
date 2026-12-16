import { inside, openRooms, type Instruments } from './labs'
import type { WorldAmbience } from '../types'

export function observatoryAmbience(context: AudioContext, volume: () => number, instruments: Instruments): WorldAmbience {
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

  tone(48.9, .086, master)
  tone(73.42, .029, master)
  tone(146.84, .050, hall)
  tone(220.25, .018, hall)
  tone(293.67, .011, hall)
  tone(392.0, .007, hall)
  tone(83.2, .024, mechanical, 'triangle')
  tone(166.69, .012, mechanical)

  // A fixed bank of six voices shares the existing gesture-owned graph.
  const voices = [976, 1260, 111, 222.4, 195.998, 293.665].map((hz, i) => {
    const gain = context.createGain()
    gain.gain.value = 0
    const pan = context.createStereoPanner()
    pan.pan.value = i % 2 ? .47 : -.47
    gain.connect(pan).connect(master)
    tone(hz, 1, gain)
    return gain.gain
  })
  const ticks = [0, 0]
  function laboratories(x: number, z: number, time: number) {
    const { relativity, quantum, chaos } = instruments
    const room = openRooms.find(r => inside(r, x, z))
    const level = Math.min(1, Math.max(0, (-x - 11) / 6))
    for (let i = 0; i < 2; i++) {
      const t = Math.floor(i ? relativity.tau : relativity.t)
      if (room?.id === 'relativity' && t > ticks[i] && !relativity.paused) {
        voices[i].setValueAtTime(.042 * level, time)
        voices[i].setTargetAtTime(0, time + .002, .014)
      }
      ticks[i] = t
      const hum = room?.id === 'quantum' ? level * (.038 - i * .021) * (1 + .07 * Math.sin(time * .83) + (quantum.events && !quantum.paused ? .18 : 0)) : 0
      voices[i + 2].setTargetAtTime(hum, time, .21)
      const velocity = Math.abs((i ? chaos.b : chaos.a)[3])
      const swell = room?.id === 'chaos' ? level * (.009 + (chaos.paused ? 0 : Math.min(.034, .004 * velocity))) : 0
      voices[i + 4].setTargetAtTime(swell, time, .18)
    }
  }

  let listening = false
  return {
    tick(_distance, _sheltered, x, z) {
      if (!listening || context.state !== 'running') return
      const time = context.currentTime
      laboratories(x, z, time)
      const reveal = Math.min(1, Math.max(0, (12.6 - z) / 8))
      const instruments = Math.max(0, 1 - Math.min(Math.hypot(x + 4.35, z + 8.35),
        Math.hypot(x - 6.82, z + 10.35)) / 5)
      hall.gain.setTargetAtTime(reveal ** 2 * (.66 + .08 * Math.sin(time * .19)), time, .85)
      mechanical.gain.setTargetAtTime(instruments ** 2 * (.35 + .15 * Math.sin(time * .81)), time, .32)
    },
    listen(active) {
      listening = active
      master.gain.setTargetAtTime(active ? volume() * .48 : 0, context.currentTime, .09)
    },
  }
}
