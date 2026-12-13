import { spanCollision } from './span'
import { CrossingRoute } from './gravity'
import { rect, stationZ } from './market'
import type { CollisionWorld } from '../../core/collision'
export const railway = new CrossingRoute(-154, 19)
export const terminus = -212
export const station = { id: 'station', x: 0, y: 0, z: -97, yaw: 0, pitch: 0.04 }
export const gateXs = [-2.32, -0.78, 0.78, 2.32]
export const benches = [-121, -134, -145, -194, -206]
export const columns = Array.from({ length: 7 }, (_, i) => -116 - i * 5.6)
export const posts = Array.from({ length: 13 }, (_, i) => -114 - 8 * i)
export const lightsZ = Array.from({ length: 6 }, (_, i) => -118.8 - 5.6 * i)
export const boardZ = -201
export const plates = [
  ['station', 0, 3.4, -100.748, 0, 5.78, 0.74],
  ['gate', 0, 2.61, -105.3, 0, 3.73, 0.58],
  ['station', -10.81, 2.55, -126, 1, 2.64, 0.89],
  ['station', 3.67, 2.64, -134, 0, 2.1, 0.79],
  ['clock', 2.5, 2.209, -121.36, 0, 0.698, 0.698],
  ['clock', -11.98, 2.194, -132.8, 1, 0.67, 0.67],
  ['board', 1.27, 2.737, -131, 0, 2.27, 0.621],
  ['board', 1.34, 2.73, -145, 0, 2.33, 0.631],
  ['station', -11, 2.68, -142, 1, 2.64, 0.89],
  ['lost', 3.507, 1.74, boardZ, -1, 3.23, 1.096],
] as const
export const stationCollision: CollisionWorld = {
  floors: [...spanCollision.floors, rect(0, -106.5, 5.6, 11.02), rect(1.35, -162, 7, 100)],
  obstacles: [
    ...[-1, 1].flatMap((s) => [rect(s * 4.4, stationZ, 3.2, 0.3), rect(s * 2.93, -106.5, 0.26, 11)]),
    rect(-2.5, -112, 0.94, 0.22),
    rect(3.85, -112, 2.1, 0.22),
    ...gateXs.map((x) => rect(x, -106, 0.34, 1.64)),
    ...[-2.06, 4.76].map((x) => rect(x, -162, 0.16, 100)),
    ...columns.map((z) => rect(2.5, z, 0.38, 0.38)),
    ...benches.map((z) => rect(3.45, z, 0.91, 2.55)),
    rect(3.07, -128, 1.14, 1.33),
    rect(3.65, boardZ, 0.52, 3.54),
    ...posts.map((z) => rect(4.38, z, 0.36, 0.4)),
    ...spanCollision.obstacles,
  ],
  ceilings: [
    ...(spanCollision.ceilings ?? []),
    ...plates.flatMap(([, x, y, z, r, w, h]) =>
      r === 0 && z < -101 ? [{ ...rect(x, z - 0.096, w + 0.086, 0.19), bottomY: y - h / 2 - 0.046 }] : [],
    ),
    { ...rect(0, -106.5, 5.6, 11), bottomY: 2.93 },
    { ...rect(1.35, -133, 7, 37), bottomY: 2.62 },
  ],
}
