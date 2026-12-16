import { CylinderGeometry, Group, SphereGeometry } from 'three'
import { band, panel } from './kit'
import { brass, bronze, createKit, ivory, limestone, silver } from './structure'
import { eastDoor, endX, hallX, hallZ, shell } from './horizon'
import { openRooms } from './labs'
import { tau, zero, type Workshop } from './masonry'
import type { Triplet } from '../receiver/layout'

// Only the envelope is needed beyond the sightline down the short east passage.
export function exterior(shop: Workshop) {
  const k = createKit()
  const root = new Group()
  const n = shop.low ? 32 : 56
  function dome(x: number, z: number, y: number, r: number) {
    k.stone.add(new SphereGeometry(r, n, 12, 0, tau, 0, Math.PI / 2), [x, y, z], ivory, [0, 0, 0], [1, 0.68, 1])
    for (const [dy, extra, h, color] of [
      [-0.5, 0.2, 0.85, limestone],
      [0, 0.28, 0.16, brass],
      [0.15, 0.15, 0.13, ivory],
    ] as const)
      k.trim.add(new CylinderGeometry(r + extra, r + extra, h, n), [x, y + dy, z], color)
    for (let i = 0; i < 12; i++)
      band(
        k.stone,
        (u, v, w) => {
          const a = (i * tau) / 12 + 0.035 * v,
            b = (u * Math.PI) / 2
          return [
            x + (r + 0.15 * w) * Math.cos(a) * Math.cos(b),
            y + (0.68 * r + 0.11 * w) * Math.sin(b),
            z + (r + 0.15 * w) * Math.sin(a) * Math.cos(b),
          ]
        },
        14,
        limestone,
      )
    k.trim.add(new CylinderGeometry(0.52, 0.8, 0.42, 16), [x, y + 0.68 * r, z], bronze)
  }
  k.panel.box([0, -1.63, -0.6], [23.8, 3.15, 30.8], '#63656a')
  k.stone.box([0, -0.45, -0.42], [24.3, 0.49, 31.4], ivory)
  k.stone.box([-21, -1.16, -2.7], [22.5, 2.31, 39.2], limestone)
  for (const r of openRooms) {
    const h = r.id === 'quantum' ? 7 : 9.8
    const z = r.side ? -13.75 : r.z
    const span = r.side ? 15.5 : r.half * 2
    k.stone.box([-23, h / 2, z], [17.6, h, span], limestone)
    k.stone.box([-23, h, z], [18.3, 0.5, span + 0.45], ivory)
    k.panel.box([-13, h * 0.39, r.door], [4, h * 0.78, 5.2], '#77726b')
    dome(-23, z, h + 0.6, span * 0.454)
  }
  // Bowed window and cradle around the outer face of the inhabited hall.
  const face = (t: number, d: number, y: number): Triplet => [
    11.4 + 2.15 * Math.sin(t * Math.PI) + d,
    y,
    14.45 - 28.8 * t,
  ]
  for (const [h, d, w, color] of [
    [4.88, 1.14, 0.54, ivory],
    [4.52, 0.86, 0.19, bronze],
    [5.25, 1.18, 0.14, brass],
    [9.44, 0.37, 0.66, ivory],
    [9.01, 0.16, 0.16, bronze],
    [10, 0.13, 0.47, limestone],
  ] as const)
    band(k.stone, (t, u, v) => face(t, -4 + u * (4 + d), h + v * w), n, color)
  k.panel.add(
    panel((u, v) => face(u, -0.08 + 0.34 * Math.sin(Math.PI * v), 5.38 + 3.68 * v), n, 12),
    zero,
    '#425161',
  )
  for (let i = 0; i <= 24; i++) {
    band(
      k.trim,
      (t, u, v) => face((i + 0.085 * u) / 24, 0.34 * Math.sin(Math.PI * t) + 0.09 * v, 5.38 + 3.68 * t),
      10,
      silver,
    )
    if (i < 24) {
      k.glow.add(
        panel((u, v) => face((i + 0.1 + 0.84 * u) / 24, 0.06, 5.58 + 0.12 * v), 2, 1),
        zero,
        '#e7be89',
      )
      k.trim.box(face(i / 24, 1, 5.79), [0.07, 1, 0.07], brass)
    }
  }
  for (const [y, d] of [
    [6.28, 1],
    [7.65, 0.36],
    [8.84, 0.1],
  ])
    band(k.trim, (t, u, v) => face(t, d + 0.07 * v, y + 0.065 * u), n, brass)
  for (const z of [-13.4, -8.5, 1.1, 7.6, 13.8]) {
    band(k.stone, (t, u, v) => [11.36 + u * (0.68 + 2.21 * t ** 3), 4.9 * t, z + v * 0.67], 10, ivory)
    k.glow.box([11.69, 3.4, z - 1.15], [0.06, 0.12, 1.22], '#f5c78c')
  }
  // A second skin follows the existing barrel rather than intersecting its glass.
  band(
    k.stone,
    (t, u, v) => [
      (11.59 + u * 0.24) * Math.cos(t * Math.PI),
      3.86 + (11.59 + u * 0.24) * Math.sin(t * Math.PI),
      -14.31 + 28.9 * v,
    ],
    n,
    ivory,
  )
  for (const z of [-14, -8, -2, 4, 10, 14])
    band(
      k.trim,
      (t, u, v) => [
        (11.8 + u * 0.24) * Math.cos(t * Math.PI),
        3.86 + (11.8 + u * 0.24) * Math.sin(t * Math.PI),
        z + 0.33 * v,
      ],
      n,
      silver,
    )
  dome(2, -1, 14.26, 6.85)
  for (const z of [-10, 8]) dome(5, z, 11.8, 4.14)
  for (const z of [-11.1, 4.76, 10.5]) {
    for (const [r, w, d, batch, color] of [
      [1.73, 0.25, 0.21, k.stone, ivory],
      [1.63, 0.08, 0.13, k.trim, brass],
      [1.45, 0.16, 0.11, k.panel, bronze],
      [0.63, 0.05, 0.13, k.trim, brass],
    ] as const) {
      band(
        batch,
        (t, u, v) => [11.66 + d * v, 2.11 + (r + w * u) * Math.sin(t * tau), z + (r + w * u) * Math.cos(t * tau)],
        32,
        color,
      )
    }
  }
  // Curved floor under the actual panoramic sill.
  band(
    k.stone,
    (t, u, v) => [(t - 0.5) * 23.6, -1.86 + 1.82 * u, -13.62 - v * (5.14 - 0.019 * ((t - 0.5) * 23.6) ** 2)],
    40,
    limestone,
  )
  k.stone.box([13.8, -0.41, eastDoor], [5, 0.45, 4.36], limestone)
  shop.finish(root, k)
  return root
}

