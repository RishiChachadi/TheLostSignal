import { facade } from './storefronts'
import { echoes } from './glimpses'
import { Float32BufferAttribute, Vector3, type BufferGeometry } from 'three'
import type { Quality } from '../../state/settings'
import { Kit, iron, silver, trim, type Finish } from './kit'
import { bench, shelter } from './railKit'
import { drinks } from './props'
import { railway } from './stationLayout'
import { canopyZ, edges, endZ, pierSeats, terraces } from './span'

export type Cluster = { geometry: BufferGeometry; finish: Finish }
const gold = 0xffcc7a,
  teal = 0x477478
export function sweep(k: Kit) {
  const p = new Vector3()
  function warp(data: number[]) {
    for (let i = 0; i < data.length; i += 3) railway.point(data[i], data[i + 1], data[i + 2], p).toArray(data, i)
  }
  const batches: Cluster[] = []
  for (const finish of Object.keys(k.batches) as Finish[]) {
    const batch = k.batches[finish]
    if (!batch.i.length) continue
    const chart = finish === 'stone' || finish === 'metal' ? new Float32BufferAttribute(batch.p, 3) : null
    warp(batch.p)
    const geometry = batch.finish()
    if (chart) geometry.setAttribute('chart', chart)
    batches.push({ finish, geometry })
  }
  for (const h of k.halos) warp(h.pos)
  for (const shape of k.shapes.values()) shape.dispose()
  return { batches, halos: k.halos }
}
function guard(k: Kit, x: number, z: number, u: number, v: number) {
  const n = Math.ceil(Math.hypot(u - x, v - z) / 2)
  for (let i = 0; i <= n; i++) {
    const a = x + ((u - x) * i) / n,
      b = z + ((v - z) * i) / n
    k.box([a, 0.538, b], [0.044, 1.087, 0.044], iron)
    k.box([a, 0.06, b], [0.128, 0.121, 0.128], trim)
    if (i === n) break
    for (const y of [0.42, 1.067]) {
      k.box(
        [a + (u - x) / n / 2, y, b + (v - z) / n / 2],
        [Math.abs(u - x) / n + 0.039, 0.043, Math.abs(v - z) / n + 0.039],
        y > 1 ? silver : iron,
      )
    }
    if (i % 3 === 0) k.box([a, 0.98, b], [0.058, 0.069, 0.058], gold, 'glow')
  }
}
function floor(k: Kit) {
  for (const [a, b, l, r] of terraces) {
    for (let i = a; i < b; i++) {
      const n = railway.turning(-i - 0.5) ? 3 : 1
      for (let j = 0; j < n; j++) {
        const z = -i - (j + 0.5) / n
        k.box([(l + r) / 2, -0.18, z], [r - l, 0.36, 1 / n + 0.001], i % 4 ? 0xada999 : 0xa49e8f, 'stone')
        for (const side of [l + 0.158, r - 0.158]) k.box([side, -0.315, z], [0.312, 0.686, 1 / n + 0.002], trim)
        k.box([-0.439, 0.007, z], [0.371, 0.016, 1 / n], 0xeab148)
        for (const x of [-0.111, 0, 0.111]) k.box([x - 0.439, 0.017, z], [0.036, 0.008, 1 / n], 0xffcf67)
      }
      if (i % 3 === 0) {
        k.box([(l + r) / 2, -0.521, -i - 0.33], [r - l, 0.413, 0.348], iron)
      }
      if (i % 6 === 0) {
        k.box([l + 0.108, 0.843, -i - 0.33], [0.174, 1.73, 0.17], teal)
        k.box([l + 0.108, 1.67, -i - 0.33], [0.221, 0.306, 0.227], i % 12 ? gold : 0x97ffec, 'glow')
        k.box([l + 0.108, 1.843, -i - 0.33], [0.28, 0.044, 0.28], iron)
      }
    }
  }
  for (const [x, z, u, v] of edges) guard(k, x, z, u, v)
  for (const z of [-266, -335, -370, -475, -497]) {
    for (let j = 0; j < 6; j++) k.box([-0.43 + j * 0.36, 0.018, z], [0.352, 0.013, 0.357], 0xeec459)
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const x = 0.35 + side * (3.46 + j * 0.8)
      k.box([x, 3.61, endZ + 0.31], [0.16, 7.3, 0.158], trim)
      k.box([x, 2.78, endZ + 0.397], [0.022, 4.4 - j * 0.7, 0.026], gold, 'glow')
    }
  // Recessed concentric rings on the sealed far face.
  k.box([0.35, 3.67, endZ], [15, 7.36, 0.48], 0x474653, 'stone')
  for (let j = 0; j < 5; j++) {
    const z = endZ + 0.26 + j * 0.089,
      r = 3.2 - j * 0.311
    k.rod([0.35, 3.18, z - 0.092], [0.35, 3.18, z], r, j % 2 ? 0x272435 : iron, 64)
    k.ring([0.35, 3.18, z + 0.006], r - 0.056, 0.037, j === 4 ? gold : trim, [0, 0, 0])
  }
  k.rod([0.35, 3.18, endZ + 0.61], [0.35, 3.18, endZ + 0.64], 1.84, 0x090816, 64, 1, 'glow')
}
function rails(k: Kit) {
  for (let i = 212; i < 283; i++) {
    const z = -i - 0.5
    if (i < 231 || i > 253) {
      k.box([-5.82, -1.29, z], [7.43, 0.52, 1.001], 0x554b4a, 'stone')
      for (const c of [-4.06, -7.68]) {
        for (const d of [-0.25, 0.25]) k.box([c, -0.981, z + d], [2.46, 0.149, 0.217], 0x53413b, 'wood')
        for (const dx of [-0.618, 0.618]) {
          k.box([c + dx, -0.869, z], [0.137, 0.151, 1.001], 0x865b47)
          k.box([c + dx, -0.788, z], [0.09, 0.026, 1.001], silver)
        }
      }
    }
    if (i < 260) {
      k.box([-12, -0.192, z], [5, 0.384, 1.001], 0xa69780, 'stone')
      k.box([-10.21, 0.004, z], [0.331, 0.018, 1], 0xe7ae51)
      if (i % 4 === 0) {
        k.box([-12, -0.529, z], [5, 0.46, 0.232], iron)
        k.rod([-13.83, -0.67, z], [-10.41, -1.54, z - 2], 0.066, iron)
        k.box([-10.41, -1.02, z - 2], [0.163, 1.22, 0.161], iron)
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = -217 - i * 10
    for (const x of [-10.73, 4.46]) {
      if (i >= 5 && x > 0) k.box([3.59, -0.08, z], [2.04, 0.16, 0.22], iron)
      const y = x < 0 && i >= 5 ? -1.54 : 0
      k.box([x, 3 + y / 2, z], [0.13, 6 - y, 0.127], iron)
      if (i >= 5 && x < 0) k.box([-10.04, -1.45, z], [1.88, 0.16, 0.166], iron)
      k.rod([x, 4.45, z], [x + (x < 0 ? 1.17 : -1.17), 5.48, z], 0.046, iron)
    }
    for (const h of [5.48, 5.93]) k.box([-3.135, h, z], [15.33, 0.07, 0.085], iron)
    for (let j = 0; j < 30; j++) k.rod([-10.72 + j * 0.505, 5.48, z], [-10.215 + j * 0.505, 5.93, z], 0.024, iron)
    for (const x of [-4, -7.7]) {
      k.rod([x, 4.34, z], [x, 5.52, z], 0.029, iron)
      for (let j = 0; j < 4; j++) k.rod([x, 5.12 + j * 0.078, z], [x, 5.16 + j * 0.078, z], 0.087, silver)
      if (i) for (const h of [4.35, 4.89]) k.cable([x, h, z], [x, h, z + 10], h > 4.7 ? 0.338 : 0.039)
    }
  }
}
export function house(k: Kit, x: number, y: number, z: number, sign: number, seed: number, detail = true) {
  const w = 4.56,
    d = 5.66,
    h = seed % 3 === 1 ? 7.56 : 5.83,
    front = x - (sign * w) / 2
  const c = [0xc8b799, 0x8c9399, 0xc3ad9b, 0x9a806a][seed % 4]
  k.box([x, y + h / 2, z], [w, h, d], c, 'stone')
  // A pair of stairwell lights on the gable ends.
  for (const side of [-1, 1]) {
    for (const level of [1.52, h - 1.37]) {
      const v = y + level,
        u = z + side * (d / 2 + 0.06)
      k.box([x, v, u], [1.53, 1.33, 0.14], trim)
      k.box([x, v, u + 0.083 * side], [1.34, 1.17, 0.04], side > 0 ? 0xffc383 : 0x4a536e, 'glow', undefined, 0.57)
      k.box([x, v, u + 0.11 * side], [0.061, 1.18, 0.039], iron)
      k.box([x, v + 0.74, u], [1.91, 0.11, 0.61], iron)
    }
  }
  k.box([x, y - 0.238, z], [w + 0.24, 0.486, d + 0.19], 0x5c5755, 'stone')
  for (const j of [-1, 1]) {
    k.box([x + j * 1.256, y + h + 0.367, z], [2.796, 0.176, d + 0.625], iron, 'metal', [0, 0, -j * 0.345])
    k.box([x + j * 2.547, y + h - 0.041, z], [0.142, 0.294, d + 0.69], trim)
  }
  for (let i = 0; i < 5; i++) k.box([x, y + h + i * 0.145, z], [w - i * 0.873, 0.221, d - 0.08], c, 'stone')
  for (const a of [-1, 1])
    for (const level of [1.33, h - 1.55]) {
      const u = z + a * 1.299,
        v = y + level,
        f = front - sign * 0.133
      k.box([front, v, u], [0.154, 1.53, 1.97], trim)
      const lit = (seed + (level > 2 ? 2 : 0) + (a > 0 ? 1 : 0)) % 4 !== 1
      k.box(
        [front - sign * 0.088, v, u],
        [0.035, 1.37, 1.81],
        lit ? (seed % 2 ? 0xffbd74 : 0xffd597) : 0x38465a,
        'glow',
        undefined,
        lit ? 0.58 + 0.32 * Math.cos(seed + level + a) : 0.33,
      )
      k.box([f, v, u], [0.065, 1.49, 0.047], iron)
      k.box([f, v + 0.801, u], [0.477, 0.086, 2.21], trim)
      if (detail) {
        for (let m = -4; m <= 4; m++) k.box([f, v, u + 0.192 * m], [0.022, 1.391, 0.014], trim)
        if (level > 2) {
          k.box([f - sign * 0.379, v - 0.79, u], [0.95, 0.118, 2.19], iron)
          k.box([f - sign * 0.82, v + 0.063, u], [0.054, 0.046, 2.19], iron)
          for (let j = -6; j <= 6; j++)
            k.box([f - sign * 0.82, v - 0.362, u + j * 0.174], [0.032, 0.858, 0.031], iron)
        }
      }
    }
  if (detail) {
    k.box([front - sign * 0.214, y + 2.91, z], [0.453, 0.59, 0.876], silver)
    k.rod([front - sign * 0.442, y + 2.91, z], [front - sign * 0.46, y + 2.91, z], 0.231, iron, 16)
    for (let m = -3; m <= 3; m++)
      k.box([front - sign * 0.467, y + 2.91 + m * 0.052, z], [0.012, 0.02, 0.456], silver)
    k.rod([front - sign * 0.116, y, z + 2.603], [front - sign * 0.116, y + h, z + 2.603], 0.068, iron)
  }
}
function reveal(k: Kit) {
  shelter(k, 2.5, 5.66, canopyZ)
  shelter(k, -12.21, 4.51, -240)
  for (const z of pierSeats) bench(k, 3.45, z, 1)
  bench(k, -13.32, -233, -1)
  k.box([3.1, 0.04, -241], [1.06, 0.082, 1.32], trim)
  drinks(k, -241)
  for (let i = 0; i < 7; i++) {
    house(k, 8.55 + (i % 2) * 0.69, -1.41, -217 - i * 6.9, 1, i + 5)
    house(k, -18.45, -1, -218 - i * 6.96, -1, i + 2)
  }
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1,
      z = -230 - i * 5
    house(k, side * (10 + (i % 3) * 3) - 4, 6 + (i % 3) * 3, z, side, i + 4)
    house(k, side * (8 + (i % 4) * 3) - 4, -11 - (i % 3) * 3, z - 5, side, i + 2)
  }
  for (const z of [-243, -257, -268]) {
    k.box([-3, 13, z], [36, 0.36, 1.87], iron)
    for (const d of [-0.88, 0.88]) {
      k.box([-3, 14.1, z + d], [36, 0.07, 0.071], silver)
      for (let j = 0; j < 72; j++) k.box([-21 + j * 0.5, 13.56, z + d], [0.053, 1.11, 0.054], iron)
    }
  }
}
export function makeSpan(q: Quality) {
  const lights = Array.from({ length: 36 }, (_, i) => [-1, 2.61, -215 - i * 8, 1, 0.77, 0.58, 6])
  for (let i = 0; i < 6; i++)
    for (const x of [1, 3.86, -11]) {
      lights.push([x, 3.12, -227 - i * 5.6, 1, 0.95, 0.81, 7])
    }
  const k = new Kit(q, lights)
  for (const pane of echoes) {
    const { panel, opening, awning } = facade(k, pane.x)
    const z = pane.z
    opening(pane, z + 3, z - 3, -0.35, 3.37, 0x785746)
    for (const s of [-1, 1]) panel(-2.15, 1.48, z + s * 3, 4.32, 3.74, 0.12, trim, 'wood')
    for (const y of [-0.33, 3.39]) panel(-2.03, y, z, 4.72, 0.21, 6.54, iron)
    for (let j = 0; j < 12; j++) panel(0.076, 0.31, z + 2.04 + j * 0.072, 0.119, 1.19, 0.047, trim, 'wood')
    if (pane.kind === 'records' || pane.kind === 'sea')
      awning(z, 5.98, pane.kind === 'records' ? 0x733831 : 0x3b7271)
    else for (const s of [-1, 1]) panel(0.093, 1.58, z + 2.58 * s, 0.239, 3.67, 0.245, trim)
  }
  floor(k)
  rails(k)
  reveal(k)
  return sweep(k)
}
