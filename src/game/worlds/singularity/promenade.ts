import { CylinderGeometry, Group, Matrix4, TorusGeometry, Vector3 } from 'three'
import { arches, bearing, benchS, eastDoor, length, scopes, vestibule, walk, width } from './horizon'
import { band, connector, panel } from './kit'
import { brass, bronze, dark, ivory, limestone, silver, createKit } from './structure'
import { ribs, type Workshop } from './masonry'
import { engravings } from './engravings'
import type { Triplet } from '../receiver/layout'

export function promenade(shop: Workshop) {
  const root = new Group()
  const k = createKit()
  for (const [p, size] of vestibule) k.stone.box(p, size, limestone)
  k.stone.box([13.7, -0.2, eastDoor], [4.6, 0.4, 3.45], ivory)
  k.stone.box([13.7, 3.29, eastDoor], [4.6, 0.3, 3.62], limestone)
  for (const side of [-1, 1]) k.trim.box([13.7, 0.007, eastDoor + side * 1.21], [4.6, 0.012, 0.05], brass)
  for (const x of [11.5, 12.9, 14.3, 15.87]) {
    for (const side of [-1, 1]) {
      k.stone.box([x, 0.8, eastDoor + side * 1.55], [0.23, 1.6, 0.24], ivory)
    }
    for (const [r, w, depth, batch, color] of [
      [1.43, 0.26, 0.23, k.stone, ivory],
      [1.41, 0.023, 0.06, k.glow, '#ffe5bd'],
    ] as const)
      band(
        batch,
        (t, u, v) => [
          x + (v - 0.5) * depth,
          1.58 + (r + w * u) * Math.sin(t * Math.PI),
          eastDoor + (r + w * u) * Math.cos(t * Math.PI),
        ],
        32,
        color,
      )
  }
  const count = 216
  const floor = panel((u, v) => walk(v * length, (2 * u - 1) * width(v * length)), 6, count)
  const uv = floor.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + ((uv.getX(i) - 0.5) * width(uv.getY(i) * length)) / 5, 1 - uv.getY(i))
  shop.floor(root, floor, engravings(shop.low))
  band(
    k.stone,
    (t, u, v) => walk(length * t, (2 * u - 1) * (width(length * t) + 0.14), -0.018 - 0.56 * v),
    count,
    limestone,
  )
  band(
    k.panel,
    (t, u, v) => walk(length * t, (2 * u - 1) * (width(length * t) - 0.13), -0.55 - 0.54 * v),
    count,
    '#48494b',
  )
  for (const side of [-1, 1]) {
    for (const [y, w, h, color, batch] of [
      [-0.13, 0.33, 0.29, ivory, k.stone],
      [0.15, 0.08, 0.039, bronze, k.trim],
      [0.54, 0.026, 0.026, silver, k.trim],
      [1.035, 0.082, 0.061, '#e0bd86', k.trim],
      [-0.37, 0.31, 0.07, bronze, k.trim],
    ] as const)
      band(
        batch,
        (t, u, v) => walk(length * t, side * (width(length * t) + (u - 0.5) * w), y + v * h),
        count,
        color,
      )
    for (let i = 0; i <= 80; i++) {
      const s = (length * i) / 80
      const edge = side * width(s)
      const rot: Triplet = [0, bearing(s), 0]
      k.trim.box(walk(s, edge, 0.564), [0.053, 0.99, 0.047], brass, rot)
      k.trim.box(walk(s, edge, 0.195), [0.102, 0.183, 0.091], bronze, rot)
      if (!(i % 2)) {
        const l = edge - side * 0.39
        k.trim.box(walk(s, l, 0.008), [0.28, 0.015, 0.11], bronze, rot)
        k.glow.box(walk(s, l, 0.018), [0.21, 0.01, 0.075], i % 4 ? '#b8e6ff' : '#ffe5b7', rot)
      }
    }
  }
  const placements = arches.map((s, i) => {
    const scale = [1, 1.09, 1.09, 0.97, 1.07, 1.13, 1.04, 0.99, 1.08, 1.04, 1, 0.96][i]
    const rot = bearing(s) - Math.PI / 2
    k.stone.chamferBox(walk(s, 0, -0.55), [16.5 * scale, 0.92, 1.25], 0.1, limestone, [0, rot, 0])
    for (const side of [-1, 1]) {
      connector(k.stone, walk(s, side * 2, -1.7), walk(s, side * 7.94 * scale, -0.74), 0.45, 0.48, limestone)
      k.trim.box(walk(s, side * 6.52 * scale, -0.05), [3.67 * scale, 0.109, 1], bronze, [0, rot, 0])
    }
    return new Matrix4()
      .makeRotationY(rot)
      .scale(new Vector3(scale, scale, 1))
      .setPosition(...walk(s))
  })
  ribs(shop, root, placements)
  const rot: Triplet = [0, bearing(benchS), 0]
  k.stone.chamferBox(walk(benchS, -2.65, 0.438), [2.36, 0.16, 0.72], 0.06, ivory, rot)
  k.trim.box(walk(benchS, -2.65, 0.34), [2.18, 0.052, 0.61], bronze, rot)
  k.panel.chamferBox(walk(benchS, -2.65, 0.536), [2.22, 0.079, 0.62], 0.038, '#795e49', rot)
  for (const d of [-0.91, 0.91])
    k.stone.chamferBox(walk(benchS + d, -2.65, 0.17), [0.25, 0.34, 0.66], 0.04, limestone, rot)
  for (const [s, l] of scopes) {
    for (const [h, r, top, d, color, batch] of [
      [0.07, 0.46, 0.4, 0.14, limestone, k.stone],
      [0.17, 0.39, 0.39, 0.06, bronze, k.trim],
      [0.52, 0.34, 0.19, 0.65, ivory, k.stone],
      [0.86, 0.27, 0.27, 0.07, brass, k.trim],
      [1, 0.11, 0.11, 0.29, bronze, k.trim],
      [1.14, 0.16, 0.13, 0.06, brass, k.trim],
    ] as const)
      batch.add(new CylinderGeometry(top, r, d, 24), walk(s, l, h), color)
    const [x, , z] = walk(s, l)
    // The last index has crossed the blank part of its arc. The laboratories never read these dials.
    const side = l > 0 ? -1 : 1
    const dial = (a: number, r: number): Triplet => [x + side * 0.19, 1.19 + r * Math.cos(a), z + r * Math.sin(a)]
    k.panel.add(new CylinderGeometry(0.17, 0.17, 0.047, 40), [x + side * 0.16, 1.19, z], dark, [0, 0, Math.PI / 2])
    k.trim.add(new TorusGeometry(0.17, 0.018, 6, 40), dial(0, 0), brass, [0, Math.PI / 2, 0])
    for (let i = -14; i <= 14; i++) {
      const a = i * 0.137
      connector(k.trim, dial(a, 0.15), dial(a, i % 5 ? 0.128 : 0.099), 0.008, 0.008, ivory)
    }
    connector(k.glow, dial(0, 0), dial(s > 100 ? 2.56 : 0.92, 0.134), 0.011, 0.011, '#ffcc84')
    const angle = 0.46
    const tube = (d: number): Triplet => [x, 1.39 + d * Math.sin(angle), z - d * Math.cos(angle)]
    k.trim.add(new TorusGeometry(0.26, 0.021, 6, 36), tube(0), brass, [0, Math.PI / 2, 0])
    for (const [d, r, h, color] of [
      [0, 0.086, 0.86, '#ca9f61'],
      [-0.49, 0.053, 0.17, bronze],
      [0.4, 0.124, 0.18, brass],
      [0.495, 0.095, 0.017, dark],
      [-0.57, 0.071, 0.055, brass],
      [-0.3, 0.094, 0.051, bronze],
      [0.19, 0.095, 0.036, bronze],
    ] as const)
      k.trim.add(new CylinderGeometry(r, r, h, 18), tube(d), color, [angle - Math.PI / 2, 0, 0])
  }
  shop.finish(root, k)
  return root
}
