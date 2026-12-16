import { describe, expect, it } from 'vitest'
import { Clocks, gamma, stationaryRate } from '../src/game/worlds/singularity/clocks'
import { Detector, intensity, optics, probabilities, capacity, span } from '../src/game/worlds/singularity/optics'
import { Pendulums, energy, trailSize } from '../src/game/worlds/singularity/pendulums'

describe('two independent time standards', () => {
  it('checks domain, reference limits and preset rates', () => {
    for (const invalid of [NaN, Infinity, -1, 1, 1.001]) {
      expect(() => gamma(invalid)).toThrow()
      expect(() => stationaryRate(invalid)).toThrow()
    }
    expect(gamma(0)).toBe(1)
    expect(gamma(.6)).toBeCloseTo(1.25, 10)
    expect(gamma(.8)).toBeCloseTo(5 / 3, 10)
    expect(gamma(.99)).toBeCloseTo(7.088812, 5)
    expect(stationaryRate(1e10)).toBeCloseTo(1, 9)
    expect(stationaryRate(4 / 3)).toBeCloseTo(.5, 10)
  })
  it('accumulates proper seconds at the selected speed and resets on model change', () => {
    const c = new Clocks()
    c.configure('velocity', .8)
    c.speed = 2
    for (let i = 0; i < 100; i++) c.advance(.05)
    expect(c.t).toBeCloseTo(10)
    expect(c.tau).toBeCloseTo(6)
    c.configure('gravity', 2)
    c.advance(.1)
    expect(c.tau).toBeCloseTo(.2 / Math.sqrt(2), 10)
    c.paused = true
    c.advance(.1)
    expect(c.t).toBe(.2)
  })
})

describe('Fraunhofer detector', () => {
  it('has a central peak, even illumination and the expected envelope and fringe nulls', () => {
    const single = { ...optics, two: false }
    for (const o of [optics, single, { ...optics, path: .65 }]) {
      expect(intensity(0, o)).toBeCloseTo(1)
      expect(intensity(.003, o)).toBeCloseTo(intensity(-.003, o), 12)
      expect(intensity(o.nm / (1000 * o.width), o)).toBeCloseTo(0, 12)
    }
    for (const o of [optics, { ...optics, nm: 640 }, { ...optics, gap: 155 }]) {
      const x = o.nm / (2000 * o.gap)
      expect(intensity(x, o)).toBeCloseTo(0, 12)
      expect(intensity(x, { ...o, path: 1 })).toBeCloseTo(intensity(x, singleWith(o)), 12)
      expect(intensity(x, singleWith(o))).toBeGreaterThan(.5)
    }
    function singleWith(o: typeof optics) { return { ...o, two: false } }
    expect(() => probabilities({ ...optics, width: optics.gap })).toThrow()
  })
  it('counts a whole-second exposure identically at each frame rate and freezes between runs', () => {
    for (const rate of [100, 1800, 3800, 5000]) {
      for (const hz of [10, 30, 60, 120, 144]) {
        const d = new Detector()
        d.events = true
        d.rate = rate
        for (let i = 0; i < hz; i++) d.advance(1 / hz)
        expect(d.count, rate + ' hits/s at ' + hz + ' Hz').toBe(rate)
        d.paused = true
        d.advance(10)
        expect(d.count).toBe(rate)
        const first = d.points[0]
        d.reset()
        d.paused = false
        d.advance(10)
        expect(d.count).toBe(rate / 10)
        expect(d.points[0]).toBe(first)
      }
    }
  })

  it('samples a unit distribution reproducibly in bounded memory', () => {
    const p = probabilities(optics)
    expect(p.every(x => x >= 0)).toBe(true)
    expect(p.reduce((a, b) => a + b)).toBeCloseTo(1, 12)
    const a = new Detector(), b = new Detector()
    for (const d of [a, b]) {
      d.events = true
      d.rate = 5000
      for (let i = 0; i < 150; i++) d.advance(.1)
      expect(d.count).toBe(capacity)
      expect(d.points.every(x => Math.abs(x) <= span)).toBe(true)
      const central = d.points.filter(x => Math.abs(x) < .0015).length
      expect(central / capacity).toBeCloseTo(p.reduce((s, v, i) =>
        s + (Math.abs(span * (2 * i / (p.length - 1) - 1)) < .0015 ? v : 0), 0), 2)
    }
    expect(a.points.every((x, i) => x === b.points[i])).toBe(true)
    a.reset()
    expect(a.count).toBe(0)
  })
})

describe('massless rods, absolute angles', () => {
  it('is frame independent, deterministic, pausable and bounded', () => {
    const run = (hz: number) => {
      const p = new Pendulums()
      p.offset = 0
      p.reset()
      for (let i = 0; i < 10 * hz; i++) p.advance(1 / hz)
      expect(p.a).toEqual(p.b)
      expect(p.length).toBe(trailSize)
      return p
    }
    const p = run(144)
    expect(run(10).a).toEqual(p.a)
    expect(run(60).a).toEqual(p.a)
    p.paused = true
    p.advance(30)
    expect(p.t).toBe(10)
    p.reset()
    expect(p.t).toBe(0)
    expect(p.length).toBe(0)
  })
  it('limits stall recovery to 100 ms before scaling and preserves the resting equilibrium', () => {
    const p = new Pendulums()
    p.upper = p.lower = p.offset = 0
    p.speed = 4
    p.reset()
    p.advance(60)
    expect(p.t).toBeCloseTo(.4, 12)
    expect(p.distance).toBe(0)
    expect(energy(p.a)).toBe(0)
    expect(energy(p.b)).toBe(0)
    expect(p.length).toBe(24)
  })

  it('separates a perturbed pair and bounds peak energy drift over 120 s', () => {
    const p = new Pendulums()
    const start = [energy(p.a), energy(p.b)]
    let drift = 0, distance = 0
    for (let i = 0; i < 7200; i++) {
      p.advance(1 / 60)
      if (i < 1200) distance = Math.max(distance, p.distance)
      drift = Math.max(drift, Math.abs(energy(p.a) - start[0]), Math.abs(energy(p.b) - start[1]))
    }
    console.log({ drift, distance })
    expect(distance).toBeGreaterThan(1)
    expect(drift).toBeLessThan(.001)
  })
  it('converges under timestep halving before chaotic decorrelation', () => {
    const run = (hz: number) => {
      const p = new Pendulums(hz)
      for (let i = 0; i < 60; i++) p.advance(1 / 60)
      return p.a
    }
    const fine = run(1920)
    const error = (hz: number) => Math.hypot(...run(hz).map((x, i) => x - fine[i]))
    console.log([120, 240, 480].map(error))
    expect(error(240)).toBeLessThan(error(120) / 10)
    expect(error(480)).toBeLessThan(error(240) / 10)
  })
})
