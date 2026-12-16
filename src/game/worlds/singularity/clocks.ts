export function gamma(beta: number) {
  if (!(beta >= 0 && beta <= .999)) throw new RangeError('Speed must be between 0 and 0.999 c')
  return 1 / Math.sqrt(1 - beta ** 2)
}

export function stationaryRate(radius: number) {
  if (!Number.isFinite(radius) || radius < 1.01) throw new RangeError('Radius must be at least 1.01 Schwarzschild radii')
  return Math.sqrt(1 - 1 / radius)
}

export class Clocks {
  onSample?: () => void
  mode: 'velocity' | 'gravity' = 'velocity'
  value = .8
  t = 0
  speed = 1
  paused = false

  get rate() { return this.mode === 'velocity' ? 1 / gamma(this.value) : stationaryRate(this.value) }
  get tau() { return this.t * this.rate }

  configure(mode: Clocks['mode'], value: number) {
    if (mode === 'velocity') gamma(value)
    else stationaryRate(value)
    this.mode = mode
    this.value = value
    this.reset()
  }

  reset() { this.t = 0 }
  advance(dt: number) {
    if (!this.paused) this.t += Math.min(dt, .1) * this.speed
  }
}
