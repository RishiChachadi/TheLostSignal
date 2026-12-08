import type { CeilingBounds, FloorBounds, ObstacleBounds } from '../../core/collision'
import type { Box } from '../receiver/layout'

export const WATER_Y = 0.12
export const BASIN_BOUNDS = { minX: -13.5, maxX: 13.5, minZ: -14.2, maxZ: 14.2 }

export interface SteppingStoneSpec {
  x: number
  z: number
  width: number
  depth: number
  yaw: number
  tone: string
}

/** Descending stepwell flight helper: steps change strictly in 0.18 m increments (< stepHeight 0.24 m). */
function stairFloors(
  axis: 'x' | 'z',
  startCoord: number,
  stepDelta: number,
  highY: number,
  lowY: number,
  perpMin: number,
  perpMax: number,
): FloorBounds[] {
  const risers = Math.round(Math.abs(highY - lowY) / 0.18)
  const dir = highY > lowY ? -1 : 1
  const slabs: FloorBounds[] = []
  for (let s = 1; s < risers; s++) {
    const c0 = startCoord + (s - 1) * stepDelta
    const c1 = startCoord + s * stepDelta
    const a = Math.min(c0, c1)
    const b = Math.max(c0, c1)
    const topY = Number((highY + dir * s * 0.18).toFixed(2))
    slabs.push(
      axis === 'z'
        ? { minX: perpMin, maxX: perpMax, minZ: a, maxZ: b, topY, minY: 0 }
        : { minX: a, maxX: b, minZ: perpMin, maxZ: perpMax, topY, minY: 0 },
    )
  }
  return slabs
}

export const steppingStones: readonly SteppingStoneSpec[] = [
  // North-center crossing: north terrace stair (z = -10.7) -> pavilion north stair (z = -6.7)
  { x: 0.0, z: -9.85, width: 1.15, depth: 0.96, yaw: 0.03, tone: '#caa678' },
  { x: -0.32, z: -8.85, width: 1.08, depth: 0.94, yaw: -0.05, tone: '#c29c6e' },
  { x: 0.24, z: -7.88, width: 1.12, depth: 0.96, yaw: 0.04, tone: '#cea97b' },
  { x: -0.08, z: -6.95, width: 1.15, depth: 0.96, yaw: -0.02, tone: '#c49f71' },

  // Hero northwest curve: NW paper boat ghat (z = -10.7) -> central pavilion north approach
  { x: -7.4, z: -9.85, width: 1.08, depth: 0.94, yaw: -0.07, tone: '#c7a274' },
  { x: -6.35, z: -9.0, width: 1.06, depth: 0.92, yaw: 0.08, tone: '#cfa97a' },
  { x: -5.25, z: -8.25, width: 1.1, depth: 0.95, yaw: -0.04, tone: '#bfa072' },
  { x: -4.05, z: -7.65, width: 1.08, depth: 0.92, yaw: 0.06, tone: '#cba577' },
  { x: -2.85, z: -7.2, width: 1.12, depth: 0.94, yaw: -0.03, tone: '#c49d6e' },
  { x: -1.65, z: -6.9, width: 1.1, depth: 0.94, yaw: 0.04, tone: '#cca879' },

  // West crossing: west ghat stair (x = -10.5) -> pavilion west stair (x = -6.7)
  { x: -10.0, z: 0.12, width: 0.96, depth: 1.14, yaw: 0.03, tone: '#c9a374' },
  { x: -9.05, z: -0.22, width: 0.94, depth: 1.08, yaw: -0.05, tone: '#bfa073' },
  { x: -8.1, z: 0.18, width: 0.96, depth: 1.12, yaw: 0.04, tone: '#cca878' },
  { x: -7.15, z: -0.08, width: 0.98, depth: 1.14, yaw: -0.02, tone: '#c39c6d' },

  // East crossing (toward memory gathering bench): pavilion east stair (x = 6.7) -> east stair (x = 10.5)
  { x: 7.15, z: 0.08, width: 0.98, depth: 1.14, yaw: 0.02, tone: '#cba678' },
  { x: 8.1, z: -0.18, width: 0.94, depth: 1.1, yaw: -0.04, tone: '#c29c6e' },
  { x: 9.05, z: 0.2, width: 0.96, depth: 1.12, yaw: 0.05, tone: '#cda97b' },
  { x: 10.0, z: -0.1, width: 0.96, depth: 1.14, yaw: -0.03, tone: '#c59e70' },

  // South crossing: pavilion south stair (z = 6.7) -> south departure stair (z = 10.7)
  { x: 0.12, z: 7.1, width: 1.14, depth: 0.98, yaw: -0.02, tone: '#cba779' },
  { x: -0.22, z: 8.05, width: 1.08, depth: 0.94, yaw: 0.05, tone: '#bfa174' },
  { x: 0.24, z: 9.0, width: 1.12, depth: 0.96, yaw: -0.04, tone: '#cca779' },
  { x: -0.06, z: 9.95, width: 1.15, depth: 0.96, yaw: 0.02, tone: '#c29d6f' },
]

