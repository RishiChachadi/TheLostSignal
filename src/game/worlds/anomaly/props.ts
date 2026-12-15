import { type Kit, type P, silver, dark, iron, trim } from './kit'
import * as T from 'three'
import { bikes, gardens, machineZ, poles, lots } from './layout'

export function bicycle(k: Kit, s: number, z: number) {
  const at = (u: number, y: number, v = 0): P => [s * (3 + v), y + 0.08, z + u]
  const bar = (a: P, b: P, r = 0.018, c = 0x33545b) => k.rod(a, b, r, c, 8)
  for (const u of [-0.54, 0.54]) {
    k.ring(at(u, 0.344), 0.32, 0.024, dark)
    k.ring(at(u, 0.344), 0.296, 0.012, silver)
    bar(at(u, 0.344, -0.083), at(u, 0.344, 0.083), 0.029, silver)
    const n = k.low ? 14 : 28
    for (let i = 0; i < n; i++) {
      const angle = (i * Math.PI * 2) / n
      bar(
        at(u, 0.344, i % 2 ? 0.04 : -0.04),
        at(u + 0.292 * Math.cos(angle), 0.344 + 0.292 * Math.sin(angle)),
        0.0028,
        silver,
      )
    }
    k.shadow(s * 3, 0.081, z + u, 0.16, 0.56)
    for (let i = 0; i < 12; i++) {
      const f = (j: number) =>
        at(u + 0.357 * Math.cos(0.28 + j * 0.217), 0.344 + 0.357 * Math.sin(0.28 + j * 0.217))
      bar(f(i), f(i + 1), 0.017, trim)
    }
  }
  const crank = at(-0.085, 0.31),
    head = at(0.419, 0.81),
    seat = at(-0.22, 0.84)
  bar(crank, seat, 0.024)
  bar(crank, head, 0.026)
  bar(at(-0.17, 0.6), at(0.436, 0.73))
  bar(at(0.47, 0.604), at(0.38, 1.04), 0.021, silver)
  for (const v of [-0.06, 0.06]) {
    bar(at(-0.54, 0.344, v), seat, 0.012)
    bar(at(-0.54, 0.344, v), crank, 0.012)
    bar(at(0.54, 0.344, v), at(0.46, 0.67), 0.012, silver)
    bar(at(-0.54, 0.344, v), at(-0.72, 0.74, v), 0.01, silver)
    bar(at(-0.78, 0.74, v), at(-0.26, 0.74, v), 0.012, silver)
    bar(at(0.38, 1.04), at(0.37, 1.12, 3 * v), 0.014, silver)
    bar(at(0.37, 1.12, 3 * v), at(0.23, 1.11, 4 * v), 0.022, dark)
    bar(crank, at(-0.085, 0.31 + 2 * v, 2 * v), 0.012, silver)
    k.box(at(-0.085, 0.31 + 2 * v, 2 * v), [0.095, 0.026, 0.08], dark)
    bar(at(-0.5, 0.31, v), at(-0.62, 0, 2 * v), 0.012)
    bar(at(-0.085, 0.31 + v, -0.076), at(-0.54, 0.344 + v * 0.5, -0.076), 0.008, dark)
  }
  k.ring(at(-0.085, 0.31, -0.075), 0.083, 0.012, silver)
  bar(at(-0.085, 0.31, -0.086), at(-0.085, 0.31, 0.084), 0.024, iron)
  for (let j = 0; j < 6; j++)
    bar(
      at(-0.085, 0.31, -0.075),
      at(-0.085 + 0.082 * Math.sin(1.047 * j), 0.31 + 0.082 * Math.cos(1.047 * j), -0.075),
      0.006,
      silver,
    )
  for (let j = 0; j < 5; j++)
    bar(at(-0.74 + j * 0.095, 0.74, -0.06), at(-0.74 + j * 0.095, 0.74, 0.06), 0.007, silver)
  bar(at(-0.26, 0.74, -0.06), at(-0.26, 0.74, 0.06), 0.012, silver)
  bar(at(-0.26, 0.74), at(-0.198, 0.74), 0.012, silver)
  bar(at(0.413, 0.867), at(0.519, 0.867), 0.021, iron)
  for (const u of [-0.54, 0.54])
    for (const v of [-0.06, 0.06]) bar(at(u, 0.344, v), at(u + (u > 0 ? 0.342 : -0.342), 0.44), 0.006, silver)
  k.rod(at(-0.2, 0.851), at(-0.2, 0.906), 0.104, 0x492a1d, 14, 0.84)
  k.rod(at(-0.2, 0.88), at(-0.04, 0.878), 0.049, 0x492a1d, 10, 0.49)
  k.cable(at(0.24, 1.11, -0.21), at(0.46, 0.68), 0.25, 0.006)
  // Front basket with fork stays
  for (const sign of [-1, 1]) {
    bar(at(0.54, 0.344, 0.07 * sign), at(0.67, 0.768, 0.116 * sign), 0.009, iron)
    for (let j = -4; j <= 4; j++) {
      bar(at(0.64 + j * 0.031, 0.76, 0.14 * sign), at(0.64 + j * 0.038, 1, 0.176 * sign), 0.004, iron)
      bar(at(0.64 + 0.124 * sign, 0.76, j * 0.035), at(0.64 + 0.152 * sign, 1, j * 0.044), 0.004, iron)
    }
    for (let i = 0; i <= 5; i++) {
      const x = 0.14 + i * 0.0072,
        y = 0.76 + i * 0.048,
        d = 0.124 + i * 0.0056
      bar(at(0.64 - d, y, x * sign), at(0.64 + d, y, x * sign), 0.005, iron)
      bar(at(0.64 + sign * d, y, -x), at(0.64 + sign * d, y, x), 0.005, iron)
    }
  }
}

