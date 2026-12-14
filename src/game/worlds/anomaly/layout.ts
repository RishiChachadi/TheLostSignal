import { passage } from './arrivalLayout'
import {crossingSpawn} from './span'
import { station, stationCollision } from './stationLayout'
import { lampPosts, commercial, marketCollision, marketLights } from './market'
import type { CollisionWorld } from '../../core/collision'
import { DEFAULT_MOVEMENT_CONFIG, worldMetadataRegistry } from '../registry'

export const hero = { id: 'residential', x: 0, y: 0, z: 0.89, yaw: -0.018, pitch: 0.103 }
export const street = {
  id: 'anomaly',
  code: 'WORLD 03',
  name: 'The Anomaly',
  movement: DEFAULT_MOVEMENT_CONFIG,
  defaultSpawnId: hero.id,
  spawns: { residential: hero, commercial, station, crossing:crossingSpawn },
  environment: worldMetadataRegistry.anomaly.environment,
  connections: [],
}
export const lots = [
  // side, south edge, north edge, type, entrance centre, wall setback
  [-1, 1, -8.6, 0, -3.68, 3.44],
  [1, 1, -9, 1, -4.86, 3.56],
  [-1, -8.6, -16, 2, -12, 3.88],
  [1, -9, -16, 3, -13.5, 3.64],
  [-1, -18, -26, 3, -21.45, 3.3],
  [1, -16, -23, 0, -19.45, 3.49],
  [-1, -26, -34, 1, -30.3, 3.63],
  [1, -25, -34, 2, -30.86, 3.7],
  [-1, -34, -44, 2, -39.8, 3.45],
  [1, -34, -44, 3, -40, 3.52],
  [-1, 9, 1, 3, 4.6, 3.68],
  [1, 9, 1, 0, 4.8, 3.4],
] as const
export const poles = [[-1, -9], [1, -17.22], [-1, -27.1], [1, -37.8], [-1, -43.41], ...lampPosts] as const
export const bikes = [
  [-1, -6.45],
  [1, -32.97],
  [-1, -36.3],
] as const
export const machineZ = -10.45
export const gardens = [
  [-1, -2.05],
  [1, -2.95],
  [1, -6.7],
  [1, -9.15],
  [-1, -7.97],
  [1, -21.65],
  [-1, -32.34],
  [-1, -24.65],
  [1, 2.35],
  [1, -35.55],
] as const
export const alleys: number[][] = [
  [-1, -17],
  [1, -24],
]
export const lights = [
  ...lots
    .filter((l) => l[3] !== 3)
    .map(([s, , , k, z, x]) => [s * (x - 0.48), 2.28, z, 1, 0.63, 0.32, k === 1 ? 1.48 : 0.63]),
  [0, 2.97, 5.62, 0.63, 0.82, 1, 3.14],
  ...alleys.map(([s, z]) => [s * 7.28, 2.73, z, 1, 0.69, 0.39, 2.5]),
  ...marketLights,
  [3.17, 2.04, -6.1, 1, 0.59, 0.26, 1.43],
  ...poles.map(([s, z]) => [s * 1.92, 4.62, z, 0.76, 0.91, 1, 7]),
  [2.42, 1.22, machineZ, 0.59, 0.8, 1, 1.25],
]
export function footprint(x: number, z: number, w: number, d: number) {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }
}
function streetCollision(connected: boolean): CollisionWorld {
 return {
  floors: [
    ...stationCollision.floors,
    ...(connected ? [footprint(0, (passage.mouth + passage.end) / 2, passage.width, passage.end - passage.mouth + 0.002)] : []),
    ...marketCollision.floors,
    footprint(0, -19, 4.6, 50),
    ...[-1, 1].map((s) => ({ ...footprint(s * 3.14, -19, 1.682, 50), topY: 0.08 })),
    ...lots
      .filter((l) => l[3] !== 3)
      .map(([s, , , , z, x]) => ({ ...footprint(s * (x - 0.29), z, 1.28, 2.49), topY: 0.24 })),
    ...alleys.map(([s, z]) => ({ ...footprint(s * 5.5, z, 4.5, 2), topY: 0.08 })),
  ],
  ceilings: [
    ...(stationCollision.ceilings ?? []),
    ...(connected ? [{
      ...footprint(0, (passage.mouth + passage.end) / 2, passage.width, passage.end - passage.mouth),
      bottomY: passage.height,
    }] : []),
    ...(marketCollision.ceilings ?? []),
    ...lots
      .filter((l) => l[3] !== 3)
      .map(([s, , , , z, x]) => ({ ...footprint(s * (x - 0.5), z, 1.54, 3.12), bottomY: 2.45 })),
  ],
  obstacles: [
    footprint(-2.56, 5.63, 0.31, 0.31),
    ...(!connected ? [footprint(0, 6.16, 8, 0.32)] : [-1, 1].map((sign) =>
      footprint(sign * (4 + passage.width / 2) / 2, 6.54, 4 - passage.width / 2, 1.08))),
    ...(connected ? [footprint(0, passage.end + 0.16, passage.width + 0.5, 0.32)] : []),
    ...stationCollision.obstacles,
    ...marketCollision.obstacles,
    ...alleys.map(([s, z]) => footprint(s * 7.79, z, 0.12, 2)),
    ...lots.map(([s, a, b, , , x]) => footprint(s * (x + 2 - 0.22), (a + b) / 2, 4, a - b)),
    ...poles.map(([s, z]) => footprint(s * 2.56, z, 0.33, 0.33)),
    ...gardens.map(([s, z]) => footprint(s * 3.05, z, 0.76, 1.25)),
    ...bikes.map(([s, z]) => footprint(s * 3, z, 0.65, 1.85)),
    footprint(3.13, machineZ, 1, 1.22),
    footprint(3.13, -5.67, 0.57, 0.48),
    footprint(3.37, -27.13, 1.22, 4.04),
    footprint(-3.45, -12.3, 1.14, 6.6),
  ],
}
}
export const collision = streetCollision(false)
export const connectedCollision = streetCollision(true)
