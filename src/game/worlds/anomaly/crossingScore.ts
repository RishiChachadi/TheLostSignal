// Four overlapping voicings tied to the walk, with a held common tone.
const ramp = (d: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (d - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export function mixAt(d: number) {
  const a = ramp(d, 206, 245),
    b = ramp(d, 274, 322),
    c = ramp(d, 351, 399),
    e = ramp(d, 425, 463)
  const tail = 1 - ramp(d, 458, 501)
  return { weather: 1 - a, notes: [a * (1 - b), b * (1 - c), c * (1 - e), e * tail], tail }
}
const chords = [
  [45, 52, 59, 64],
  [41, 48, 57, 64],
  [48, 55, 62, 64, 69],
  [43, 50, 59, 64, 66],
]
const line = [1, 3, 2, 0, 2, 3, 1, 2, 0, 3, 2, 1]
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12)
export function crossingScore(ctx: AudioContext, master: AudioNode) {
  const bus = ctx.createGain()
  const shade = ctx.createBiquadFilter()
  shade.type = 'lowpass'
  shade.frequency.value = 1320
  bus.connect(shade).connect(master)
  const voices = Array.from(new Set(chords.flat()), (note) => {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(bus)
    const o = ctx.createOscillator()
    o.type = note < 51 ? 'triangle' : 'sine'
    o.frequency.value = pitch(note)
    o.connect(gain)
    o.start()
    return { note, gain }
  })
  let next = 0,
    cursor = 0,
    lastMotion = 0,
    lastBeat = -1
  function pluck(note: number, t: number, volume: number) {
    for (const [ratio, strength, decay] of [
      [1, 1, 3.5],
      [2.003, 0.37, 1.52],
      [3.01, 0.18, 0.83],
    ]) {
      const s = ctx.createOscillator(),
        g = ctx.createGain()
      s.frequency.value = pitch(note) * ratio
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(volume * strength, t + 0.016)
      g.gain.exponentialRampToValueAtTime(0.00001, t + decay)
      s.connect(g).connect(bus)
      s.start(t)
      s.stop(t + decay + 0.01)
    }
  }
  return (d: number, walked: number) => {
    const t = ctx.currentTime
    if (walked > 0.001) lastMotion = t
    if (t - lastBeat < 0.08) return
    lastBeat = t
    const { notes, tail } = mixAt(d)
    const motion = 1 - ramp(t - lastMotion, 1, 7)
    const body = notes[0] * 0.027 + notes[1] * 0.032 + notes[2] * 0.049 + notes[3] * 0.036
    for (const { gain, note } of voices) {
      const weight = notes.reduce((sum, w, i) => sum + (chords[i].includes(note) ? w : 0), 0)
      gain.gain.setTargetAtTime(weight * body * (0.61 + 0.39 * motion), t, 0.68)
    }
    if (d < 212 || !tail || motion < 0.25 || t < next) return
    const chord = chords[notes.indexOf(Math.max(...notes))]
    const note = chord[line[cursor % line.length]] + (cursor % 4 === 1 ? 0 : 12)
    pluck(note, t, body * 1.55 * motion)
    next = t + [1.21, 0.79, 1.58, 2.42][cursor++ % 4] * (1 - 0.31 * notes[2])
  }
}
