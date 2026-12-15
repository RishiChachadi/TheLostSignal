import type { Pane } from './glimpses'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { P } from './kit'

// Room coordinates are in metres, with the glass in the XY plane and -Z into the room.
const oak = 0x98512d,
  walnut = 0x522d23,
  ink = 0x231d23,
  brass = 0xd5954a,
  ivory = 0xffdaa0
const up = new T.Vector3(0, 1, 0)
const palette = [0xd76536, 0x314d56, 0xf1c387, 0xa63530, 0x452733, 0xe5b663, 0x71887a, 0xffdfae]

export class Studio {
  parts: T.BufferGeometry[] = []
  constructor(
    readonly low: boolean,
    readonly daylight = false,
  ) {}
  add(g: T.BufferGeometry, p: P, c: number, rot?: P) {
    if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
    g.translate(...p)
    const color = new T.Color(c),
      { position, normal } = g.attributes
    const colors = []
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const nx = normal.getX(i),
        ny = normal.getY(i),
        nz = normal.getZ(i)
      const key = Math.max(0, -0.43 * nx + 0.72 * ny + 0.48 * nz)
      const glow = 1.32 / (0.67 + (x - 0.45) ** 2 + (y - 2.13) ** 2 + (z + 1.52) ** 2)
      const l = (0.42 + 0.62 * key + glow) * (0.57 + 0.43 * Math.min(1, Math.max(y, 0) * 2))
      const windowLight = this.daylight ? .65 / (.8 + (z + 3.3) ** 2) : 0
      colors.push(color.r * (l + windowLight * .63), color.g * (l * .87 + windowLight), color.b * (l * .76 + windowLight * 1.4))
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    this.parts.push(g)
  }
  box(p: P, size: P, c: number, rot?: P) {
    this.add(new T.BoxGeometry(...size, ...size.map((n) => Math.min(10, Math.ceil(n / 0.45)))), p, c, rot)
  }
  ball(p: P, r: P, c: number, rot?: P) {
    const g = new T.SphereGeometry(1, this.low ? 8 : 16, this.low ? 6 : 10)
    this.add(g.scale(...r), p, c, rot)
  }
  rod(a: P, b: P, r: number, c: number, rt = r, n = 10) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.CylinderGeometry(rt, r, v.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v.normalize()))
    this.add(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c)
  }
  ring(p: P, r: number, t: number, c: number, rot?: P) {
    this.add(new T.TorusGeometry(r, t, 6, 32), p, c, rot)
  }
  finish() {
    const g = mergeGeometries(this.parts)
    this.parts.forEach((p) => p.dispose())
    this.parts = []
    return g
  }
}
function shell(s: Studio, w: number, wall: number) {
  const half = w / 2
  s.box([0, 1.44, -3.71], [w, 2.94, 0.1], wall)
  for (const sign of [-1, 1]) s.box([sign * half, 1.44, -1.87], [0.11, 2.94, 3.7], wall)
  for (let i = 0; i < 16; i++) s.box([0, 0.022, -0.127 - i * 0.232], [w, 0.05, 0.231], i % 3 ? oak : 0xb87043)
  s.box([0, 2.85, -1.88], [w, 0.1, 3.72], 0xf8d6a1)
  for (const x of [-0.72 * half, 0, 0.72 * half]) s.box([x, 2.74, -1.86], [0.083, 0.14, 3.68], walnut)
}
function pendant(s: Studio, x: number, z: number) {
  s.rod([x, 2.82, z], [x, 2.31, z], 0.013, ink)
  s.rod([x, 2.33, z], [x, 2.08, z], 0.061, 0xf0a74b, 0.26, 22)
  s.ball([x, 2.078, z], [0.25, 0.058, 0.25], 0xffffed)
}