export function sanctuaryShell(shop: Workshop) {
  const root = new Group()
  const k = createKit()
  const centre = (hallX + endX) / 2
  for (const [p, size] of shell.slice(1)) k.stone.box(p, size, '#c8c3b9')
  k.stone.box([centre, -0.67, hallZ], [41, 1.31, 24.8], limestone)
  k.stone.box([centre, 17, hallZ], [41, 0.54, 24.8], ivory)
  for (const x of [endX, hallX - 30, hallX - 20, hallX - 10, hallX - 0.1]) {
    band(
      k.stone,
      (t, u, v) => [
        x + 0.42 * v,
        17 + (4 + 0.38 * u) * Math.sin(t * Math.PI),
        hallZ + (12 + 0.43 * u) * Math.cos(t * Math.PI),
      ],
      32,
      ivory,
    )
    for (const side of [-1, 1]) k.stone.box([x, 8.4, hallZ + side * 12], [0.79, 17, 0.81], limestone)
  }
  k.stone.add(
    panel((u, v) => [endX + 40 * v, 17 + 4 * Math.sin(u * Math.PI), hallZ + 12 * Math.cos(u * Math.PI)], 32, 1),
    zero,
    limestone,
  )
  for (const x of [endX, hallX])
    k.stone.add(
      panel((u, v) => [x, 17 + 4 * v * Math.sin(u * Math.PI), hallZ + 12 * Math.cos(u * Math.PI)], 32, 1),
      zero,
      ivory,
    )
  for (const [r, w, d, color] of [
    [2.76, 0.38, 0.46, ivory],
    [3.19, 0.11, 0.39, brass],
    [3.42, 0.84, 0.32, limestone],
    [4.38, 0.11, 0.35, bronze],
    [4.53, 0.63, 0.41, ivory],
    [5.26, 0.22, 0.21, brass],
    [5.61, 0.53, 0.16, ivory],
    [6.24, 1.24, 0.08, limestone],
    [7.57, 0.19, 0.14, brass],
    [7.92, 0.51, 0.33, ivory],
  ] as const) {
    band(
      k.stone,
      (t, u, v) => [
        hallX + d * v,
        3.06 + (r + w * u) * Math.sin(Math.PI * t),
        hallZ + (r + w * u) * Math.cos(Math.PI * t),
      ],
      48,
      color,
    )
    for (const side of [-1, 1])
      k.stone.box([hallX + d / 2, 1.53, hallZ + side * (r + w * 0.5)], [d, 3.06, w], color)
  }
  for (const side of [-1, 1]) {
    for (const y of [1.2, 4.8, 10.9, 15.8]) {
      k.stone.box([centre, y, hallZ + side * 12.13], [40, 0.46, 0.61], ivory)
      k.trim.box([centre, y - 0.24, hallZ + side * 12.22], [40, 0.09, 0.56], bronze)
    }
    for (let j = 0; j < 4; j++) {
      const x = endX + 5 + 10 * j
      k.panel.box([x, 7.85, hallZ + side * 12.13], [9.33, 5.75, 0.09], '#43505b')
      for (let i = -3; i <= 3; i++)
        k.trim.box([x + i * 1.16, 7.85, hallZ + side * 12.24], [0.07, 5.8, 0.14], brass)
      k.glow.box([x, 5.1, hallZ + side * 12.22], [9.24, 0.095, 0.12], '#ffce8f')
      for (const r of [3.7, 4.16])
        band(
          k.stone,
          (t, u, v) => [
            x + (r + 0.31 * u) * Math.cos(t * Math.PI),
            11 + (r + 0.31 * u) * Math.sin(t * Math.PI),
            hallZ + side * (12.11 + 0.24 * v),
          ],
          24,
          ivory,
        )
    }
  }
  for (const side of [-1, 1])
    for (const z of [9, 10, 11]) k.glow.box([hallX + 0.02, 8, hallZ + side * z], [0.05, 13, 0.09], '#fff1cf')
  shop.finish(root, k)
  return root
}