// Central two-storey pavilion interior 1F -> 2F stair along east bay X in [2.15..3.45], ascending Z: +2.6 -> -2.84 (16 x 0.34 m steps)
const pavilionUpperStairs: FloorBounds[] = Array.from({ length: 16 }, (_, idx) => {
  const stepZMax = 2.6 - idx * 0.34
  const stepZMin = stepZMax - 0.34
  return {
    minX: 2.15,
    maxX: 3.45,
    minZ: Number(stepZMin.toFixed(2)),
    maxZ: Number(stepZMax.toFixed(2)),
    topY: Number((0.72 + (idx + 1) * 0.18).toFixed(2)),
    minY: 0.72,
  }
})

export const courtyardFloors: readonly FloorBounds[] = [
  // 0. Submerged basin floor & full outer foundation (y = 0.00 m; water surface = 0.12 m).
  { minX: -19.5, maxX: 19.5, minZ: -22.5, maxZ: 22.5, topY: 0, minY: -0.6 },

  // 1. North Arrival Colonnade & Overlook Terraces (y = 1.44 m).
  { minX: -19.0, maxX: 19.0, minZ: -22.2, maxZ: -14.2, topY: 1.44, minY: 0 },
  ...stairFloors('z', -14.2, 0.5, 1.44, 0, -3.2, 3.2),       // North central broad descent
  ...stairFloors('z', -14.2, 0.45, 1.44, 0, -10.2, -6.4),    // North-west Hero & boat stair

  // 2. East & West Shaded Colonnades (y = 1.08 m) + connector steps to North & South (1.44 <-> 1.08).
  { minX: -19.0, maxX: -13.5, minZ: -13.4, maxZ: 13.4, topY: 1.08, minY: 0 },
  { minX: 13.5, maxX: 19.0, minZ: -13.4, maxZ: 13.4, topY: 1.08, minY: 0 },
  { minX: -18.5, maxX: -13.5, minZ: -14.2, maxZ: -13.4, topY: 1.26, minY: 0 },
  { minX: 13.5, maxX: 18.5, minZ: -14.2, maxZ: -13.4, topY: 1.26, minY: 0 },
  { minX: -18.5, maxX: -13.5, minZ: 13.4, maxZ: 14.2, topY: 1.26, minY: 0 },
  { minX: 13.5, maxX: 18.5, minZ: 13.4, maxZ: 14.2, topY: 1.26, minY: 0 },

  // East/West basin ghat flights (1.08 -> 0.00 in 0.50 m x 0.18 m steps).
  ...stairFloors('x', -13.5, 0.5, 1.08, 0, -11.5, -4.5),
  ...stairFloors('x', -13.5, 0.5, 1.08, 0, -1.3, 1.3),
  ...stairFloors('x', -13.5, 0.5, 1.08, 0, 4.5, 11.5),
  ...stairFloors('x', 13.5, -0.5, 1.08, 0, -11.5, -4.5),
  ...stairFloors('x', 13.5, -0.5, 1.08, 0, -1.3, 1.3),
  ...stairFloors('x', 13.5, -0.5, 1.08, 0, 4.5, 11.5),

  // 3. South Departure Courtyard (y = 1.44 m) & Broad Ascent Stair.
  { minX: -19.0, maxX: 19.0, minZ: 14.2, maxZ: 22.2, topY: 1.44, minY: 0 },
  ...stairFloors('z', 14.2, -0.5, 1.44, 0, -3.2, 3.2),

  // 4. Irregular Stepping Stones sitting at y = 0.18 m (0.06 m proud of 0.12 m water).
  ...steppingStones.map((stone) => ({
    minX: Number((stone.x - stone.width / 2).toFixed(2)),
    maxX: Number((stone.x + stone.width / 2).toFixed(2)),
    minZ: Number((stone.z - stone.depth / 2).toFixed(2)),
    maxZ: Number((stone.z + stone.depth / 2).toFixed(2)),
    topY: 0.18,
    minY: -0.05,
  })),

  // 5. Central Two-Storey Open Pavilion Plinth (y = 0.72 m) & 4 Symmetrical Approach Stairs.
  { minX: -5.2, maxX: 5.2, minZ: -5.2, maxZ: 5.2, topY: 0.72, minY: 0 },
  ...stairFloors('z', -5.2, -0.45, 0.72, 0, -1.6, 1.6),
  ...stairFloors('z', 5.2, 0.45, 0.72, 0, -1.6, 1.6),
  ...stairFloors('x', -5.2, -0.45, 0.72, 0, -1.6, 1.6),
  ...stairFloors('x', 5.2, 0.45, 0.72, 0, -1.6, 1.6),

  // 6. Pavilion Interior Stair & Second-Storey Terrace Deck (y = 3.60 m, split neatly around stairwell [2.15..3.45, -2.5..2.6]).
  ...pavilionUpperStairs,
  { minX: -4.4, maxX: 2.15, minZ: -4.4, maxZ: 4.4, topY: 3.6, minY: 3.28 },
  { minX: 3.45, maxX: 4.4, minZ: -4.4, maxZ: 4.4, topY: 3.6, minY: 3.28 },
  { minX: 2.15, maxX: 3.45, minZ: -4.4, maxZ: -2.84, topY: 3.6, minY: 3.28 },
  { minX: 2.15, maxX: 3.45, minZ: 2.6, maxZ: 4.4, topY: 3.6, minY: 3.28 },

  // 7. Optional jump plinths on south-west & south-east lower ledge (0.40 m sheer rise, non-blocking).
  { minX: -12.6, maxX: -11.4, minZ: -3.2, maxZ: -1.8, topY: 0.4, minY: 0 },
  { minX: 11.4, maxX: 12.6, minZ: 1.8, maxZ: 3.2, topY: 0.4, minY: 0 },
]