// Seated three-quarter figures. A turned head, layered hair and clothing keep faces in profile.
function sitter(s: Studio, x: number, z: number, dir: number, coat: number, listener = false, child = false) {
  const unit = child ? 0.78 : 1
  const p = (u: number, y: number, v: number): P => [
    x + dir * u,
    0.55 + (child ? 0.117 : 0) + (y - 0.55) * unit,
    z + v,
  ]
  const skin = listener ? 0x9e7661 : 0xa98269
  const hair = 0x282426
  s.box(p(0, 0.495, 0), [0.44, 0.064, 0.42], walnut)
  s.box(p(-.19, .723, 0), [.032, .41, .371], walnut, [0, 0, dir * .09])
  for (const j of [-1, 1])
    for (const v of [-0.16, 0.16]) s.rod(p(0.16 * j, 0.5, v), [x + j * 0.188, 0.04, z + v], 0.019, walnut)
  s.ball(p(0, 0.621, 0), [0.19, 0.112, 0.178], 0x30363c)
  for (const j of [-1, 1]) {
    s.rod(p(0.02, 0.605, j * 0.105), p(0.38, 0.565, j * 0.105), 0.089, 0x36414a, 0.068)
    s.rod(p(0.38, 0.565, j * 0.105), p(0.41, 0.146, j * 0.11), 0.068, 0x36414a, 0.049)
    s.ball(p(0.48, 0.109, j * 0.11), [0.122, 0.051, 0.068], ink)
  }
  s.ball(p(.025, .852, 0), [.139, .269 * unit, .177 * unit], coat, [0, 0, -dir * .14])
  s.ball(p(.059, .992, 0), [.135, .153 * unit, .184 * unit], coat, [0, 0, -dir * .14])
  s.rod(p(.082, 1.064, 0), p(.114, 1.21, 0), .049 * unit, skin, .047 * unit)
  s.ball(p(.144, 1.283, 0), [.103 * unit, .129 * unit, .083 * unit], skin, [0, 0, -dir * .25])
  s.ball(p(.207, 1.257, 0), [.052 * unit, .064 * unit, .063 * unit], skin)
  s.ball(p(.232, 1.271, 0), [.035 * unit, .022 * unit, .021 * unit], skin)
  s.ball(p(.108, 1.344, 0), [.107 * unit, .091 * unit, .092 * unit], hair, [0, 0, -dir * .25])
  s.ball(p(.066, 1.277, 0), [.071 * unit, .10 * unit, .088 * unit], hair)
  for (const j of [-1, 1])
    s.ball(p(.128, 1.274, j * .079 * unit), [.024, .035, .013], skin)
  if (listener) {
    s.ring(p(0.111, 1.302, 0), 0.121, 0.012, ink, [0, Math.PI / 2, 0])
    for (const j of [-1, 1]) {
      s.rod(p(0.111, 1.278, 0.078 * j), p(0.111, 1.278, 0.113 * j), 0.060, ink, 0.054, 24)
      s.rod(p(0.111, 1.278, 0.111 * j), p(0.111, 1.278, 0.12 * j), 0.050, brass, 0.050, 24)
    }
    const cord = [
      p(0.114, 1.286, 0.187),
      p(0.12, 0.931, 0.28),
      p(0.26, 0.68, 0.26),
      p(0.51, 0.66, 0.17),
      p(0.63, 0.834, 0.08),
    ]
    cord.slice(1).forEach((b, i) => s.rod(cord[i], b, 0.006, ink))
  } else if (dir < 0) s.ball(p(.008, 1.291, 0), [.064, .066, .075], hair)
  for (const j of [-1, 1]) {
    const shoulder = p(0.054, 1.037, j * 0.171 * unit),
      elbow = p(0.159, 0.818, j * 0.242 * unit)
    s.ball(shoulder, [0.075, 0.078, 0.078], coat)
    s.rod(shoulder, elbow, 0.072, coat, 0.053)
    s.ball(elbow, [0.054, 0.052, 0.052], coat)
    if (j === 1 && listener) continue
    const hand = p(0.497, 0.91, j * 0.172)
    s.rod(elbow, hand, 0.052, coat, 0.032)
    s.ball(hand, [0.063, 0.026, 0.033], skin)
  }
}