export function plants(k: Kit, x: number, z: number, y: number, h: number, seed: number) {
  const r = 0.139 + 0.039 * Math.sin(seed)
  const pot = [0xc27f5c, 0x607e87, 0xd0c4ad, 0x846353][seed % 4]
  const base = y + r * 1.65
  k.shadow(x, y + 0.001, z, r * 2.6, r * 2.6)
  k.rod([x, y, z], [x, base, z], r * 0.74, pot, 14, 1.33)
  k.rod([x, base - 0.032, z], [x, base, z], r * 1.09, pot, 14)
  k.rod([x, base, z], [x, base + 0.004, z], r * 0.89, dark, 12)
  const top = base + h
  k.rod([x, base, z], [x, top, z], 0.019, 0x654b30, 6, 0.36)
  const count = k.low ? 6 : seed > 18 ? 12 : 21
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + seed,
      l = (0.16 + 0.133 * Math.sin(i * 7) ** 2) * (1 - (i / count) * 0.59)
    const p: P = [x + Math.sin(a) * l, top - h * 0.74 * (1 - i / count), z + Math.cos(a) * l]
    k.rod([x, Math.max(base, p[1] - h * .34), z], p, 0.009, 0x586335, 4, 0.48)
    for (let j = 0; j < (k.low ? 4 : 9); j++) {
      const t = a + j * 2.41,
        v = 0.07 * Math.sin(j * 4 + seed) + 0.035
      const leaf = k.shape('leaf', () => {
        const g = new T.BufferGeometry()
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute([-1, 0, 0, -0.21, 0.08, 0.89, 1, -1, 0, -0.21, 0.08, -0.89, 0, 1, 0], 3),
        )
        g.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 4, 1, 0, 4, 2, 1, 4, 3, 2, 4, 0, 3])
        g.setAttribute(
          'normal',
          new T.Float32BufferAttribute([0, 1, 0, 0, 0.76, 0.64, 1, 1, 0, 0, 0.76, -0.64, 0, 1, 0], 3),
        )
        return g
      })
      k.batches.metal.add(
        leaf,
        [p[0] + Math.cos(t) * 0.068, p[1] + v / 2, p[2] + Math.sin(t) * 0.068],
        [(.071 + .035 * Math.sin(i + j * 2.3) ** 2) * (seed % 3 === 0 ? 1.25 : 1), .016, seed % 3 === 1 ? .025 : .046],
        [0x425e34, 0x608049, 0x214f35, 0x79893e][(i + j) % 4],
        'metal',
        new T.Quaternion().setFromEuler(new T.Euler(0, -t, v * 6, 'YXZ')),
      )
    }
  }
}

