// A single gesture-owned graph. All transient sounds end on the audio clock.
export function ambience() {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.setValueAtTime(0, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.39, ctx.currentTime + 0.28)
  master.connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function play(freq: number, q: number, level: number, duration = 0, tone = false) {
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
    source.connect(filter).connect(gain).connect(master)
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
  let nextCity = ctx.currentTime + 5,
    nextDrop = 0,
    steps = 0
  return {
    tick(distance: number, shelter: boolean) {
      const t = ctx.currentTime
      steps += distance
      if (steps > 0.79) {
        steps = 0
        play(183, 0.91, 0.76, 0.23)
        play(2470, 1.2, 0.31, 0.17)
      }
      awning.gain.setTargetAtTime(shelter ? 0.13 : 0.035, t, 0.23)
      if (t > nextDrop) {
        play(2050 + Math.random() * 1750, 31, shelter ? 0.35 : 0.12, 0.084)
        nextDrop = t + 0.07 + Math.random() * 0.45
      }
      if (t > nextCity) {
        play(311, 5, 0.28, 4.8)
        play(254, 19, 0.23, 3.7)
        nextCity = t + 13 + Math.random() * 21
      }
    },
    close() {
      void ctx.close()
    },
  }
}