function sleeve(s: Studio, x: number, y: number, z: number, i: number) {
  const c = palette[i % 8],
    accent = palette[(i + 3) % 8]
  s.box([x, y, z], [0.411, 0.412, 0.024], c)
  s.rod(
    [x - 0.057, y + 0.046, z + 0.014],
    [x - 0.057, y + 0.046, z + 0.019],
    0.057 + 0.021 * (i % 4),
    accent,
    undefined,
    22,
  )
  for (let j = 0; j < 3; j++)
    s.box(
      [x + 0.031, y - 0.067 - j * 0.032, z + 0.02 + j * 0.003],
      [0.28, 0.023, 0.006],
      palette[(i + j + 4) % 8],
      [0, 0, ((i % 3) - 1) * 0.32],
    )
  s.box([x + 0.072, y + 0.148, z + 0.019], [0.16, 0.012, 0.007], ivory)
}
function recordShop(s: Studio) {
  shell(s, 4.41, 0xe7b776)
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 2; j++) sleeve(s, (i - 4.5) * 0.48, 1.68 + j * 0.509, -3.574, i + j * 3)
  for (let j = 0; j < 3; j++) s.box([0, 1.45 + j * 0.508, -3.565], [5.11, 0.036, 0.194], walnut)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.24
    s.box([x, 0.7, -3.265], [1.23, 1.35, 0.51], walnut)
    for (const y of [0.33, 0.87]) {
      s.box([x, y - 0.23, -2.966], [1.2, 0.068, 0.21], oak)
      const n = s.low ? 19 : 43
      for (let j = 0; j < n; j++) {
        const h = 0.37 + 0.062 * Math.sin(i + j * 13) ** 2
        s.box(
          [x - 0.546 + (j * 1.117) / n, y - 0.19 + h / 2, -2.978],
          [1.02 / n, h, 0.15],
          palette[(i + j * 5) % 8],
        )
      }
    }
  }
  s.box([0, 1.297, -3.087], [4.99, 0.074, 0.64], oak)
  for (const x of [-1.78, 1.78]) {
    s.box([x, 0.69, -1.82], [0.61, 1.32, 0.63], 0x48251d)
    for (const [y, r] of [
      [0.49, 0.226],
      [1.035, 0.109],
    ]) {
      s.rod([x, y, -1.526], [x, y, -1.461], r, ink, r, 24)
      s.ring([x, y, -1.448], r, 0.012, brass)
      s.ball([x, y, -1.465], [r * 0.34, r * 0.34, 0.05], 0x514945)
    }
  }
  pendant(s, 0.64, -1.64)
  for (const j of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -0.84 - i * 0.571
      s.box([j * 2.146, 1.951, z], [0.028, 0.501, 0.47], palette[i + 2])
      s.rod([j * 2.13, 1.966, z], [j * 2.111, 1.966, z], 0.147, palette[7 - i], 0.147, 22)
      s.box([j * 2.104, 1.798, z], [0.012, 0.031, 0.338], ivory)
    }
  }
  const start = s.parts.length
  sitter(s, -0.48, -1.17, 1, 0x996441, true)
  s.box([0.57, 0.413, -1.29], [1.22, 0.756, 0.97], walnut)
  s.box([0.57, 0.788, -1.29], [1.282, 0.078, 1.046], 0xd0884e)
  s.box([0.57, 0.58, -0.796], [1.06, 0.195, 0.033], 0xe2b677)
  for (let i = 0; i < 6; i++)
    s.rod([0.183 + i * 0.144, 0.58, -0.78], [0.183 + i * 0.144, 0.58, -0.74], 0.035, ink)
  s.box([0.414, 0.871, -1.162], [0.72, 0.092, 0.562], 0x483933)
  s.rod([0.379, 0.914, -1.17], [0.379, 0.95, -1.17], 0.244, ink, 0.244, 38)
  s.rod([0.379, 0.95, -1.17], [0.379, 0.953, -1.17], 0.076, 0xd15631, 0.076, 26)
  s.rod([0.689, 0.914, -1.37], [0.689, 1.016, -1.37], 0.04, brass)
  s.rod([0.689, 1.016, -1.37], [0.538, 0.981, -1.078], 0.012, ivory)
  s.box([0.536, 0.967, -1.078], [0.035, 0.031, 0.05], ink)
  for (const part of s.parts.slice(start)) part.translate(0.312, 0, 0.344)
  s.box([-1.156, 0.251, -0.661], [0.812, 0.44, 0.49], walnut)
  for (let i = 0; i < 7; i++) sleeve(s, -1.31 + i * 0.044, 0.656, -0.522 - i * 0.015, i + 1)
  // Moving forearm pivots around the near elbow.
  const arm = new Studio(s.low)
  arm.rod([0, 0, 0], [0.27, 0.112, -0.038], 0.076, 0x996441, 0.048)
  arm.ball([0.324, 0.13, -0.054], [0.081, 0.043, 0.044], 0xd2966c)
  return { moving: arm.finish(), pivot: [-0.009, 0.818, -0.584] as P }
}
function home(s: Studio) {
  shell(s, 5, 0xc8bcab)
  // Daylight through gauze blinds and a chest of drawers.
  s.box([0, 1.67, -3.618], [3.83, 1.91, 0.09], 0xe8f4ff)
  for (let i = -4; i <= 4; i++) s.box([i * 0.471, 1.67, -3.536], [0.031, 1.98, 0.08], oak)
  for (const x of [-1.89, 1.89]) {
    for (let i = 0; i < 8; i++)
      s.rod(
        [x + i * 0.079 - 0.26, 0.42, -3.4],
        [x + i * 0.079 - 0.26, 2.71, -3.4],
        0.068,
        i % 2 ? 0xe0ab6b : ivory,
        0.057,
      )
  }
  s.box([0, 0.447, -3.2], [3.38, 0.81, 0.61], oak)
  for (let i = -2; i <= 2; i++)
    for (const y of [0.28, 0.64]) {
      s.box([i * 0.64, y, -2.866], [0.62, 0.34, 0.05], 0xc37845)
      s.ball([i * 0.64, y, -2.827], [0.041, 0.035, 0.029], brass)
    }
  for (let j = 0; j < 8; j++)
    s.ball([1.12 + 0.22 * Math.sin(j), 1.29 + 0.22 * Math.cos(j), -3.03], [0.09, 0.22, 0.082], 0x648045, [
      0,
      0,
      -j,
    ])
  s.rod([1.12, 0.854, -3.03], [1.12, 1.18, -3.03], 0.106, ivory, 0.174)
  s.box([0, 1.4, -3.46], [3.8, .081, .082], 0xd3cbb8)
  s.box([0, 2.58, -3.43], [3.83, .26, .16], 0xc5bb9e)
  pendant(s, -0.22, -1.21)
  s.box([0, 0.203, -1.29], [3.77, 0.338, 2.52], 0xa7623b)
  const start = s.parts.length
  sitter(s, -0.95, -1.02, 1, 0x52625c)
  sitter(s, 0.95, -1.02, -1, 0x884f3c)
  sitter(s, -0.207, -1.839, 1, 0xbda173, false, true)
  s.box([0, 0.775, -1.26], [1.41, 0.072, 1.059], 0xca8643)
  for (const x of [-0.6, 0.6]) for (const z of [-0.85, -1.68]) s.box([x, 0.405, z], [0.08, 0.743, 0.08], walnut)
  for (const x of [-0.495, 0.496, 0.15]) {
    const z = x === 0.15 ? -1.59 : -1.06
    s.rod([x, 0.816, z], [x, 0.922, z], 0.062, ivory, 0.123, 18)
    s.ball([x, 0.919, z], [0.108, 0.041, 0.102], 0xfff9d3)
    s.rod([x - 0.158, 0.817, z + 0.183], [x - 0.158, 0.968, z + 0.183], 0.047, 0x6d9893)
  }
  for (const x of [-.46, .42]) {
    s.box([x, .817, -1.13], [.36, .009, .27], 0xaf9983)
    for (let i = 0; i < 2; i++)
      s.rod([x + .14 + i * .023, .824, -1.21], [x + .147 + i * .023, .824, -.991], .005, walnut)
  }
  for (const part of s.parts.slice(start)) part.translate(0, 0.326, 0.33)
  const dish = new Studio(s.low)
  dish.rod([0, 0, 0], [0, 0.037, 0], 0.184, ivory, 0.215, 26)
  for (let j = 0; j < 6; j++)
    dish.ball(
      [0.099 * Math.cos(j), 0.057, 0.094 * Math.sin(j)],
      [0.054, 0.043, 0.055],
      j % 2 ? 0xd34a2d : 0xeaaa26,
    )
  return { moving: dish.finish(), pivot: [0, 1.142, -0.96] as P }
}

