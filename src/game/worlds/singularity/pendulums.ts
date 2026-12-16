// Two 1 kg point masses. Both angles measured from downward vertical in radians.
// State = [θ1, θ2, ω1, ω2]. Solve the coupled mass matrix for angular acceleration.
const g = 9.81
export const rod = 1.05
export const trailSize = 480
const degree = Math.PI / 180

function derivative([a, b, u, v]: Float64Array, out: Float64Array) {
  const c = Math.cos(a - b), s = Math.sin(a - b)
  const x = -2 * g / rod * Math.sin(a) - s * v * v
  const y = -g / rod * Math.sin(b) + s * u * u
  out[0] = u
  out[1] = v
  out[2] = (x - c * y) / (2 - c * c)
  out[3] = (2 * y - c * x) / (2 - c * c)
}

export function energy([a, b, u, v]: Float64Array) {
  return rod ** 2 * (u * u + .5 * v * v + u * v * Math.cos(a - b))
    + g * rod * (3 - 2 * Math.cos(a) - Math.cos(b))
}

export const tipX = (q: Float64Array) => rod * (Math.sin(q[0]) + Math.sin(q[1]))
export const tipY = (q: Float64Array) => -rod * (Math.cos(q[0]) + Math.cos(q[1]))

export class Pendulums {
  onSample?: () => void
  upper = 132
  lower = -30
  offset = .15
  paused = false
  speed = 1
  trails = true
  a = new Float64Array(4)
  b = new Float64Array(4)
  previous = new Float64Array(8)
  history = new Float32Array(4 * trailSize)
  head = 0
  length = 0
  private steps = 0
  private remainder = 0
  private readonly scratch = Array.from({ length: 5 }, () => new Float64Array(4))

  constructor(private readonly hz = 480) {
    if (!Number.isInteger(hz / 60) || hz < 60) throw new RangeError('Use positive multiples of 60 Hz')
    this.reset()
  }

  get t() { return this.steps / this.hz }
  get distance() { return Math.hypot(tipX(this.a) - tipX(this.b), tipY(this.a) - tipY(this.b)) }
  angle(i: number) {
    const current = i < 4 ? this.a[i] : this.b[i - 4]
    return this.paused ? current : this.previous[i] + (current - this.previous[i]) * this.remainder
  }

  reset() {
    this.steps = this.remainder = this.head = this.length = 0
    this.a.set([this.upper * degree, this.lower * degree, 0, 0])
    this.b.set(this.a)
    this.b[0] += this.offset * degree
    this.previous.set(this.a)
    this.previous.set(this.b, 4)
  }

  private rk4(q: Float64Array) {
    const [k1, k2, k3, k4, stage] = this.scratch
    const h = 1 / this.hz
    derivative(q, k1)
    for (let i = 0; i < 4; i++) stage[i] = q[i] + h * k1[i] / 2
    derivative(stage, k2)
    for (let i = 0; i < 4; i++) stage[i] = q[i] + h * k2[i] / 2
    derivative(stage, k3)
    for (let i = 0; i < 4; i++) stage[i] = q[i] + h * k3[i]
    derivative(stage, k4)
    for (let i = 0; i < 4; i++) q[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
  }

  advance(dt: number) {
    if (this.paused) return
    // Stalls slow simulated time. Never jump over unintegrated history.
    this.remainder += Math.min(dt, .1) * this.speed * this.hz
    while (this.remainder >= 1 - 1e-9) {
      this.previous.set(this.a)
      this.previous.set(this.b, 4)
      this.rk4(this.a)
      this.rk4(this.b)
      this.remainder--
      if (++this.steps % (this.hz / 60) === 0) {
        const i = 4 * this.head
        this.history[i] = tipX(this.a)
        this.history[i + 1] = tipY(this.a)
        this.history[i + 2] = tipX(this.b)
        this.history[i + 3] = tipY(this.b)
        this.head = (this.head + 1) % trailSize
        this.length = Math.min(trailSize, this.length + 1)
      }
    }
  }
}