// Perimeter courtyard sandstone walls.
export const perimeterWalls: readonly Box[] = [
  // West & East perimeter walls enclosing [-19..19] with outer portico bays.
  [[-19.25, 2.5, 0], [0.5, 5.0, 45.4]],
  [[19.25, 2.5, 0], [0.5, 5.0, 45.4]],
  // North Arrival Porch Walls flanking Receiver Return Portal [0, z = -22.2].
  [[-10.45, 2.7, -22.3], [17.7, 5.4, 0.5]],
  [[10.45, 2.7, -22.3], [17.7, 5.4, 0.5]],
  [[0, 2.7, -22.85], [3.6, 5.4, 0.4]],
  // South Departure Terrace Low Horizon Parapet flanking the central Cold Storage Archway [0, z = 22.2], leaving distant horizon open!
  [[-11.2, 2.1, 22.3], [16.2, 1.45, 0.5]],
  [[11.2, 2.1, 22.3], [16.2, 1.45, 0.5]],
  [[0, 2.7, 22.85], [3.6, 5.4, 0.4]],
]

export interface PillarPlacement {
  x: number
  y: number
  z: number
  height: number
  scale?: number
}

// Authoritative colonnade + pavilion + gate pillar coordinates (consistent across renders and collision!).
export const detailedPillars: readonly PillarPlacement[] = [
  // North Arrival Colonnade inner colonnade (facing basin along z = -14.8, base y = 1.44).
  ...[-16, -12.8, -9.6, -6.4, -3.5, 3.5, 6.4, 9.6, 12.8, 16].map((x) => ({
    x, y: 1.44, z: -14.8, height: 3.4,
  })),
  // North back porch flanking Receiver archway.
  ...[-16, -12.8, -9.6, -6.4, -2.0, 2.0, 6.4, 9.6, 12.8, 16].map((x) => ({
    x, y: 1.44, z: -18.5, height: 3.4,
  })),
  // West & East inner colonnades (x = +/-14.1, base y = 1.08).
  ...[-11.2, -8.0, -4.8, -1.6, 1.6, 4.8, 8.0, 11.2].flatMap((z) => [
    { x: -14.1, y: 1.08, z, height: 3.4 },
    { x: 14.1, y: 1.08, z, height: 3.4 },
  ]),
  // Central Two-Storey Pavilion 1F Grid (4 x 4 = 16 pillars on y = 0.72 plinth, height = 2.56 -> top 3.28).
  ...[-4.15, -1.4, 1.4, 4.15].flatMap((px) =>
    [-4.15, -1.4, 1.4, 4.15].map((pz) => ({ x: px, y: 0.72, z: pz, height: 2.56 })),
  ),
  // Central Two-Storey Pavilion 2F Perimeter Ring (12 pillars on y = 3.60 upper deck, height = 2.65 -> top 6.25).
  ...[
    [-4.05, -4.05], [-1.35, -4.05], [1.35, -4.05], [4.05, -4.05],
    [-4.05, -1.35], [4.05, -1.35],
    [-4.05, 1.35], [4.05, 1.35],
    [-4.05, 4.05], [-1.35, 4.05], [1.35, 4.05], [4.05, 4.05],
  ].map(([px, pz]) => ({ x: px, y: 3.6, z: pz, height: 2.65, scale: 0.88 })),
  // South Departure Gate Pavilion Colonnade (framed centrally around X in [-6..+6] to open skyline vista!)
  ...[-5.2, -2.0, 2.0, 5.2].map((x) => ({ x, y: 1.44, z: 14.8, height: 3.4 })),
  ...[-5.2, -2.0, 2.0, 5.2].map((x) => ({ x, y: 1.44, z: 21.4, height: 3.6 })),
]

