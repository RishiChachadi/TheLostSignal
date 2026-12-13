import { Vector3, SphereGeometry, Float32BufferAttribute } from 'three'
import type { Quality } from '../../state/settings'
import { Kit, type Finish, iron, silver, dark, trim } from './kit'
import { plates, benches, gateXs, columns, posts, lightsZ, boardZ, railway, terminus } from './stationLayout'
import { drinks, plants } from './props'

const enamel = 0x537786,
  concrete = 0xa29888,
  yellow = 0xebac32,
  rust = 0x80432c
const lamp = 0xfff9dc
const lights = [
  ...[-101, -106, -110].map((z) => [0, 2.83, z, 0.8, 0.94, 1, 8]),
  ...lightsZ.flatMap((z) => [1, 3.87, -10.84].map((x) => [x, 3.05, z, 1, 0.96, 0.87, 6])),
  ...posts.map((z) => [-5.86, 3.96, z, 0.67, 0.8, 1, 7]),
  ...posts.slice(5).flatMap((z) => [-1.47, 3.67, -10.62].map((x) => [x, 3.2, z, 0.68, 0.84, 1, 9])),
  [2.35, 1.57, -128, 0.7, 0.9, 1, 2],
  [2.8, 1.75, boardZ, 1, 0.67, 0.25, 2],
  [1.35, 3, -211, 0.57, 0.86, 1, 7],
]
function tube(k: Kit, x: number, y: number, z: number, len: number) {
  k.box([x, y, z], [0.236, 0.096, len + 0.12], silver)
  for (const dx of [-0.054, 0.054])
    k.box([x + dx, y - 0.062, z], [0.045, 0.043, len], lamp, 'glow', undefined, 1.7)
  k.halos.push({ pos: [x, y - 0.087, z], color: lamp, size: 1.85 })
}
function hall(k: Kit) {
  k.box([0, -0.16, -106.5], [6, 0.32, 11.06], concrete, 'stone')
  for (const s of [-1, 1]) {
    k.box([s * 4.4, 3, -101.3], [3.2, 6, 0.6], concrete, 'stone')
    k.box([s * 2.93, 1.58, -106.5], [0.26, 3.16, 11], 0xb8b4a3, 'stone')
    for (let i = 0; i < 13; i++)
      k.box([s * 2.788, 0.095 + i * 0.16, -106.5], [0.028, 0.153, 10.78], i === 5 ? enamel : 0xa59e92, 'stone')
    for (let i = 0; i < 5; i++) k.box([s * 2.72, 1.5, -101.12 - i * 2.68], [0.174, 3, 0.215], iron)
    for (const z of [-104, -109]) {
      k.box([s * 2.73, 1.6, z], [0.13, 1.25, 1.63], trim)
      k.box([s * 2.65, 1.6, z], [0.037, 1.14, 1.51], 0xdfd9b7, 'glow', undefined, 0.49)
      for (let j = 0; j < 9; j++)
        k.box([s * 2.626, 2 - j * 0.105, z], [0.014, 0.043, 1.26 - 0.35 * Math.cos(j) ** 2], j % 3 ? iron : rust)
    }
  }
  k.box([0, 4.57, -101.4], [6, 3.28, 0.8], concrete, 'stone')
  k.box([0, 3.4, -100.92], [6.6, 0.89, 0.32], iron)
  k.box([0, 4.04, -100.44], [8, 0.24, 2.57], trim)
  k.box([0, 3.12, -106.6], [6.31, 0.29, 11.39], iron)
  for (const z of [-99.9, -102, -105, -108, -111])
    for (const x of [-1.38, 1.38]) tube(k, x, z > -101 ? 3.91 : 2.94, z, 1.52)
  for (const x of gateXs) {
    k.box([x, 0.48, -106], [0.32, 0.96, 1.61], silver)
    k.box([x, 0.48, -105.18], [0.29, 0.876, 0.038], enamel)
    k.box([x, 0.98, -106], [0.33, 0.085, 1.64], dark)
    k.box([x, 1.035, -105.51], [0.209, 0.029, 0.266], 0x66ddc0, 'glow')
    k.box([x, 0.72, -105.154], [0.18, 0.134, 0.027], dark)
    k.box([x, 0.72, -105.134], [0.098, 0.053, 0.014], 0x74ffc6, 'glow')
  }
  for (let i = 0; i < 11; i++) k.box([0, 0.002, -101.5 - i], [0.304, 0.006, 0.984], yellow)
  for (const [x, w] of [
    [-2.5, 0.94],
    [3.85, 2.1],
  ])
    k.box([x, 0.58, -112], [w, 1.16, 0.22], enamel)
}
function bench(k: Kit, x: number, z: number, dir: number) {
  k.shadow(x, 0.008, z, 1.6, 3.37)
  for (const u of [-0.92, 0.92]) {
    for (const s of [-1, 1]) {
      k.box([x + s * 0.23, 0.046, z + u], [0.15, 0.083, 0.136], iron)
      k.rod([x + s * 0.23, 0.05, z + u], [x + s * 0.135, 0.442, z + u], 0.047, iron)
    }
    k.box([x, 0.427, z + u], [0.68, 0.091, 0.085], trim)
    k.rod([x + dir * 0.245, 0.415, z + u], [x + dir * 0.392, 1.09, z + u], 0.047, iron)
    k.rod([x - dir * 0.22, 0.43, z + u], [x - dir * 0.19, 0.704, z + u], 0.031, iron)
    k.box([x, 0.701, z + u], [0.54, 0.061, 0.057], trim)
  }
  for (let i = 0; i < 6; i++) {
    const c = i % 3 === 0 ? 0xb38253 : 0x95643e
    k.box([x + (i - 2.5) * 0.1, 0.491, z], [0.089, 0.049, 2.46], c, 'wood')
    k.box([x + dir * (0.227 + i * 0.021), 0.59 + i * 0.096, z], [0.048, 0.084, 2.46], c, 'wood', [
      0,
      0,
      -dir * 0.21,
    ])
  }
}
function shelter(k: Kit, x: number, w: number) {
  const z = -132.8
  for (const u of columns) {
    k.shadow(x, 0.009, u, 0.91, 1.27)
    k.box([x, 0.136, u], [0.375, 0.27, 0.382], concrete, 'stone')
    k.box([x, 1.84, u], [0.164, 3.56, 0.191], 0xa69983)
    k.box([x, 0.78, u], [0.175, 1.03, 0.2], enamel)
    for (const s of [-1, 1]) {
      k.box([x, 1.86, u + s * 0.102], [0.238, 3.52, 0.038], silver)
      k.rod([x, 2.71, u], [x + s * w * 0.314, 3.615, u], 0.063, trim)
      k.box([x + s * w * 0.25, 3.607, u], [w * 0.51, 0.18, 0.145], trim, 'metal', [0, 0, s * 0.117])
    }
    for (const y of [0.275, 1.29, 2.729, 3.34]) k.box([x, y, u], [0.284, 0.049, 0.273], iron)
  }
  for (const s of [-1, 1]) {
    const a = s * 0.117
    k.box([x + s * w * 0.25, 3.75, z], [w * 0.51, 0.094, 36], 0x867967, 'metal', [0, 0, a])
    for (let i = 0; i <= (k.low ? 8 : 23); i++) {
      const d = (i * w) / (k.low ? 16 : 46)
      k.box([x + s * d, 3.689 + (d - w * 0.25) * 0.117, z], [0.044, 0.067, 36], 0x494840)
    }
    for (const d of [0, 0.255, 0.495])
      k.box([x + s * w * d, 3.55 + (d - 0.25) * w * 0.117, z], [0.089, 0.186, 36], trim)
    k.box([x + s * w * 0.5, 3.74 + w * 0.029, z], [0.11, 0.31, 36], iron)
    for (const e of [-18, 18])
      k.box([x + s * w * 0.25, 3.723, z + e], [w * 0.514, 0.195, 0.122], iron, 'metal', [0, 0, a])
    for (const u of lightsZ) {
      const lx = x + s * w * 0.24
      for (const dz of [-0.62, 0.62]) k.rod([lx, 3.21, u + dz], [lx, 3.751, u + dz], 0.014, iron)
      tube(k, lx, 3.235, u, 1.73)
    }
  }
}
function deck(k: Kit) {
  // Each exposed outer span ends on a post.
  for (const x of [-14.409, -9.591, -2.059, 4.759]) k.box([x, 0.52, -211.965], [0.062, 1.12, 0.071], iron)
  for (const [x, w] of [
    [1.35, 7],
    [-12, 5],
  ]) {
    for (let i = 0; i < 100; i++) {
      const z = -112.5 - i,
        n = z < railway.start && z > railway.end ? 4 : 1
      for (let j = 0; j < n; j++) {
        const t = z + 0.5 - (j + 0.5) / n
        k.box([x, -0.246, t], [w, 0.49, 1 / n + 0.001], concrete, 'stone')
        const edge = x > 0 ? -1 : 1
        k.box([x + edge * (w / 2 - 0.227), -0.035, t], [0.442, 0.075, 1 / n], 0xc3b8a3, 'stone')
        k.box([x + edge * (w / 2 - 0.949), 0.005, t], [0.357, 0.016, 1 / n], yellow, 'metal')
        for (const dx of [-0.105, 0, 0.105])
          k.box([x + edge * (w / 2 - 0.949) + dx, 0.016, t], [0.043, 0.009, 1 / n], 0xffca54)
        for (const side of [-1, 1]) {
          const u = x + side * (w / 2 - 0.091)
          k.box([u, -0.543, t], [0.165, 0.345, 1 / n + 0.002], iron)
          for (const y of [0.43, 1.075]) k.box([u, y, t], [0.03, 0.036, 1 / n + 0.003], y > 1 ? silver : trim)
        }
      }
      for (const side of [-1, 1]) {
        const u = x + side * (w / 2 - 0.091)
        if (i % 2 === 0 || i === 99) {
          k.box([u, 0.52, z + 0.465], [0.049, 1.12, 0.058], iron)
          k.box([u, 0.061, z + 0.465], [0.133, 0.122, 0.131], trim)
        }
      }
      if (i % 3 === 0) {
        k.box([x, -0.63, z], [w, 0.34, 0.37], trim)
        for (const j of [-1, 1])
          k.box([x + j * (w / 2 - 0.51), -1.21, z], [0.351, 1.53, 0.383], concrete, 'stone')
      }
    }
  }
  k.box([-12, 0.54, terminus], [5, 1.09, 0.27], enamel)
  for (const z of [-115, -132, -153, -185, -208])
    for (let i = 0; i < 10; i++) {
      const x = -0.825 + i * 0.372
      k.box([x, 0.008, z], [0.367, 0.014, 0.39], yellow)
      for (let j = -1; j <= 1; j++) k.box([x, 0.017, z + j * 0.105], [0.35, 0.009, 0.037], 0xffc649)
    }
}
function tracks(k: Kit) {
  for (let i = 0; i < 100; i++) {
    const z = -112.5 - i
    const n = z < railway.start && z > railway.end ? 4 : 1
    for (let j = 0; j < n; j++) {
      const t = z + 0.5 - (j + 0.5) / n,
        d = 1 / n + 0.002
      k.box([-5.825, -1.478, t], [7.45, 0.84, d], 0x605956, 'stone')
      k.box([-4.8, -2.08, t], [19.46, 0.31, d], 0x635f5a, 'stone')
      for (const cx of [-4.06, -7.68])
        for (const dx of [-0.618, 0.618]) {
          k.box([cx + dx, -0.858, t], [0.129, 0.132, d], rust)
          k.box([cx + dx, -0.786, t], [0.087, 0.031, d], 0xc6c5bb)
        }
    }
    for (const cx of [-4.06, -7.68])
      for (const dz of [-0.25, 0.25]) {
        k.box([cx, -0.988, z + dz], [2.49, 0.146, 0.219], i % 3 ? 0x423732 : 0x574338, 'wood')
        if (!k.low)
          for (const dx of [-0.618, 0.618]) k.box([cx + dx, -0.914, z + dz], [0.323, 0.046, 0.146], iron)
      }
  }
  // Seeded gravel between and outside sleepers.
  let seed = 256
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  const gravel = k.shape('grit', () => new SphereGeometry(1, 4, 2))
  for (let i = 0; i < (k.low ? 2100 : 7900); i++) {
    const x = -9.45 + random() * 7.26,
      z = -112 - random() * 99.9
    k.batches.stone.add(
      gravel,
      [x, -1.054, z],
      [0.047 + 0.069 * random(), 0.062, 0.093],
      i % 3 ? 0x8a7970 : 0x423c38,
      'stone',
    )
  }
}
function power(k: Kit) {
  for (const [i, z] of posts.entries()) {
    for (const x of [-9.86, 4.38]) {
      k.box([x, 0.139, z], [0.34, 0.298, 0.386], concrete, 'stone')
      for (const d of [-0.106, 0.106]) k.box([x + d, 2.9, z], [0.052, 5.8, 0.089], iron)
      for (let j = 0; j < 10; j++)
        k.rod([x - 0.106, 0.26 + j * 0.55, z], [x + 0.106, 0.81 + j * 0.55, z], 0.021, iron)
      k.box([x, 4.16, z], [0.268, 0.082, 0.102], iron)
      k.rod([x, 4.16, z], [x + (x < -5 ? 1.22 : -1.22), 5.11, z], 0.041, iron)
    }
    for (const h of [5.1, 5.52]) k.box([-2.74, h, z], [14.55, 0.075, 0.093], iron)
    for (let j = 0; j < 29; j++) k.rod([-9.86 + j * 0.49, 5.09, z], [-9.37 + j * 0.49, 5.51, z], 0.021, iron)
    for (const x of [-4.06, -7.68]) {
      k.rod([x, 4.253, z], [x, 5.12, z], 0.027, iron)
      for (let n = 0; n < 4; n++) k.rod([x, 4.74 + n * 0.073, z], [x, 4.781 + n * 0.073, z], 0.088, silver)
      if (i) {
        for (const [h, sag] of [
          [4.26, 0.017],
          [4.68, 0.235],
        ])
          k.cable([x, h, z], [x, h, z + 8], sag, 0.018, 16)
        for (const d of [2, 4, 6])
          k.rod([x, 4.23, z + d], [x, 4.68 - (0.235 * d * (8 - d)) / 16, z + d], 0.012, iron)
      }
    }
    if (i >= 5) {
      k.box([-1.95, 1.67, z], [0.106, 3.35, 0.118], enamel)
      k.box([-1.728, 3.38, z], [0.581, 0.097, 0.089], iron)
      tube(k, -1.47, 3.319, z, 0.96)
      for (const x of [4.38, -9.86]) {
        const dir = -1

        k.box([x + dir * 0.379, 3.38, z], [1.04, 0.097, 0.089], iron)
        tube(k, x + dir * 0.7, 3.319, z, 1.02)
      }
    }
  }
}
function town(k: Kit) {
  k.box([-4.5, -2.24, -136], [88, 0.61, 68], 0x373538, 'stone')
  // Lower streets remain upright beneath the rising line.
  for (const s of [-1, 1])
    for (let j = 0; j < 8; j++) {
      const x = s > 0 ? 10.86 : -20.44,
        z = -109 - j * 7.31,
        h = 7.82 + Math.sin(j * 6.78 + s) * 2.22
      k.box([x, h / 2 - 1.94, z], [6.36, h, 7.2], j % 2 ? 0xab9a82 : 0x828580, 'stone')
      for (let m = 0; m < 10; m++)
        k.box([x, h - 1.91 + m * 0.097, z], [6.36 - m * 0.621, 0.111, 7.19], 0x837a6c, 'stone')
      for (const dir of [-1, 1])
        k.box([x + dir * 1.77, h - 1.33, z], [3.82, 0.201, 7.45], iron, 'metal', [0, 0, -dir * 0.298])
      for (const y of [h - 3.56, h - 6.08]) {
        for (const u of [-1.88, 1.72]) {
          const face = x - s * 3.23
          k.box([face, y, z + u], [0.19, 1.52, 1.91], trim)
          k.box(
            [face - s * 0.104, y, z + u],
            [0.053, 1.37, 1.78],
            (j * 2 + Math.floor(y) + s + (u > 0 ? 2 : 0)) % 4 === 0 ? 0xffbe72 : 0x343a45,
            'glow',
            undefined,
            0.8,
          )
          k.box([face - s * 0.16, y, z + u], [0.119, 1.48, 0.058], iron)
          k.box([face - s * 0.175, y + 0.83, z + u], [0.58, 0.084, 2.18], trim)
          if (j % 2 === 0) {
            k.box([face - s * 0.386, y - 0.82, z + u], [0.897, 0.108, 2.59], iron)
            k.box([face - s * 0.8, y + 0.06, z + u], [0.055, 0.048, 2.59], iron)
            for (let m = -8; m <= 8; m++)
              k.box([face - s * 0.8, y - 0.381, z + u + m * 0.157], [0.031, 0.89, 0.03], iron)
          }
        }
      }
      k.box([x - s * 3.316, h / 2 - 1.94, z + 3.24], [0.277, h, 0.145], trim)
      if (!k.low && j % 2) plants(k, x - s * 4.1, z, -1.93, 2.71, 71 + j)
    }
  // More distant apartment blocks.
  for (let i = 0; i < 18; i++) {
    const x = (i % 2 === 0 ? 1 : -1) * (17 + Math.abs(Math.cos(i * 1.42)) * 13) - 4
    const z = -104 - i * 3.62,
      h = 10 + Math.sin(i * 3.87) * 6
    k.box([x, h / 2 - 2, z], [5, h, 6], 0x666e76, 'stone')
    for (let j = 0; j < h / 2 - 1; j++)
      for (let t = -1; t < 2; t++)
        k.box(
          [x - Math.sign(x) * 2.52, j * 2, z + 1.53 * t],
          [0.064, 0.761, 0.919],
          (j + t + i) % 5 === 0 ? 0xfbb972 : 0x343948,
          'glow',
          undefined,
          0.66,
        )
  }
}
function landing(k: Kit) {
  // Back beam, blank shutters, sealed future doorway.
  k.box([-4.8, -0.94, terminus], [19.46, 2, 0.22], iron)
  k.box([1.35, 2.31, terminus], [7.02, 4.68, 0.38], concrete, 'stone')
  k.box([1.35, 1.59, -211.781], [3.77, 3.2, 0.133], iron)
  for (let j = 0; j < 32; j++) k.box([1.35, 0.046 + j * 0.092, -211.686], [3.46, 0.089, 0.074], 0x626364)
  k.box([1.35, 3.38, -211.56], [6.61, 0.16, 1.1], trim)
  tube(k, 1.35, 3.27, -211.58, 0.61)
  for (const z of [boardZ - 1.54, boardZ + 1.54]) k.box([3.65, 1.34, z], [0.119, 2.68, 0.134], iron)
  k.box([3.65, 1.74, boardZ], [0.27, 1.34, 3.5], enamel)
  k.box([3.57, 2.55, boardZ], [0.82, 0.13, 3.77], trim)
}
export function buildStation(quality: Quality) {
  const k = new Kit(quality, lights),
    city = new Kit(quality, [])
  hall(k)
  for (const [kind, x, y, z, side, w, h] of plates) {
    if (kind === 'lost' || z >= -101) continue
    const u = x - (side ? 0.096 : 0),
      v = z - (side ? 0 : 0.096)
    k.box([u, y, v], side ? [0.182, h + 0.092, w + 0.086] : [w + 0.086, h + 0.092, 0.182], iron)
    for (const d of [-0.36, 0.36])
      k.rod(
        [u + (side ? 0 : d * w), y, v + (side ? d * w : 0)],
        [
          u + (side ? 0 : d * w),
          z > -112
            ? 3
            : 3.75 +
              0.117 * (Math.abs(u + (side ? 0 : d * w) - (x > 0 ? 2.5 : -12.21)) - (x > 0 ? 1.415 : 1.1275)),
          v + (side ? d * w : 0),
        ],
        0.021,
        trim,
      )
  }
  shelter(k, 2.5, 5.66)
  shelter(k, -12.21, 4.51)
  for (const z of benches) bench(k, 3.45, z, 1)
  for (const z of [-125, -139]) bench(k, -13.32, z, -1)
  k.box([3.1, 0.04, -128], [1.06, 0.082, 1.32], concrete, 'stone')
  drinks(k, -128)
  deck(k)
  tracks(k)
  power(k)
  landing(k)
  town(city)
  // Flat foundations beneath the concourse, end stops and outside deck.
  city.box([0, -1.034, -106.48], [6.04, 1.99, 11.05], concrete, 'stone')
  city.box([-11.99, 0.53, -112], [5.02, 1.08, 0.21], iron)
  city.box([-5.8, -0.789, -112], [7.44, 2.39, 0.26], concrete, 'stone')
  for (const x of [-4.06, -7.68]) {
    for (const t of [-0.62, 0.62]) k.box([x + t, -0.28, -211.74], [0.164, 1.12, 0.16], iron)
    k.box([x, 0.23, -211.74], [2.187, 0.342, 0.219], rust)
  }
  const v = new Vector3()
  const bend = (coords: number[]) => {
    for (let i = 0; i < coords.length; i += 3) {
      railway.point(coords[i], coords[i + 1], coords[i + 2], v).toArray(coords, i)
    }
  }
  const batches = [k, city].flatMap((kit) => {
    for (const g of kit.shapes.values()) g.dispose()
    return (Object.keys(kit.batches) as Finish[]).flatMap((f) => {
      const batch = kit.batches[f]
      if (!batch.i.length) return []
      const wet = kit === k && (f === 'stone' || f === 'metal')
      const local = wet ? new Float32BufferAttribute(batch.p, 3) : null
      if (kit === k) bend(batch.p)
      const geometry = batch.finish()
      if (local) geometry.setAttribute('chart', local)
      return [{ geometry, finish: f, wet }]
    })
  })
  for (const { pos } of k.halos) bend(pos)
  return { batches, halos: k.halos }
}
