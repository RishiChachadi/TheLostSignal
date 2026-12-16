import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { Triplet } from '../receiver/layout'
import { dialX, endX, hallRibs, hallX, hallZ } from './horizon'
import { brass, bronze, createKit, dark, ivory, limestone, silver, type Kit } from './structure'
import { band, connector, panel } from './kit'
import { ribs, tau, zero, type Workshop } from './masonry'
import { engravings } from './engravings'

function colonnade(k: Kit, side: number) {
  const middle = hallX - 20
  const z = hallZ + side * 11.45
  for (const [y, h, reach, color] of [
    [0.31, 0.38, 0.34, limestone],
    [0.57, 0.08, 0.24, bronze],
    [4.24, 0.32, 1.9, limestone],
    [4.46, 0.13, 2.04, ivory],
    [4.59, 0.09, 2.06, brass],
    [4.71, 0.17, 1.92, ivory],
    [10.92, 0.26, 1.44, limestone],
    [11.09, 0.076, 1.48, brass],
  ] as const)
    k.stone.box([middle, y, z - (side * reach) / 2], [39.34, h, reach], color)
  k.glow.box([middle, 4.05, z - side * 1.58], [39.22, 0.084, 0.16], '#ffdcab')
  k.trim.box([middle, 5.72, z - side * 1.85], [39.26, 0.077, 0.078], brass)
  for (let i = 0; i < 40; i++) k.trim.box([endX + 0.44 + i, 5.21, z - side * 1.85], [0.04, 1.013, 0.04], bronze)
  for (let i = 0; i <= 8; i++) {
    const x = endX + i * 5
    if (i > 0 && i < 8) {
      k.stone.chamferBox([x, 7.4, z - side * 0.65], [0.57, 5.3, 1.42], 0.066, ivory)
      k.stone.box([x, 2.1, z - side * 0.29], [0.43, 4.2, 0.6], limestone)
    }
    if (i === 8) break
    const axis = x + 2.5
    k.panel.box([axis, 7.72, z], [4.99, 6.14, 0.14], '#696765')
    k.stone.chamferBox([axis, 2.21, z - side * 0.08], [4.36, 3.45, 0.18], 0.058, '#c8c1b6')
    for (const [r, w, d, color] of [
      [2.18, 0.31, 1.27, ivory],
      [2.09, 0.085, 1.21, bronze],
      [1.76, 0.11, 0.34, limestone],
      [1.58, 0.061, 0.25, brass],
    ] as const) {
      band(
        k.stone,
        (t, u, v) => [
          axis + (r + u * w) * Math.cos(t * Math.PI),
          7.64 + (r + u * w) * Math.sin(t * Math.PI),
          z - side * (0.07 + d * v),
        ],
        28,
        color,
      )
      for (const edge of [-1, 1])
        k.stone.box([axis + edge * (r + w * 0.5), 6.24, z - side * (0.06 + d * 0.5)], [w, 2.81, d], color)
    }
    k.stone.add(
      panel(
        (u, v) => [
          axis + 2.49 * Math.cos(u * Math.PI),
          7.64 + 2.49 * Math.sin(u * Math.PI) + (3.21 - 2.49 * Math.sin(u * Math.PI)) * v,
          z - side * 1.31,
        ],
        28,
        1,
      ),
      zero,
      ivory,
    )
    k.glow.box([axis, 4.044, z - side * 1.02], [0.69, 0.064, 0.26], '#ffe8c6')
  }
}