// Balustrade barrier segments (blocking drop-offs while preserving stair entrances & overlook views).
export const balustradeSegments: readonly {
  x: number; y: number; z: number; length: number; axis: 'x' | 'z'
}[] = [
  // North terrace rim segments flanking central & boat stairs
  { x: -12.2, y: 1.44, z: -14.35, length: 3.2, axis: 'x' },
  { x: -4.85, y: 1.44, z: -14.35, length: 2.7, axis: 'x' },
  { x: 6.8, y: 1.44, z: -14.35, length: 6.4, axis: 'x' },
  { x: 12.0, y: 1.44, z: -14.35, length: 2.8, axis: 'x' },
  // West & East colonnade middle balconies flanking +/-1.3 m stairways
  { x: -13.65, y: 1.08, z: -2.9, length: 2.8, axis: 'z' },
  { x: -13.65, y: 1.08, z: 2.9, length: 2.8, axis: 'z' },
  { x: 13.65, y: 1.08, z: -2.9, length: 2.8, axis: 'z' },
  { x: 13.65, y: 1.08, z: 2.9, length: 2.8, axis: 'z' },
  // South departure rim flanking central stair
  { x: -8.6, y: 1.44, z: 14.35, length: 9.8, axis: 'x' },
  { x: 8.6, y: 1.44, z: 14.35, length: 9.8, axis: 'x' },
  // Pavilion Upper Storey Perimeter Balustrades (leaving SW corner? Or full rim with pillar corners; stair opens into NE!)
  { x: 0, y: 3.6, z: -4.2, length: 8.0, axis: 'x' },
  { x: 0, y: 3.6, z: 4.2, length: 8.0, axis: 'x' },
  { x: -4.2, y: 3.6, z: 0, length: 8.0, axis: 'z' },
  { x: 4.2, y: 3.6, z: 0, length: 8.0, axis: 'z' },
  // Inner guard rails protecting 2F stairwell opening along X = 2.08 and X = 3.55, Z in [-2.6..2.4]
  { x: 2.08, y: 3.6, z: -0.1, length: 5.0, axis: 'z' },
  { x: 3.55, y: 3.6, z: -0.1, length: 5.0, axis: 'z' },
]

