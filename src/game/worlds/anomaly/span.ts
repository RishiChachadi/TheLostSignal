import { rect } from './market'
import type { CollisionWorld } from '../../core/collision'
export const crossingSpawn = { id: 'crossing', x: 0, y: 0, z: -207, yaw: 0, pitch: 0.055 }
export const endZ = -503
export const dialReturn = { id: 'dial-return', x: .35, y: 0, z: endZ + 4.3, yaw: Math.PI, pitch: 0 }
export const canopyZ = -241
export const pierSeats = [-231, -248, -260, -353, -487]
export const terraces = [
  // near, far, left, right, in metres along the route
  [212, 265, -2.15, 4.85],
  [265, 335, -2.15, 2.85],
  [335, 350, -2.15, 9.85],
  [350, 370, -2.15, 4.85],
  [370, 385, -9.15, 4.85],
  [385, 475, -2.15, 2.85],
  [475, 503, -7.15, 7.85],
] as const
export const edges = terraces.flatMap(([a, b, l, r], i) => {
  const lines = [
    [l, -a, l, -b],
    [r, -a, r, -b],
  ]
  if (i) {
    const prior = terraces[i - 1]
    if (prior[2] !== l) lines.push([prior[2], -a, l, -a])
    if (prior[3] !== r) lines.push([prior[3], -a, r, -a])
  }
  return lines
})
export const spanCollision: CollisionWorld = {
  floors: terraces.map(([a, b, l, r]) => rect((l + r) / 2, -(a + b) / 2, r - l, b - a + 0.002)),
  obstacles: [
    ...edges.map(([x, z, u, v]) =>
      rect((x + u) / 2, (z + v) / 2, Math.abs(u - x) + 0.14, Math.abs(v - z) + 0.14),
    ),
    ...[-1, 1].map((s) => rect(1.35 + s * 2.84, -212, 1.32, 0.46)),
    ...Array.from({ length: 7 }, (_, i) => rect(2.5, canopyZ + 16.8 - i * 5.6, 0.396, 0.398)),
    ...pierSeats.map((z) => rect(3.45, z, 0.94, 2.55)),
    rect(3.12, -241, 1.27, 1.41),
    ...Array.from({ length: 5 }, (_, i) => rect(4.46, -217 - i * 10, 0.16, 0.16)),
    ...terraces.flatMap(([a, b, l]) =>
      Array.from({ length: b - a }, (_, i) => a + i)
        .filter((i) => i % 6 === 0)
        .map((i) => rect(l + 0.108, -i - 0.33, 0.23, 0.23)),
    ),
    rect(0.35, endZ, 15, 0.86),
    rect(0.35, endZ, 6.44, 1.36),
  ],
  ceilings: [{ ...rect(1.35, -212, 7, 0.46), bottomY: 3.06 }],
}