export function drinks(k: Kit, z: number) {
  k.shadow(3.09, 0.081, z, 1.29, 1.64)
  for (const j of [-0.44, 0.44]) k.box([3.12, 0.161, z + j], [0.89, 0.165, 0.109], iron)
  k.box([3.13, 1.034, z], [0.861, 1.716, 1.178], 0xd9d9d0)
  for (const sign of [-1, 1]) {
    const face = z + sign * 0.592
    k.box([3.12, 1.02, face], [0.73, 1.52, 0.018], 0xadaea8)
    for (let j = 0; j < 10; j++) k.box([3.1, 0.365 + j * 0.023, face + sign * 0.015], [0.55, 0.011, 0.01], iron)
    k.box([3.11, 1.27, face + sign * 0.015], [0.61, 0.38, 0.01], 0x586e75)
    for (let j = 0; j < 3; j++)
      k.box([3.1, 1.18 + j * 0.078, face + sign * 0.022], [0.36 - j * 0.06, 0.034, 0.01], 0xdedbc4)
  }
  k.box([2.692, 1.425, z], [0.06, 0.818, 1.088], trim)
  k.box([2.681, 1.425, z], [.022, .784, 1.049], 0xabc5d0, 'glow', undefined, 1.22)
  for (const side of [-1, 1])
    k.box([2.596, 1.426, z + side * .531], [.167, .813, .035], iron)
  k.box([2.587, 1.814, z], [.19, .038, 1.029], 0xd4e4de, 'glow')
  for (let i = 0; i < 3; i++) {
    const y = 1.068 + i * 0.25
    k.box([2.614, y, z], [0.116, 0.06, 1.04], 0x426182, 'glow')
    for (let j = 0; j < 11; j++) {
      const u = z + (j - 5) * 0.092,
        c = [0xeba339, 0x86cedc, 0xb84033, 0x227c68, 0x376bc0, 0xe7d8af][(j + i * 3) % 6]
      const bottle = (j + i) % 3 !== 0
      const can = (v: number, h: number, r: number, color: number) =>
        k.rod([2.615, y + v, u], [2.615, y + v + h, u], r, color, 10, 1, 'glow')
      can(0.03, bottle ? 0.141 : 0.114, 0.034, c)
      can(0.057, 0.025, 0.035, c === 0xe7d8af ? 0x374a56 : 0xe0ddcb)
      can(0.103, 0.008, 0.035, 0xf5eecb)
      if (bottle) can(0.17, 0.03, 0.02, 0xf6f4e6)
      k.box([2.554, y, u], [0.012, 0.018, 0.046], 0xbaefff, 'glow')
    }
  }
  k.box([2.677, 0.458, z], [0.09, 0.25, 0.89], iron)
  k.box([2.621, 0.477, z], [0.029, 0.132, 0.799], dark)
  k.box([2.665, 0.835, z - 0.33], [0.102, 0.286, 0.337], iron)
  k.box([2.61, 0.88, z - 0.32], [0.031, 0.041, 0.158], 0x9ad074, 'glow')
  k.box([2.612, 0.776, z - 0.32], [0.022, 0.045, 0.164], dark)
  for (let i = 0; i < 7; i++) k.box([2.69, 0.214 + i * 0.013, z], [0.04, 0.005, 0.69], iron)
  k.halos.push({ pos: [2.49, 1.41, z], color: 0x89d4ff, size: 2 })
}

export function props(k: Kit) {
  bikes.forEach(([s, z]) => bicycle(k, s, z))
  drinks(k, machineZ)
  gardens.forEach(([s, z], i) => {
    for (let j = -1; j <= 1; j++)
      plants(
        k,
        s * (3.05 + 0.073 * j),
        z + 0.398 * j,
        0.08,
        j === 0 ? 1.02 : 0.26 + (i % 2) * 0.18,
        4 * i + j + 1,
      )
  })
  for (const sign of [-1, 1]) {
    const z = -5.67 + 0.069 * sign
    k.rod([3.11, 0.25, z], [3.11, 0.85, z + 0.056 * sign], 0.01, trim)
    k.rod([3.11, 0.246, z], [3.11, 0.826, z + 0.056 * sign], 0.021, sign === 1 ? 0x343f5a : 0xddbe93, 9, 3.2)
    k.rod([3.11, 0.808, z + 0.056 * sign], [3.11, 1.046, z + 0.09 * sign], 0.013, trim)
    k.ring([3.11, 1.046, z + 0.09 * sign + 0.04], 0.041, 0.011, trim)
    for (const t of [-1, 1])
      k.rod(
        [3.11 + t * 0.135, 0.24, -5.67 + 0.18 * sign],
        [3.11 + t * 0.135, 0.68, -5.67 + 0.18 * sign],
        0.011,
        iron,
      )
  }
  for (const y of [0.26, 0.68]) k.box([3.11, y, -5.67], [0.29, 0.026, 0.38], trim)
  for (let i = 0; i < 12; i++) {
    const z = -9.27 - i * 0.55
    for (let j = 0; j < 5; j++)
      k.box([-3.04, 0.19 + j * 0.22, z], [0.24, 0.212, 0.543], j % 2 ? 0x877f71 : 0x9d9587, 'stone')
    k.box([-3.04, 1.22, z], [0.31, 0.093, 0.551], trim)
    if (i % 2 === 0) plants(k, -3.46, z, 0.08, 1.97 + i * 0.038, 72 + i)
  }
}