// Interactive & storytelling boxes
export const returnPortalBox: Box = [[0, 2.75, -22.25], [2.4, 2.5, 0.55]]
export const departureGateBox: Box = [[0, 2.75, 22.15], [2.4, 2.5, 0.65]]
export const paperBoatAnchor: readonly [number, number, number] = [-9.2, WATER_Y + 0.015, -8.2]
export const paperBoatBox: Box = [[-9.2, 0.35, -8.2], [1.2, 0.6, 1.2]]
export const gatheringBenchBox: Box = [[17.6, 1.32, 0], [0.85, 0.48, 2.6]]
export const gatheringInspectBox: Box = [[17.5, 1.68, -0.55], [0.9, 0.9, 1.3]]

export const courtyardCeilings: readonly CeilingBounds[] = [
  // Shaded North Arrival Porch ceiling soffit
  { minX: -19.0, maxX: 19.0, minZ: -22.3, maxZ: -14.5, bottomY: 4.84, topY: 5.5 },
  // West & East Shaded Colonnade roofs
  { minX: -19.0, maxX: -13.6, minZ: -14.5, maxZ: 14.5, bottomY: 4.48, topY: 5.1 },
  { minX: 13.6, maxX: 19.0, minZ: -14.5, maxZ: 14.5, bottomY: 4.48, topY: 5.1 },
  // West Shrine low stone lintel beam (bottomY = 3.18 m -> 2.10 m clearance above 1.08 m colonnade!)
  { minX: -19.0, maxX: -15.4, minZ: -1.6, maxZ: 1.6, bottomY: 3.18, topY: 3.72 },
  // South Departure Colonnade roof (central gateway pavilion only so distant bridge & pastel sky remain visible)
  { minX: -6.2, maxX: 6.2, minZ: 14.5, maxZ: 22.3, bottomY: 4.84, topY: 5.5 },
  // Central Pavilion 2F deck underside (slotted cleanly around stairwell X in [2.15..3.45], Z in [-2.84..2.6])
  { minX: -4.6, maxX: 2.15, minZ: -4.6, maxZ: 4.6, bottomY: 3.28, topY: 3.6 },
  { minX: 3.45, maxX: 4.6, minZ: -4.6, maxZ: 4.6, bottomY: 3.28, topY: 3.6 },
  { minX: 2.15, maxX: 3.45, minZ: -4.6, maxZ: -2.84, bottomY: 3.28, topY: 3.6 },
  { minX: 2.15, maxX: 3.45, minZ: 2.6, maxZ: 4.6, bottomY: 3.28, topY: 3.6 },
  // Central Pavilion Upper Roof ceiling soffit
  { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.8, bottomY: 6.25, topY: 6.9 },
]

export const courtyardObstacles: readonly ObstacleBounds[] = [
  // Perimeter walls
  ...perimeterWalls.map(([[x, , z], [w, , d]]) => ({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  })),
  // Detailed carved pillars (each pillar occupies 0.56 x 0.56 m plinth footprint over its own height)
  ...detailedPillars.map((p) => {
    const half = 0.28 * (p.scale ?? 1)
    return {
      minX: p.x - half,
      maxX: p.x + half,
      minZ: p.z - half,
      maxZ: p.z + half,
      minY: p.y,
      maxY: p.y + p.height,
    }
  }),
  // Stone balustrades (height ~0.88 m -> prevents jumping through or falling off overlook rims!)
  ...balustradeSegments.map((b) => {
    const hw = b.axis === 'x' ? b.length / 2 : 0.19
    const hd = b.axis === 'z' ? b.length / 2 : 0.19
    return {
      minX: b.x - hw,
      maxX: b.x + hw,
      minZ: b.z - hd,
      maxZ: b.z + hd,
      minY: b.y,
      maxY: b.y + 1.15,
    }
  }),
  // Memory gathering carved sandstone bench
  {
    minX: gatheringBenchBox[0][0] - gatheringBenchBox[1][0] / 2,
    maxX: gatheringBenchBox[0][0] + gatheringBenchBox[1][0] / 2,
    minZ: gatheringBenchBox[0][2] - gatheringBenchBox[1][2] / 2,
    maxZ: gatheringBenchBox[0][2] + gatheringBenchBox[1][2] / 2,
    minY: 1.08,
    maxY: 1.65,
  },
]
