import type { CollisionWorld } from '../../core/collision'

export const commercial = { id: 'commercial', x: -0.08, y: 0, z: -48.97, yaw: 0.197, pitch: 0.093 }
export const stationZ = -101
export const shops = [
  // West and east shopfronts run from the crossing to the shuttered station.
  [-1, -49, -55.35, 'records'],
  [-1, -55.35, -61.6, 'diner'],
  [-1, -61.6, -67, 'laundry'],
  [-1, -69.6, -77, 'books'],
  [-1, -77, -82.6, 'tiles'],
  [-1, -82.6, -89.5, 'cafe'],
  [-1, -89.5, -96, 'laundry'],
  [-1, -96, -101, 'tiles'],
  [1, -49, -53.7, 'tiles'],
  [1, -53.7, -62, 'food'],
  [1, -62, -70, 'cafe'],
  [1, -70, -78, 'tiles'],
  [1, -78, -85, 'books'],
  [1, -85, -94, 'laundry'],
  [1, -94, -101, 'cafe'],
] as const
export const lampPosts = [
  [1, -61.36],
  [-1, -71.54],
  [1, -83.29],
  [-1, -94.68],
] as const
export const marketLights = [
  [-3.32, 1.72, -53.1, 1, 0.53, 0.23, 2.4],
  [-2.84, 2.31, -59.9, 1, 0.44, 0.14, 3.4],
  [-3.34, 4.29, -58.2, 1, 0.75, 0.41, 3.2],
  [3.37, 4.38, -56.6, 0.41, 0.81, 1, 2.7],
  [3.01, 2.45, -57.83, 0.8, 0.95, 1, 4.2],
  [-7.69, 1.88, -68.3, 1, 0.65, 0.32, 2],
  [0, 3, -100, 0.64, 0.82, 1, 4.7],
  ...shops
    .filter((l) => l[1] < -61 && l[3] !== 'tiles')
    .map(([s, a, b]) => [s * 3, 2.47, (a + b) / 2, 1, 0.67, 0.38, 1.74]),
]
export function rect(x: number, z: number, w: number, d: number) {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }
}
export const stalls = [
  [1, -55.04, 0.91, 1.27],
  [-1, -60.5, 0.64, 1.22],
  [-1, -62.7, 0.7, 1.88],
  [1, -75.52, 0.7, 1.88],
  [-1, -56.02, 0.63, 0.58],
  [1, -56.34, 0.68, 0.69],
  [-1, -64.52, 0.63, 0.6],
  [-1, -73.49, 0.58, 0.9],
  [1, -67.54, 0.69, 0.77],
  [1, -91.18, 0.68, 0.76],
] as const
export const arcadePosts = [-70.32, -73.81, -77.65]
export const marketCollision: CollisionWorld = {
  floors: [
    rect(0, -72.5, 4.6, 57),
    rect(0, -46.5, 16, 5),
    ...[-1, 1].map((s) => ({ ...rect(s * 3.12, -75, 1.642, 52), topY: 0.08 })),
    { ...rect(-5.65, -68.3, 5.5, 2.6), topY: 0.08 },
  ],
  obstacles: [
    ...shops.map(([s, a, b]) => rect(s * 5.86, (a + b) / 2, 4.84, a - b)),
    ...[-1, 1].flatMap((s) => [
      rect(s * 8.1, -46.5, 0.2, 5),
      rect(s * 5.7, -43.8, 4.9, 0.4),
      rect(s * 2.12, -44, 0.17, 0.17),
    ]),
    ...[-67.049, -69.551].map((z) => rect(-5.96, z, 4.79, 0.173)),
    ...[-1, 1].map((s) => rect(5.84 * s, -48.86, 4.66, 0.37)),
    rect(0, stationZ - 0.1, 8, 0.2),
    rect(-8.44, -68.3, 0.36, 2.6),
    ...arcadePosts.map((z) => rect(2.49, z, 0.13, 0.13)),
    ...stalls.map(([s, z, w, d]) => rect(3.03 * s, z, w, d)),
  ],
  ceilings: [{ ...rect(3, -73.99, 1.39, 8), bottomY: 2.68 }],
}
