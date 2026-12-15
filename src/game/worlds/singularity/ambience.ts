import type { WorldAmbience } from '../types'

export function observatoryAmbience(context: AudioContext, volume: () => number): WorldAmbience {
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

  let listening = false
  return {
    tick(_distance, _sheltered, x, z) {
      if (!listening || context.state !== 'running') return
      const time = context.currentTime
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
