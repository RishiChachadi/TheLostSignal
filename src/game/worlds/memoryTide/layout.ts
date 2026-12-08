import type { CeilingBounds, FloorBounds, ObstacleBounds } from '../../core/collision'
import type { Box } from '../receiver/layout'

export const courtyardFloors: readonly FloorBounds[] = [
  // Continuous bounded courtyard floor at basin elevation y = 0.
  { minX: -8.5, maxX: 8.5, minZ: -10.0, maxZ: 9.5, topY: 0, minY: -0.4 },
  // North arrival terrace (stepwell upper rim).
  { minX: -4.2, maxX: 4.2, minZ: -10.0, maxZ: -6.4, topY: 0.36, minY: 0 },
  // Walkable north stair tread descending from 0.36 -> 0.18 -> 0.00.
  { minX: -2.6, maxX: 2.6, minZ: -6.4, maxZ: -5.5, topY: 0.18, minY: 0 },
  // South pavilion terrace and walkable stair.
  { minX: -4.6, maxX: 4.6, minZ: 6.2, maxZ: 9.5, topY: 0.36, minY: 0 },
  { minX: -2.4, maxX: 2.4, minZ: 5.3, maxZ: 6.2, topY: 0.18, minY: 0 },
  // Stepping stone leading toward the central plinth from the south margin.
  { minX: -1.1, maxX: 1.1, minZ: 2.2, maxZ: 3.1, topY: 0.18, minY: 0 },
  // Central stepwell basin plinth (0.40 m height requires a jump from y = 0 or a climb from the stepping stone).
  { minX: -1.4, maxX: 1.4, minZ: -0.9, maxZ: 1.9, topY: 0.4, minY: 0 },
  // East elevated meditation terrace (0.42 m sheer rim requiring a jump from y = 0).
  { minX: 4.4, maxX: 8.5, minZ: -3.5, maxZ: 4.5, topY: 0.42, minY: 0 },
]

export const courtyardWalls: readonly Box[] = [
  // Perimeter courtyard walls.
  [[-8.7, 1.7, -0.25], [0.4, 3.4, 20.3]],
  [[8.7, 1.7, -0.25], [0.4, 3.4, 20.3]],
  [[0, 1.7, 9.7], [17.8, 3.4, 0.4]],
  // North wall flanking the return portal threshold.
  [[-4.85, 1.7, -10.2], [7.7, 3.4, 0.4]],
  [[4.85, 1.7, -10.2], [7.7, 3.4, 0.4]],
  [[0, 1.7, -10.45], [2.4, 3.4, 0.3]],
  // Interior carved sandstone stepwell columns.
  [[-5.0, 1.85, -3.2], [0.68, 3.7, 0.68]],
  [[-5.0, 1.85, 2.8], [0.68, 3.7, 0.68]],
  [[5.0, 1.85, -5.2], [0.68, 3.7, 0.68]],
  [[5.0, 1.85, 5.4], [0.68, 3.7, 0.68]],
]

export const courtyardCeilings: readonly CeilingBounds[] = [
  // West colonnade low lintel beam (bottomY = 2.08 m: walkable beneath at 1.80 m, blocks 0.52 m upward jump).
  { minX: -8.5, maxX: -4.4, minZ: -1.1, maxZ: 1.1, bottomY: 2.08, topY: 2.66 },
  // Return portal lintel beam.
  { minX: -1.3, maxX: 1.3, minZ: -10.4, maxZ: -9.85, bottomY: 2.55, topY: 3.4 },
]

export const centralPlinthMarker: Box = [[0, 0.62, 0.5], [0.76, 0.44, 0.76]]
export const returnPortalBox: Box = [[0, 1.38, -10.12], [2.05, 2.2, 0.42]]

export const courtyardObstacles: readonly ObstacleBounds[] = [
  ...courtyardWalls.map(([[x, , z], [w, , d]]) => ({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  })),
  {
    minX: centralPlinthMarker[0][0] - centralPlinthMarker[1][0] / 2,
    maxX: centralPlinthMarker[0][0] + centralPlinthMarker[1][0] / 2,
    minZ: centralPlinthMarker[0][2] - centralPlinthMarker[1][2] / 2,
    maxZ: centralPlinthMarker[0][2] + centralPlinthMarker[1][2] / 2,
    minY: 0.4,
    maxY: 0.9,
  },
]
