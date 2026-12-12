import { type Kit, type Finish, type P, iron, trim, silver } from './kit'
import { panes, type Pane } from './glimpses'
import { shops, stalls, arcadePosts, stationZ } from './market'
import { bicycle, drinks, plants } from './props'

const cedar = 0x905b39,
  clay = 0x9b4d35,
  cream = 0xcebb97
// Front plane is measured at the glass. Positive offsets face the road.
function facade(k: Kit, x: number) {
  const side = Math.sign(x)
  const at = (u: number, y: number, z: number): P => [x - side * u, y, z]
  function panel(
    u: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    f: Finish = 'metal',
    tilt = 0,
    gain = 1,
  ) {
    k.box(at(u, y, z), [w, h, d], c, f, tilt ? [0, 0, tilt * side] : undefined, gain)
  }
  function guard(z: number, y: number, d: number, u = 0.28) {
    panel(u / 2, y, z, u + 0.08, 0.087, d + 0.13, iron)
    panel(u, y + 0.58, z, 0.044, 0.048, d, iron)
    for (const sign of [-1, 1]) panel(u / 2, y + 0.58, z + (sign * d) / 2, u, 0.046, 0.047, iron)
    const n = Math.ceil(d / 0.127)
    for (let i = 0; i <= n; i++) panel(u, y + 0.29, z - d / 2 + (d * i) / n, 0.023, 0.58, 0.022, iron)
  }
  function opening(p: Pane, a: number, b: number, bottom: number, top: number, c: number) {
    panel(
      -4.26,
      (bottom + top) / 2,
      (a + b) / 2,
      0.08,
      top - bottom,
      a - b,
      p.kind === 'space' ? 0x362c45 : 0x927653,
      'glow',
      0,
      0.34,
    )
    const sill = p.base + p.sill,
      lintel = sill + p.h
    // Four opaque returns, no wall spanning the viewing aperture.
    for (const [l, r] of [
      [b, p.z - p.w / 2],
      [p.z + p.w / 2, a],
    ])
      panel(-0.098, (top + bottom) / 2, (l + r) / 2, 0.2, top - bottom, r - l, c, 'stone')
    for (const [l, r] of [
      [bottom, sill],
      [lintel, top],
    ])
      panel(-0.098, (l + r) / 2, p.z, 0.2, r - l, p.w, c, 'stone')
    for (const j of [-1, 1]) {
      panel(0.018, sill + p.h / 2, p.z + (j * p.w) / 2, 0.19, p.h + 0.17, 0.092, trim)
      panel(0.014, sill + p.h / 2, p.z + j * (p.w / 2 - 0.062), 0.063, p.h, 0.041, iron)
    }
    for (const y of [sill, lintel]) panel(0.029, y, p.z, 0.24, 0.108, p.w + 0.25, trim)
    if (bottom > 1) {
      guard(p.z, sill - (p.kind === 'family' ? 0.266 : 0.081), p.w + 0.21)
      panel(0.04, sill + p.h / 2, p.z + (p.kind === 'family' ? 0.54 : 0.21), 0.068, p.h, 0.05, trim)
      panel(0.117, lintel + 0.17, p.z, 0.48, 0.069, p.w + 0.51, iron, 'metal', 0.13)
    }
  }
  function shutters(z: number, d: number) {
    panel(-0.054, 1.41, z, 0.12, 2.66, d, iron)
    for (let j = 0; j < 38; j++)
      panel(
        0.016,
        0.13 + j * 0.068,
        z,
        0.066,
        0.064,
        d - 0.13,
        j % 7 ? 0x918c80 : 0x817a70,
        'metal',
        0.0,
        0.78 + j * 0.004,
      )
    panel(0.083, 2.73, z, 0.33, 0.21, d + 0.06, trim)
    panel(0.066, 0.45, z, 0.077, 0.052, 0.33, iron)
  }
  function awning(z: number, d: number, c: number) {
    panel(0.53, 2.957, z, 1.25, 0.077, d, c, 'wood', 0.388)
    panel(1.094, 2.61, z, 0.051, 0.25, d, c, 'wood')
    for (const v of [-1, 1])
      k.rod(at(0, 2.41, z + v * (d / 2 - 0.12)), at(1.094, 2.739, z + v * (d / 2 - 0.12)), 0.024, iron)
    for (let i = 0; i <= d / 0.43; i++)
      panel(0.53, 3, z - d / 2 + 0.43 * i, 1.25, 0.024, 0.019, trim, 'metal', 0.388)
  }
  return { at, panel, guard, opening, shutters, awning }
}