function study(s: Studio) {
  shell(s, 2.53, 0x443344)
  for (const x of [-0.95, 0.95]) {
    for (let i = 0; i < 5; i++)
      s.rod(
        [x + i * 0.063 - 0.13, 0.1, -2.71],
        [x + i * 0.063 - 0.13, 2.69, -2.71],
        0.073,
        i % 2 ? 0x7e4034 : 0x96473c,
      )
  }
  s.box([0, 0.1, -1.7], [2.07, 0.023, 1.89], 0x9d4331)
  s.box([-0.33, 0.716, -1.51], [0.816, 0.88, 0.172], 0x20616a, [-0.15, 0, 0])
  s.box([-0.33, 0.426, -1.134], [0.8, 0.215, 0.743], 0x377379)
  for (const x of [-0.66, 0]) {
    s.box([x, 0.606, -1.127], [0.13, 0.246, 0.811], 0x225459)
    for (const z of [-0.879, -1.403]) s.rod([x, 0.098, z], [x, 0.349, z], 0.038, oak)
  }
  s.rod([0.62, 0.105, -1.25], [0.62, 0.58, -1.25], 0.054, brass)
  s.rod([0.62, 0.55, -1.25], [0.62, 0.613, -1.25], 0.32, walnut, 0.32, 22)
  s.rod([0.62, 0.61, -1.25], [0.62, 1.32, -1.25], 0.024, brass)
  s.rod([0.62, 1.076, -1.25], [0.62, 1.399, -1.25], 0.247, 0xffbc63, 0.142, 20)
  for (let i = 0; i < 3; i++)
    s.box([0.534, 0.637 + i * 0.049, -1.116], [0.24, 0.044, 0.181], palette[i], [0, 0.18 * i, 0])
  s.box([-0.27, 0.61, -1.105], [0.295, 0.037, 0.235], ivory, [0, 0.36, 0.22])
}
export function makeRoom(kind: Pane['kind'], low: boolean) {
  const s = new Studio(low, kind === 'family')
  const motion = kind === 'records' ? recordShop(s) : kind === 'family' ? home(s) : null
  if (kind === 'space') {
    study(s)
    for (const z of [-2.37, -.95])
      s.box([0, .116, z], [1.95, .009, .036], 0xc49f74)
    s.box([-.83, .568, -2.37], [.59, 1.1, .44], walnut)
    for (const y of [.515, .926]) {
      s.box([-.83, y, -2.37], [.55, .041, .423], oak)
      for (let i = 0; i < 6; i++)
        s.box([-.99 + i * .064, y + .12, -2.33], [.05, .175 + .012 * (i % 3), .247], palette[(i * 3 + 1) % 8])
    }
    for (const x of [-.57, -.10])
      s.ball([x, .80, -1.415], [.193, .329, .119], 0x335254, [-.17, 0, 0])
    s.ball([-.33, .535, -1.102], [.379, .097, .339], 0x496568)
    s.box([-.66, .737, -1.213], [.199, .024, .52], 0x938680)
    s.rod([.49, .615, -.998], [.49, .701, -.998], .036, ivory, .034, 16)
  }
  if (kind === 'sea') {
    for (const x of [-1.428, 1.428]) s.box([x, 1.51, -0.23], [0.064, 1.77, 0.52], 0xe6e4d3)
    s.box([0, 0.697, -0.234], [2.92, 0.051, 0.52], 0xf3dfb4)
    for (const x of [-1.43, 1.43])
      s.box([x, 1.5, -1.58], [.087, 1.84, 2.2], 0xaaa99d)
    s.box([0, .66, -1.56], [2.94, .079, 2.18], 0xc4baa6)
    s.box([0, 2.43, -1.56], [2.94, .084, 2.18], 0xaeb3ae)
    for (const x of [-1.04, -.36, .36, 1.04])
      s.box([x, .94, -.55], [.026, .48, .021], 0x766e63)
    s.box([0, 1.18, -.55], [2.87, .041, .043], 0x766e63)
    s.box([0, 2.412, -0.234], [2.92, 0.07, 0.52], 0xb0b1af)
  }
  const body = s.finish()
  return {
    body,
    motion,
    dispose() {
      body.dispose()
      motion?.moving.dispose()
    },
  }
}
