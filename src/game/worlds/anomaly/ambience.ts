import { mixAt, crossingScore } from './crossingScore'
import { railway } from './stationLayout'
// A single gesture-owned graph. All transient sounds end on the audio clock.
export function ambience(ctx = new AudioContext()) {
  const master = ctx.createGain()
  master.gain.setValueAtTime(0, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.39, ctx.currentTime + 0.28)
  master.connect(ctx.destination)
  const weather = ctx.createGain()
  weather.connect(master)
  let score: ReturnType<typeof crossingScore> | undefined
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function play(freq: number, q: number, level: number, duration = 0, tone = false, output: AudioNode = weather) {
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource()
    if ('frequency' in source) source.frequency.value = freq
    else {
      source.buffer = noise
      source.loop = true
    }
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const gain = ctx.createGain(),
      now = ctx.currentTime
    gain.gain.value = level
    source.connect(filter).connect(gain).connect(output)
    if (duration) {
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(level, now + duration * 0.1)
      gain.gain.exponentialRampToValueAtTime(0.00001, now + duration)
    }
    source.start(now, 'buffer' in source ? Math.random() * 3 : 0)
    if (duration) source.stop(now + duration)
    return gain
  }
  play(1650, 0.71, 0.122)
  play(412, 0.87, 0.138)
  play(100, 1, 0.028, 0, true)
  const awning = play(4700, 4, 0.05)
  const kitchen = play(283, 2, 0.001)
  const kettle = play(2833, 4, 0.001)
  const traction = play(67, 2, 0.0001, 0, true)
  const metal = play(3021, 7, 0.0001)
  const hum = play(156, 2, 0.0001, 0, true)
  const lineHum = play(55, 2, 0.0001, 0, true)
  const shopTone = play(164.81, 1, 0.0001, 0, true)
  const shopOvertone = play(246.94, 1, 0.0001, 0, true)
  let nextBell = 0,
    note = 0,
    nextTrain = 0
  let nextClink = 0
  let nextCity = ctx.currentTime + 5,
    nextDrop = 0,
    steps = 0
  return {
    tick(distance: number, shelter: boolean, x: number, z: number) {
      const t = ctx.currentTime
      if (z < -203) score ??= crossingScore(ctx, master)
      score?.(-z, distance)
      const tunnel = Math.min(1, Math.max(0, (z - 5.6) / 9))
      const level = mixAt(-z).weather * (1 - .83 * tunnel)
      weather.gain.setTargetAtTime(level, t, 0.32)
      const station = Math.min(1, Math.max(0, (-z - 98) / 13))
      const roof = z > -151 && z < -101 && x > -0.32
      const turn = Math.max(0, Math.sin(railway.angle(z)))
      const listener = Math.max(0, 1 - Math.hypot(x + 3.6, z + 53.1) / 7.4)
      const relay = Math.max(0, 1 - Math.hypot(x + 2.6, z + 8.9) / 9)
      lineHum.gain.setTargetAtTime(.027 * relay + .018 * tunnel + .019 * station * turn, t, .42)
      shopTone.gain.setTargetAtTime(.023 * listener ** 2 * (.87 + .13 * Math.sin(t * .43)), t, .68)
      shopOvertone.gain.setTargetAtTime(.011 * listener ** 2, t, .8)
      traction.gain.setTargetAtTime(station * (0.021 + 0.054 * turn), t, 0.48)
      hum.gain.setTargetAtTime(station * 0.018 * (1 - turn), t, 0.41)
      metal.gain.setTargetAtTime(roof ? 0.113 : 0.001, t, 0.22)
      if (station && level && t > nextTrain) {
        play(386, 18, 0.24 * station, 5.6)
        play(128, 7, 0.36 * station, 7.1)
        nextTrain = t + 24
      }
      if (station > 0.7 && z > -152 && t > nextBell) {
        const f = [554.37, 415.31, 622.25, 493.88][note]
        play(f, 1, 0.065, 1.72, true)
        play(f * 2.011, 1, 0.012, 0.72, true)
        note = (note + 1) % 4
        nextBell = t + (note === 0 ? 32 : note === 2 ? 0.74 : 0.43)
      }
      const meal = Math.max(0, 1 - Math.hypot(x + 3.54, z + 58.3) / 6)
      kitchen.gain.setTargetAtTime(0.235 * meal, t, 0.29)
      kettle.gain.setTargetAtTime(0.043 * meal, t, 0.22)
      if (meal > 0.12 && t > nextClink) {
        play(1400 + Math.random() * 290, 23, 0.31 * meal, 0.137)
        play(831, 11, 0.18 * meal, 0.263)
        nextClink = t + 1.78 + Math.random() * 3.81
      }
      steps += distance
      if (steps > 0.79) {
        steps = 0
        play(
          station ? (Math.abs(x + 1.201) < 0.23 ? 644 : 246) : 183,
          0.91,
          0.36 + 0.4 * level,
          0.23,
          false,
          master,
        )
        play(2470, 1.2, 0.14 + 0.17 * level, 0.17, false, master)
      }
      awning.gain.setTargetAtTime((station ? roof : shelter) ? 0.13 : 0.035, t, 0.23)
      if (level && t > nextDrop) {
        play(2050 + Math.random() * 1750, 31, shelter ? 0.35 : 0.12, 0.084)
        nextDrop = t + 0.07 + Math.random() * 0.45
      }
      if (!station && t > nextCity) {
        play(311, 5, 0.28, 4.8)
        play(254, 19, 0.23, 3.7)
        nextCity = t + 13 + Math.random() * 21
      }
    },
    listen(active: boolean, volume = 1) {
      master.gain.setTargetAtTime(active ? .39 * volume : 0, ctx.currentTime, .13)
    },
    close() {
      void ctx.close()
    },
  }
}