function upper(k: Kit, lot: (typeof shops)[number], i: number) {
  const [s, a, b, kind] = lot,
    z = (a + b) / 2,
    d = a - b,
    h = kind === 'tiles' || kind === 'books' ? 8.91 : 6.17
  const { panel, at, guard, opening } = facade(k, s * 3.6)
  const plaster = [0xbbb2a3, 0xcbb794, 0x807c70, 0x9a9088, 0xcfbfa9][i % 5]
  for (const edge of [b + 0.043, a - 0.043]) panel(-2.47, h / 2, edge, 4.94, h, 0.086, plaster, 'stone')
  panel(-4.82, h / 2, z, 0.24, h, d, plaster, 'stone')
  panel(-2.43, h, z, 5.35, 0.19, d + 0.145, trim, 'stone')
  panel(-2.43, 2.96, z, 4.86, 0.08, d - 0.05, trim)
  const portal = kind === 'diner' ? panes[1] : kind === 'food' ? panes[2] : null
  if (portal) opening(portal, a, b, 3, h, plaster)
  else {
    panel(-0.11, (h + 3) / 2, z, 0.22, h - 3, d, plaster, 'stone')
    for (let y = 4.45; y < h; y += 2.93) {
      for (const j of [-1, 1]) {
        const u = z + j * d * 0.235,
          w = d * 0.283
        panel(0.044, y, u, 0.117, 1.57, w + 0.22, trim)
        const lit = (i * 2 + j + Math.floor(y)) % 5 === 0
        for (let f = 0; f < 12; f++)
          panel(
            0.109,
            y,
            u + w * ((f + 0.5) / 12 - 0.5),
            0.038,
            1.43,
            w / 12,
            lit ? 0xffcd91 : 0x64707b,
            lit ? 'glow' : 'stone',
            0,
            (lit ? 0.45 : 0.66) + 0.22 * Math.sin(f * 1.84 + i),
          )
        for (const m of [-0.5, 0, 0.5]) panel(0.14, y, u + w * m, 0.082, 1.51, 0.044, iron)
        panel(0.17, y + 0.87, u, 0.4, 0.072, w + 0.37, iron, 'metal', 0.13)
        guard(u, y - 0.818, w + 0.19, i % 3 ? 0.29 : 0.5)
      }
    }
  }
  if (kind === 'records')
    for (let j = 0; j < 42; j++)
      panel(0.041, 3.293, a - 0.08 - (j * d) / 42, 0.089, 0.69, d / 42 - 0.007, j % 3 ? cedar : trim, 'wood')
  if (kind === 'food' || kind === 'tiles') {
    guard(z, h + 0.1, d - 0.19, 0.12)
  } else {
    for (let j = 0; j < Math.floor(d / 0.19); j++)
      k.rod(at(0.21, h + 0.12, a - 0.092 - j * 0.19), at(-0.67, h + 0.304, a - 0.092 - j * 0.19), 0.079, iron, 6)
    panel(-0.25, h + 0.134, z, 1.06, 0.14, d, iron, 'metal', 0.198)
  }
  // Conduit, meter, compressor and steel shelf
  panel(0.09, 1.91, b + 0.23, 0.219, 0.447, 0.226, trim)
  panel(0.212, 1.99, b + 0.23, 0.042, 0.095, 0.14, inkBlack)
  k.rod(at(0.095, 2.08, b + 0.23), at(0.095, h, b + 0.23), 0.036, iron)
  for (const y of [2.35, 3.37, 5.61]) panel(0.072, y, b + 0.23, 0.17, 0.048, 0.113, iron)
  const ac = portal ? b + 0.864 : z
  panel(0.248, 3.422, ac, 0.452, 0.51, 0.727, silver)
  for (const j of [-0.27, 0.27]) {
    panel(0.241, 3.14, ac + j, 0.51, 0.069, 0.048, iron)
    k.rod(at(0, 2.93, ac + j), at(0.4, 3.116, ac + j), 0.018, iron)
  }
  k.rod(at(0.47, 3.42, ac + 0.082), at(0.483, 3.42, ac + 0.082), 0.192, iron, 16)
  for (let m = -3; m <= 3; m++) panel(0.493, 3.42 + m * 0.046, ac + 0.082, 0.017, 0.012, 0.349, silver)
  for (let j = 0; j < 5; j++) panel(0.48, 3.36 + j * 0.039, ac - 0.24, 0.019, 0.015, 0.123, trim)
}
const inkBlack = 0x201e20
function diner(k: Kit) {
  const { panel, at } = facade(k, -3.6)
  panel(-0.34, 1.5, -58.475, 0.14, 3, 6.25, 0x874326, 'wood')
  for (const z of [-60.35, -58.2, -56.53]) {
    panel(-0.233, 1.38, z, 0.096, 2.35, 1.557, 0xffac5a, 'glow', 0, z === -58.2 ? 0.49 : 0.203)
    for (let i = -8; i <= 8; i++) panel(-0.118, 1.373, z + i * 0.095, 0.108, 2.43, 0.043, cedar, 'wood')
    for (const y of [0.31, 1.04, 2.476]) panel(-0.105, y, z, 0.16, 0.129, 1.66, trim, 'wood')
  }
  for (const z of [-61.42, -59.36, -57.35, -55.49]) panel(-0.073, 1.5, z, 0.49, 3, 0.207, cedar, 'wood')
  panel(0.357, 2.908, -58.475, 1.38, 0.159, 6.25, trim, 'wood', 0.19)
  for (let i = 0; i < 34; i++)
    k.rod(at(1.02, 2.892, -55.45 - i * 0.182), at(-0.16, 3.11, -55.45 - i * 0.182), 0.073, iron)
  for (const z of [-59.36, -57.08]) k.rod(at(0.224, 2.51, z), at(0.224, 2.94, z), 0.016, iron)
  k.rod(at(0.224, 2.52, -59.36), at(0.224, 2.52, -57.08), 0.021, walnut)
  for (let j = 0; j < 5; j++) {
    const z = -59.083 + j * 0.442
    panel(0.216, 2.238, z, 0.042, 0.576, 0.426, 0x2c3544, 'wood')
    panel(0.243, 2.413, z, 0.01, 0.027, 0.426, cream)
    if (j === 2) k.ring(at(0.251, 2.19, z), 0.102, 0.011, cream)
  }
  k.rod(at(0.653, 2.17, -59.827), at(0.653, 2.898, -59.827), 0.019, iron)
  for (let i = 0; i < 15; i++) {
    const r = 0.199 * Math.sqrt(1 - ((i - 7) / 8) ** 2)
    k.rod(
      at(0.653, 1.819 + i * 0.047, -59.827),
      at(0.653, 1.866 + i * 0.047, -59.827),
      r,
      0xffb455,
      18,
      1,
      'glow',
    )
    k.rod(at(0.653, 1.86 + i * 0.047, -59.827), at(0.653, 1.867 + i * 0.047, -59.827), r + 0.003, 0xce5e23, 18)
  }
  k.halos.push({ pos: at(0.86, 2.16, -59.827), size: 2.39, color: 0xff932f })
  for (let i = 0; i < 2; i++) {
    const y = 0.114 + i * 0.359
    panel(0.546, y, -60.68, 0.53, 0.066, 0.766, cedar, 'wood')
    for (const j of [-1, 1]) {
      panel(0.546, y + 0.161, -60.68 + j * 0.353, 0.53, 0.341, 0.056, 0xaa6234, 'wood')
      for (const h of [0.07, 0.177, 0.284])
        panel(0.541 + j * 0.243, y + h, -60.68, 0.045, 0.083, 0.74, 0xc38444, 'wood')
    }
  }
  for (const z of [-60.87, -60.63, -60.414]) k.rod(at(0.51, 0.5, z), at(0.51, 0.97, z), 0.079, 0x3e5146, 10, 0.39)
}
const walnut = 0x523427
function shop(k: Kit, lot: (typeof shops)[number], i: number) {
  const [s, a, b, kind] = lot,
    d = a - b,
    z = (a + b) / 2
  const { panel, at, opening, shutters, awning } = facade(k, s * 3.6)
  upper(k, lot, i)
  if (kind === 'records') {
    opening(panes[0], a, b, 0, 3, cedar)
    shutters(-50.304, 2.4)
    panel(0.047, 2.736, -53.1, 0.149, 0.359, 3.278, walnut, 'wood')
    for (let j = 0; j < 4; j++)
      for (let m = 0; m < 12; m++)
        panel(
          0.017,
          0.142 + j * 0.093,
          -54.481 + m * 0.247,
          0.045,
          0.088,
          0.239,
          j % 2 ? clay : 0x733c28,
          'stone',
        )
    return
  }
  if (kind === 'diner') {
    diner(k)
    return
  }
  if (kind === 'tiles' || kind === 'laundry') {
    panel(-0.12, 1.5, z, 0.235, 3, d, cream, 'stone')
    shutters(z, d * 0.724)
    if (kind === 'laundry') awning(z, d - 0.79, i % 2 ? 0x305f5d : 0x853f35)
    else
      for (const edge of [-1, 1])
        for (let j = 0; j < 14; j++)
          panel(
            0.005,
            0.182 + j * 0.198,
            z + edge * d * 0.435,
            0.028,
            0.189,
            d * 0.12,
            j % 3 ? 0x948f85 : 0x817668,
            'stone',
          )
    return
  }
  // Full-depth shop display with a clear aisle between the front counter and rear shelving.
  const food = kind === 'food'
  panel(-2.21, 1.54, z, 0.23, 2.93, d, food ? 0x91a79f : 0xa37143, 'glow', 0, 0.61)
  panel(-1, 0.077, z, 2.21, 0.028, d, trim, 'stone')
  panel(-1, 2.621, z, 2.11, 0.093, d, silver)
  for (const j of [-1, 1])
    panel(-1, 2.533, z + j * d * 0.235, 0.179, 0.092, d * 0.336, food ? 0xebfffa : 0xffcd84, 'glow', 0, 1.54)
  const colors = [0x465863, 0x467863, 0xd38e51, 0xa44037, 0xefcd8d, 0x957f71, 0xb1b5a4]
  for (let j = 0; j < 5; j++) {
    const y = 0.295 + j * 0.397
    panel(-1.846, y, z, 0.53, 0.062, d - 0.31, trim)
    const n = k.low ? 14 : 28
    for (let m = 0; m < n; m++) {
      const u = z + ((m - (n - 1) / 2) * (d - 0.55)) / n,
        h = 0.211 + 0.115 * Math.sin(m * 3.54 + j) ** 2
      panel(
        -1.79,
        y + 0.031 + h / 2,
        u,
        0.343,
        h,
        ((d - 0.61) / n) * 0.91,
        colors[(j * 2 + m + Math.floor(m / 4)) % 7],
        'glow',
        0,
        food ? 0.93 : 0.5,
      )
      if (food && !k.low) panel(-1.609, y + 0.163, u, 0.034, 0.067, 0.204, 0xffead3, 'glow')
    }
  }
  panel(-0.645, 0.528, z - d * 0.255, 0.697, 0.9, d * 0.34, cedar, 'wood')
  panel(-0.63, 1, z - d * 0.255, 0.789, 0.08, d * 0.356, cream)
  panel(-0.57, 1.214, z - d * 0.26, 0.31, 0.35, 0.471, iron)
  for (let j = 0; j < 5; j++) {
    const u = a - 0.14 - ((d - 0.28) * j) / 4
    panel(0.008, 1.38, u, 0.131, 2.62, 0.093, iron)
  }
  for (const y of [0.18, 1.037, 2.43]) panel(0.02, y, z, 0.126, 0.093, d, trim)
  panel(0.068, 1.56, z, 0.09, 0.64, 0.044, silver)
  if (food) {
    panel(0.422, 2.851, z, 1.186, 0.29, d, cream, 'stone')
    panel(1.018, 2.877, z, 0.037, 0.21, d - 0.105, 0xd4ece4, 'glow')
    panel(0.467, 2.678, z, 0.15, 0.056, d - 0.38, 0xedfff9, 'glow')
    k.halos.push({ pos: at(0.644, 2.591, z), size: 2.57, color: 0xaccfcd })
  } else awning(z, d - 0.17, i % 2 ? 0x415856 : 0x883e34)
}
export function storefronts(k: Kit) {
  shops.forEach((lot, i) => shop(k, lot, i))
  for (const [s, z, , depth] of stalls) {
    if (depth > 1.6) bicycle(k, s, z)
    else if (z === -55.04) drinks(k, z)
    else if (z !== -60.5) plants(k, s * 3.02, z, 0.08, 1.01 + 0.47 * Math.sin(z), Math.round(-z))
  }
  // Umbrella rack
  for (const j of [-1, 1]) {
    const z = -60.156 + j * 0.064
    k.rod([-3.14, 0.08, z], [-3.14, 0.74, z], 0.012, iron)
    k.rod([-3.14, 0.139, z], [-3.131, 0.641, z], 0.018, j === 1 ? 0x383946 : cream, 8, 3)
    k.ring([-3.14, 0.774, z + 0.041], 0.054, 0.013, trim)
  }
  k.box([-3.14, 0.126, -60.156], [0.27, 0.092, 0.283], iron)
  for (const z of arcadePosts) {
    k.box([2.49, 1.44, z], [0.112, 2.72, 0.112], trim)
    k.rod([2.49, 2.24, z], [3.11, 2.72, z], 0.048, iron)
  }
  k.box([2.99, 2.79, -74], [1.56, 0.219, 8], 0x527067)
  for (let i = 0; i < 12; i++) k.box([3.01, 2.652, -70.34 - i * 0.662], [1.44, 0.061, 0.052], iron)
  for (const z of [-71.38, -76.64]) k.box([2.97, 2.635, z], [0.143, 0.094, 1.113], 0xd1f2ef, 'glow')
  facade(k, -8.26).opening(panes[3], -67, -69.6, 0, 6.5, 0x817969)
  k.box([-9.003, 0.006, -68.3], [11.1, 0.148, 2.6], 0x7d756d, 'stone')
  for (const z of [-67.049, -69.551]) {
    k.box([-5.96, 1.07, z], [4.79, 2.1, 0.173], 0x807a6c, 'stone')
    k.rod([-3.67, 2.79, z], [-8.27, 2.79, z], 0.049, iron)
    for (const x of [-3.8, -5.6, -8.1]) k.box([x, 2.79, z], [0.065, 0.16, 0.201], trim)
  }
  // The entrance is sealed at the end of the flat route.
  k.box([0, 4, stationZ - 1], [12, 8, 2], 0x787975, 'stone')
  for (let j = 0; j < 44; j++) k.box([0, 0.043 + j * 0.067, stationZ], [5.44, 0.062, 0.094], 0x686869)
  for (const x of [-2.83, 2.83]) k.box([x, 1.837, stationZ + 0.042], [0.361, 3.674, 0.098], iron)
  k.box([0, 3.37, stationZ + 0.22], [6.48, 0.81, 0.64], iron)
  k.box([0, 3.38, stationZ + 0.55], [5.94, 0.613, 0.054], 0xc7dddb, 'glow')
  k.box([0, 3.94, stationZ + 0.94], [7.54, 0.32, 2.281], trim)
  for (const x of [-2.1, 0, 2.1]) k.box([x, 3.744, stationZ + 1.57], [1.42, 0.083, 0.213], 0xd4eefa, 'glow')
}