export function sanctuary(shop: Workshop) {
  const root = new Group()
  const k = createKit()
  const floor = panel((u, v) => [hallX - 40 * (1 - v), 0, hallZ + 24 * (u - 0.5)], 1, 1)
  shop.floor(root, floor, engravings(shop.low, true))
  const placements = hallRibs.map((x) =>
    new Matrix4()
      .makeRotationY(Math.PI / 2)
      .scale(new Vector3(1.27, 1.27, 1.28))
      .setPosition(x, 0, hallZ),
  )
  ribs(shop, root, placements, true)
  for (const side of [-1, 1]) colonnade(k, side)
  // Daylight diffusers above the tall arcades. Recessed reveals connect the crown of every rib.
  const vault = (x: number, a: number, r: number): Triplet => [
    x,
    10.87 + (5.47 + r) * Math.cos(a),
    hallZ + (10.5 + r) * Math.sin(a),
  ]
  for (let i = 0; i < 10; i++) {
    const x = endX + i * 4
    const pane = panel((t, u) => vault(x + 4 * u, Math.PI * (t - 0.5), 0.04), 48, 1)
    k.glow.add(pane, zero, '#fff9ed')
    band(k.stone, (t, u, v) => vault(x + 0.09 * u, Math.PI * (t - 0.5), -0.16 * v), 48, ivory)
  }
  for (const side of [-1, 1])
    for (const a of [0.63, 1.03, 1.42]) {
      band(k.stone, (t, u, v) => vault(endX + t * 40, side * (a + 0.012 * u), -0.15 * v), 1, limestone)
    }
  for (const x of hallRibs) {
    band(k.stone, (t, u, v) => vault(x + 1.08 * (u - 0.5), Math.PI * (t - 0.5), -0.48 * v), 52, ivory)
    for (const side of [-1, 1]) {
      band(
        k.stone,
        (t, u, v) => [
          x + (v - 0.5) * 0.88,
          8.12 + 7.3 * t,
          hallZ + side * (7.04 - 3.27 * t * t + u * (2.89 - 0.83 * t)),
        ],
        30,
        ivory,
      )
    }
  }
  // Black absorber with nested stone returns. No sky, lighting or texture on its face.
  k.stone.chamferBox([endX + 0.51, 0.084, hallZ], [1.05, 0.168, 16], 0.046, limestone)
  k.trim.box([endX + 1.04, 0.061, hallZ], [0.018, 0.052, 16], bronze)
  const hole = shop.add(
    root,
    new CircleGeometry(6.46, shop.n * 2),
    new MeshBasicMaterial({ color: 0, toneMapped: false }),
  )
  hole.rotation.y = Math.PI / 2
  hole.position.set(endX + 0.025, 6.51, hallZ)
  for (const [r, w, d, color] of [
    [6.45, 0.27, 0.26, '#383738'],
    [6.72, 0.11, 0.36, '#73716d'],
    [6.83, 0.68, 0.54, '#87847f'],
    [7.51, 0.12, 0.67, limestone],
    [7.63, 0.44, 0.81, '#a39e97'],
    [8.07, 0.08, 0.87, bronze],
    [8.15, 0.77, 1.14, ivory],
    [8.92, 0.18, 1.18, limestone],
    [9.1, 0.76, 0.76, '#b9b7ae'],
  ] as const)
    band(
      k.stone,
      (t, u, v) => [endX + d * v, 6.51 + (r + u * w) * Math.sin(t * tau), hallZ + (r + u * w) * Math.cos(t * tau)],
      shop.n,
      color,
    )
  for (const [r, color] of [
    [2.76, bronze],
    [2.99, ivory],
    [3.31, brass],
    [3.63, limestone],
    [4.04, ivory],
  ] as const) {
    band(
      k.stone,
      (t, u, v) => [
        hallX - 0.59 - 0.21 * v,
        3.07 + (r + 0.23 * u) * Math.sin(t * Math.PI),
        hallZ + (r + 0.23 * u) * Math.cos(t * Math.PI),
      ],
      40,
      color,
    )
    for (const side of [-1, 1])
      k.stone.box([hallX - 0.695, 1.54, hallZ + side * (r + 0.115)], [0.21, 3.08, 0.23], color)
  }
  shop.finish(root, k)
  return root
}