export function utilities(k: Kit) {
  for (const [i, [s, z]] of poles.entries()) {
    const x = s * 2.56
    for (const y of [1.54, 4.42, 9.01]) k.box([x, y, z + 0.09], [0.188, 0.049, 0.182], iron)
    if (i === 0) k.box([-2.448, 1.98, z], [0.099, 0.17, 0.228], iron)
    for (let j = 0; j < 4; j++) {
      const u = x + (j - 1.5) * 0.049
      k.rod([u, 1.53, z + 0.155], [u, 8.96, z + 0.155], 0.014, iron)
      k.cable([u, 5.82, z + 0.155], [x - s * 0.37, 6.7, z], 0.54, 0.014)
      k.rod([x, 3.35 + j * 0.53, z], [x + 0.32, 3.35 + j * 0.53, z], 0.018, trim)
    }
    k.rod([x, 0.08, z], [x, 9.36, z], 0.161, 0x89877f, 14, 0.65)
    k.shadow(x, 0.081, z, 0.6, 0.6)
    for (const y of [0.32, 1.42, 3.65, 4.26, 5.77, 6.17, 7.56, 8.45])
      k.rod([x, y, z], [x, y + 0.082, z], 0.168 - y * 0.005, iron, 12)
    for (let j = 0; j < 6; j++)
      k.box([x - s * 0.154, 0.88, z + (j - 2.5) * 0.042], [0.026, 0.93, 0.04], j % 2 ? dark : 0xb79140)
    k.rod([x, 4.27, z], [x - s * 0.62, 4.7, z], 0.045, trim)
    k.box([x - s * 0.67, 4.71, z], [0.78, 0.093, 0.228], silver, 'metal', [0, 0, -s * 0.25])
    k.box([x - s * 0.66, 4.649, z], [0.65, 0.054, 0.182], 0xe6f9ff, 'glow', [0, 0, -s * 0.25], 6)
    k.halos.push({ pos: [x - s * 0.68, 4.625, z], size: 3.1, color: 0xbfeaff })
    k.box([x, 5.88, z], [1.38, 0.086, 0.4], iron)
    k.rod([x - s * 0.41, 5.91, z], [x - s * 0.41, 6.78, z], 0.228, 0x72787b, 16)
    for (let j = 0; j < 11; j++)
      k.rod([x - s * 0.41, 5.94 + j * 0.079, z], [x - s * 0.41, 5.964 + j * 0.079, z], 0.246, trim, 16)
    for (const y of [7.42, 8.56]) {
      k.box([x, y, z], [1.79, 0.077, 0.098], iron)
      for (const j of [-0.78, -0.43, 0.39, 0.78]) {
        const p: P = [x + j, y + 0.24, z]
        k.rod([x + j, y, z], p, 0.04, silver)
        for (const h of [0.09, 0.17]) k.rod([x + j, y + h, z], [x + j, y + h + 0.04, z], 0.069, silver)
        if (i >= 2) k.cable(p, [x + j, y + 0.24, poles[i - 2][1]], 0.68 + j * 0.18, 0.016)
        if (i === 0) k.cable(p, [x + j, y + 0.24, 5.63], 0.57, 0.016)
        if (y === 7.42 && j === 0.39) k.cable(p, [x - s * 0.41, 6.75, z], 0.41, 0.024)
      }
    }
    for (const side of [-1, 1]) {
      const lot = lots.find(([l, a, b]) => side === l && z <= a && z >= b)
      if (z < -49) {
        k.box([side * 3.6, 5.48, z], [0.24, 0.24, 0.159], trim)
        for (const dh of [0, 0.13]) k.cable([x, 6.15 + dh, z], [side * 3.6, 5.41 + dh, z], 0.39, 0.013)
      }
      if (lot) {
        const tap = Math.min(lot[1] - 0.32, z + 0.5)
        k.box([side * lot[5], 5.48, tap], [0.24, 0.25, 0.146], trim)
        for (const dh of [0, 0.134]) k.cable([x, 6.17 + dh, z], [side * lot[5], 5.42 + dh, tap], 0.45, 0.014)
      }
    }
    if (i === 0) {
      k.rod([-2.56, 0.08, 5.63], [-2.56, 9.1, 5.63], 0.15, trim, 12)
      for (const y of [7.66, 8.8]) k.box([-2.56, y, 5.63], [1.8, 0.094, 0.084], iron)
    }
    if (i) k.cable([x, 6.18, z], [poles[i - 1][0] * 2.56, 6.18, poles[i - 1][1]], 0.77, 0.026)
  }
}
