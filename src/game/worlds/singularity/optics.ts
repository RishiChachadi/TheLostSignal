import { randomGenerator } from '../../rendering/staticGeometry'

// Uniform bins of sin θ on a finite detector. Width and pitch in µm.
export const span = .018
export const capacity = 32768
export const optics = { width: 24, gap: 120, nm: 460, two: true, path: 0 }
export type Optics = typeof optics

export function intensity(s: number, o: Optics) {
  const k = Math.PI * 1000 * s / o.nm
  const u = k * o.width
  const envelope = u === 0 ? 1 : (Math.sin(u) / u) ** 2
  const visibility = o.two ? Math.sqrt(1 - o.path ** 2) : 0
  return envelope * (1 + visibility * Math.cos(2 * k * o.gap)) / (1 + visibility)
}

const bins = 513
export const coordinate = (i: number) => span * (2 * i / (bins - 1) - 1)
export function probabilities(o: Optics) {
  if (!(o.nm >= 380 && o.nm <= 750 && o.gap >= 45 && o.gap <= 240 &&
    o.width >= 5 && o.width <= 60 && o.width < o.gap && o.path >= 0 && o.path <= 1))
    throw new RangeError('Invalid slit geometry, wavelength or distinguishability')
  const p = Float64Array.from({ length: bins }, (_, i) => intensity(coordinate(i), o))
  const sum = p.reduce((a, b) => a + b)
  return p.map(v => v / sum)
}

function distribution(o: Optics) {
  let sum = 0
  return probabilities(o).map(p => sum += p)
}

export class Detector {
  onSample?: () => void
  settings = { ...optics }
  private cdf = distribution(this.settings)
  private random = randomGenerator(4701)
  private fraction = 0
  points = new Float32Array(capacity)
  rows = new Float32Array(capacity)
  count = 0
  rate = 1800
  events = false
  paused = false
  version = 0

  configure(change: Partial<Optics>) {
    const next = { ...this.settings, ...change }
    this.cdf = distribution(next)
    this.settings = next
    this.reset()
  }

  reset() {
    this.version++
    this.random = randomGenerator(4701)
    this.count = this.fraction = 0
  }

  advance(dt: number) {
    if (this.paused || !this.events || this.count === capacity) return
    this.fraction += Math.min(dt, .1) * this.rate
    // A whole hit can land a few ulps below 1 after fractional render steps.
    // Keep the signed remainder so this tolerance cannot accumulate a rate bias.
    while (this.fraction >= 1 - 1e-9 && this.count < capacity) {
      const q = this.random()
      let lo = 0, hi = bins - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (this.cdf[mid] <= q) lo = mid + 1
        else hi = mid
      }
      this.points[this.count] = coordinate(lo)
      this.rows[this.count++] = this.random()
      this.fraction--
    }
  }
}