export function transitInstrument(shop: Workshop, root: Group) {
  const base = new Group(),
    pivot = new Group()
  root.add(base)
  base.position.set(dialX, 0, hallZ)
  base.rotation.y = Math.PI / 2
  base.add(pivot)
  pivot.position.y = 1.91
  const k = createKit()
  const gold = '#e9be75'
  const count = shop.low ? 40 : 80
  for (const [y, h, r, top, color, material] of [
    [0.042, 0.084, 1.82, 1.78, bronze, k.trim],
    [0.117, 0.068, 1.76, 1.71, limestone, k.stone],
    [0.19, 0.09, 1.58, 1.56, ivory, k.stone],
    [0.25, 0.03, 1.54, 1.54, brass, k.trim],
    [0.31, 0.09, 1.45, 1.41, ivory, k.stone],
    [0.365, 0.02, 1.37, 1.37, bronze, k.trim],
    [0.394, 0.04, 1.34, 1.34, ivory, k.stone],
    [0.451, 0.08, 0.63, 0.58, bronze, k.trim],
    [0.51, 0.04, 0.56, 0.56, gold, k.trim],
    [0.555, 0.055, 0.5, 0.45, dark, k.panel],
    [0.8, 0.45, 0.124, 0.093, brass, k.trim],
    [1.06, 0.09, 0.23, 0.22, gold, k.trim],
    [1.155, 0.11, 0.14, 0.14, bronze, k.trim],
  ] as const)
    material.add(new CylinderGeometry(top, r, h, count), [0, y, 0], color)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    band(
      k.trim,
      (t, u, v) => {
        const r = 0.155 + 0.27 * (1 - t) ** 3 + 0.064 * u
        const b = a + 0.32 * (v - 0.5)
        return [r * Math.cos(b), 0.58 + 0.46 * t, r * Math.sin(b)]
      },
      10,
      gold,
    )
    k.trim.add(
      new CylinderGeometry(0.034, 0.036, 0.046, 10),
      [0.528 * Math.cos(a), 0.54, 0.528 * Math.sin(a)],
      silver,
    )
  }
  for (const side of [-1, 1]) {
    connector(k.trim, [0, 1.1, 0], [0.61 * side, 1.38, 0], 0.068, 0.067, bronze)
    connector(k.trim, [0.61 * side, 1.38, 0], [0.76 * side, 1.91, 0], 0.066, 0.061, gold)
    for (const [d, r, color] of [
      [0.76, 0.105, bronze],
      [0.83, 0.08, gold],
      [0.9, 0.061, silver],
    ] as const)
      k.trim.add(new CylinderGeometry(r, r, 0.079, 24), [d * side, 1.91, 0], color, [0, 0, Math.PI / 2])
    for (let i = 0; i < 16; i++) {
      const angle = (i * tau) / 16
      k.trim.box(
        [0.83 * side, 1.91 + 0.08 * Math.cos(angle), 0.08 * Math.sin(angle)],
        [0.068, 0.011, 0.011],
        bronze,
        [angle, 0, 0],
      )
    }
  }
  k.trim.add(new TorusGeometry(0.712, 0.035, 10, count), [0, 1.91, 0], brass)
  shop.finish(base, k)
  const m = createKit()
  for (const [r, d, a, b, c, color] of [
    [0.647, 0.022, 0.27, 0, 0, gold],
    [0.602, 0.031, 1.15, 0.28, 0.52, brass],
    [0.553, 0.016, -0.32, 1.24, 0.22, gold],
    [0.44, 0.019, 0.24, -0.71, 0.64, bronze],
    [0.331, 0.014, 0.84, -0.11, 0.31, gold],
  ] as const)
    m.trim.add(new TorusGeometry(r, d, 9, count), zero, color, [a, b, c])
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120
    m.trim.box(
      [0.68 * Math.cos(a), 0.68 * Math.sin(a), 0],
      [i % 5 ? 0.037 : 0.091, i % 5 ? 0.009 : 0.016, 0.011],
      i % 5 ? brass : gold,
      [0, 0, a],
    )
  }
  // Inclined transit telescope with a dark field stop and a flared objective.
  const tilt = 0.53
  for (const [d, h, r, color] of [
    [0, 1.56, 0.073, '#bd8c43'],
    [-0.78, 0.21, 0.046, bronze],
    [-0.9, 0.073, 0.063, gold],
    [0, 0.27, 0.146, dark],
    [0.16, 0.046, 0.158, gold],
    [-0.16, 0.046, 0.158, gold],
    [0.68, 0.44, 0.103, brass],
    [0.87, 0.145, 0.142, gold],
    [0.947, 0.02, 0.126, dark],
    [0.962, 0.014, 0.093, '#467586'],
    [0.49, 0.03, 0.123, bronze],
    [-0.5, 0.05, 0.088, gold],
  ] as const)
    m.trim.add(new CylinderGeometry(r, r, h, 28), [d * Math.cos(tilt), d * Math.sin(tilt), 0], color, [
      0,
      0,
      tilt - Math.PI / 2,
    ])
  for (const side of [-1, 1]) {
    m.trim.add(new TorusGeometry(0.108, 0.019, 10, 28), [0, 0, 0.133 * side], gold)
    m.panel.add(new SphereGeometry(0.097, 20, 12), [0, 0, 0.116 * side], '#22404b')
    m.glow.add(new SphereGeometry(0.023, 12, 8), [0, 0, 0.206 * side], '#fff0be')
  }
  shop.finish(pivot, m)
  return pivot
}
