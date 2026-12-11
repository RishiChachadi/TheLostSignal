import type { CeilingBounds, FloorBounds, ObstacleBounds } from '../../core/collision'
import type { Box } from '../receiver/layout'

export const UPPER_Y = 3.24
export const LOWER_Y = 0

/** 18 exterior concrete steps descending South from EL +3.24 m (Z = 4.20) to EL +0.00 m (Z = 11.04). */
export const exteriorStairFloors: readonly FloorBounds[] = Array.from({ length: 17 }, (_, idx) => {
  const s = idx + 1
  const z0 = Number((4.2 + idx * 0.38).toFixed(2))
  const z1 = Number((4.2 + s * 0.38).toFixed(2))
  return {
    minX: 4.2,
    maxX: 6.6,
    minZ: z0,
    maxZ: z1,
    topY: Number((UPPER_Y - s * 0.18).toFixed(2)),
    minY: -2.0,
  }
})

export const coldStorageFloors: readonly FloorBounds[] = [
  // 01 Arrival tunnel (from Memory Tide)
  { minX: -21.0, maxX: -16.0, minZ: -2.6, maxZ: 0.4, topY: UPPER_Y, minY: 2.6 },
  // 02 Restoration workstation room
  { minX: -16.0, maxX: -11.2, minZ: -3.4, maxZ: 1.4, topY: UPPER_Y, minY: 2.6 },
  // 05 Snow-covered observation terrace
  { minX: -11.2, maxX: 6.8, minZ: -0.2, maxZ: 4.2, topY: UPPER_Y, minY: 2.75 },
  // 03 Main archive room
  { minX: -11.2, maxX: 4.2, minZ: -6.8, maxZ: -0.2, topY: UPPER_Y, minY: 2.75 },
  // 04 Frozen records storage vault
  { minX: 4.2, maxX: 12.8, minZ: -5.8, maxZ: -1.2, topY: UPPER_Y, minY: 2.75 },
  // 07 Exterior staircase (18 x 0.18 m steps, Z: 4.20 -> 11.04)
  ...exteriorStairFloors,
  // 08 Lower cliffside walkway
  { minX: 4.2, maxX: 20.5, minZ: 10.66, maxZ: 14.4, topY: LOWER_Y, minY: -0.5 },
  // 06 Mountain-view bench overlook
  { minX: 3.2, maxX: 8.6, minZ: 14.4, maxZ: 17.6, topY: LOWER_Y, minY: -0.5 },
  // 09 Departure tunnel (towards The Anomaly)
  { minX: 20.5, maxX: 25.5, minZ: 11.2, maxZ: 14.2, topY: LOWER_Y, minY: -0.5 },
]

export const coldStorageCeilings: readonly CeilingBounds[] = [
  // Arrival tunnel rock/concrete ceiling
  { minX: -21.2, maxX: -16.0, minZ: -2.8, maxZ: 0.6, bottomY: 6.05, topY: 7.2 },
  // Restoration room timber/concrete ceiling
  { minX: -16.0, maxX: -11.2, minZ: -3.6, maxZ: 1.6, bottomY: 6.25, topY: 6.9 },
  // Sheltered terrace overhang soffit & upper concrete balcony
  { minX: -11.4, maxX: 7.0, minZ: -0.2, maxZ: 3.1, bottomY: 6.35, topY: 7.0 },
  // Main archive room timber ceiling
  { minX: -11.4, maxX: 4.2, minZ: -7.0, maxZ: -0.2, bottomY: 6.25, topY: 7.0 },
  // Frozen vault concrete ceiling
  { minX: 4.2, maxX: 13.0, minZ: -6.0, maxZ: -1.0, bottomY: 6.15, topY: 7.0 },
  // Departure tunnel rock & timber-framed roof
  { minX: 20.5, maxX: 25.6, minZ: 11.0, maxZ: 14.4, bottomY: 2.95, topY: 4.8 },
]

/** Solid wall boxes used both for collision/occlusion and clean architectural framing. */
export const coldStorageWallBoxes: readonly Box[] = [
  // 01 Arrival tunnel walls & west backstop
  [[-21.1, 4.75, -1.1], [0.4, 3.3, 3.4]],
  [[-18.5, 4.75, -2.75], [5.2, 3.3, 0.35]],
  [[-18.5, 4.75, 0.55], [5.2, 3.3, 0.35]],

  // 02 Restoration room walls (opening at X=-16.0 Z in [-2.0..-0.2], X=-11.2 Z in [0.0..1.3])
  [[-16.0, 4.8, -2.75], [0.35, 3.2, 1.5]],
  [[-16.0, 4.8, 0.6], [0.35, 3.2, 1.7]],
  [[-13.6, 4.8, -3.55], [5.0, 3.2, 0.35]],
  [[-13.6, 4.8, 1.55], [5.0, 3.2, 0.35]],
  [[-11.2, 4.8, -1.75], [0.35, 3.2, 3.5]],

  // 03 Main Archive Room North, West, East, and South Window/Door Wall
  [[-3.5, 4.85, -6.95], [15.8, 3.3, 0.35]],
  [[-11.2, 4.85, -5.0], [0.35, 3.3, 3.8]],
  // East wall splitting Archive Room & Frozen Vault (doorway Z in [-4.3..-2.7])
  [[4.2, 4.85, -5.65], [0.35, 3.3, 2.7]],
  [[4.2, 4.85, -1.45], [0.35, 3.3, 2.5]],
  // South window/door facade at Z = -0.2 (door opening X in [-4.0..-2.4], height 2.5 m)
  [[-10.6, 4.85, -0.2], [1.2, 3.3, 0.35]],   // Left pilaster
  [[-7.9, 3.74, -0.2], [4.2, 1.0, 0.35]],    // West window knee-wall
  [[-4.9, 4.85, -0.2], [1.8, 3.3, 0.35]],    // Center-left concrete pier
  [[-3.2, 6.05, -0.2], [1.6, 0.9, 0.35]],    // Door lintel above [-4.0..-2.4]
  [[-1.8, 4.85, -0.2], [1.2, 3.3, 0.35]],    // Center-right concrete pier
  [[0.9, 3.74, -0.2], [4.2, 1.0, 0.35]],     // East window knee-wall
  [[3.6, 4.85, -0.2], [1.2, 3.3, 0.35]],     // East corner pier

  // 04 Frozen Records Vault Perimeter
  [[8.5, 4.85, -5.95], [8.8, 3.3, 0.35]],
  [[8.5, 4.85, -1.05], [8.8, 3.3, 0.35]],
  [[12.95, 4.85, -3.5], [0.35, 3.3, 5.2]],

  // 09 Departure tunnel rock/timber walls & east backstop
  [[23.0, 1.65, 11.05], [5.2, 3.4, 0.35]],
  [[23.0, 1.65, 14.35], [5.2, 3.4, 0.35]],
  [[25.65, 1.65, 12.7], [0.4, 3.4, 3.4]],
]

export const coldStorageRailingObstacles: readonly ObstacleBounds[] = [
  // Upper terrace west edge (Z: 1.4..4.3)
  { minX: -11.35, maxX: -11.0, minZ: 1.3, maxZ: 4.35, minY: UPPER_Y, maxY: UPPER_Y + 1.3 },
  // Upper terrace south rim (X: -11.2..4.25, leaving stair head X in [4.2..6.6] open)
  { minX: -11.2, maxX: 4.25, minZ: 4.05, maxZ: 4.35, minY: UPPER_Y, maxY: UPPER_Y + 1.3 },
  // Upper terrace east edge (X = 6.8, Z: -0.2..4.25)
  { minX: 6.6, maxX: 6.95, minZ: -0.3, maxZ: 4.35, minY: UPPER_Y, maxY: UPPER_Y + 1.3 },
  // Upper terrace north-east return between Vault & stair head (X: 4.2..6.8, Z = -0.2)
  { minX: 4.2, maxX: 6.95, minZ: -0.35, maxZ: -0.05, minY: UPPER_Y, maxY: UPPER_Y + 1.3 },

  // Exterior staircase West & East guardrails (full stair span Z: 4.2..11.05)
  { minX: 3.95, maxX: 4.22, minZ: 4.15, maxZ: 11.15, minY: LOWER_Y, maxY: UPPER_Y + 1.3 },
  { minX: 6.58, maxX: 6.85, minZ: 4.15, maxZ: 10.75, minY: LOWER_Y, maxY: UPPER_Y + 1.3 },

  // Lower walkway & bench overlook cliff railings
  { minX: 3.0, maxX: 4.22, minZ: 10.6, maxZ: 17.7, minY: LOWER_Y, maxY: LOWER_Y + 1.35 },
  { minX: 3.0, maxX: 8.75, minZ: 17.45, maxZ: 17.75, minY: LOWER_Y, maxY: LOWER_Y + 1.35 },
  { minX: 8.45, maxX: 8.75, minZ: 14.3, maxZ: 17.75, minY: LOWER_Y, maxY: LOWER_Y + 1.35 },
  { minX: 8.45, maxX: 20.6, minZ: 14.25, maxZ: 14.55, minY: LOWER_Y, maxY: LOWER_Y + 1.35 },
  // North cliff rock wall boundary along lower walkway (Z = 10.65, X: 6.6..20.6)
  { minX: 6.6, maxX: 20.6, minZ: 10.4, maxZ: 10.75, minY: LOWER_Y, maxY: LOWER_Y + 3.2 },
]

export const coldStoragePropObstacles: readonly ObstacleBounds[] = [
  // Restoration bench (Restoration Room)
  { minX: -14.8, maxX: -12.6, minZ: -3.2, maxZ: -2.2, minY: UPPER_Y, maxY: UPPER_Y + 1.4 },
  // Archive Work Desk & Chair (Main Archive Room)
  { minX: -5.2, maxX: -2.0, minZ: -2.85, maxZ: -1.65, minY: UPPER_Y, maxY: UPPER_Y + 1.2 },
  // Chair and music corner remain inside the existing furniture aisles.
  { minX: -3.97, maxX: -3.24, minZ: -3.47, maxZ: -2.83, minY: UPPER_Y, maxY: UPPER_Y + 1.15 },
  { minX: -9.70, maxX: -8.54, minZ: -5.87, maxZ: -4.99, minY: UPPER_Y, maxY: UPPER_Y + 1.05 },
  // Reel-to-reel table & shelving along West/North Archive walls
  { minX: -11.05, maxX: -9.8, minZ: -5.8, maxZ: -1.6, minY: UPPER_Y, maxY: UPPER_Y + 2.2 },
  { minX: -9.8, maxX: -5.2, minZ: -6.75, maxZ: -5.75, minY: UPPER_Y, maxY: UPPER_Y + 2.2 },
  { minX: -1.8, maxX: 2.8, minZ: -6.75, maxZ: -5.75, minY: UPPER_Y, maxY: UPPER_Y + 2.2 },
  // Frozen vault shelving rows
  { minX: 5.5, maxX: 11.4, minZ: -5.75, maxZ: -4.95, minY: UPPER_Y, maxY: UPPER_Y + 2.2 },
  { minX: 5.5, maxX: 11.4, minZ: -2.05, maxZ: -1.25, minY: UPPER_Y, maxY: UPPER_Y + 2.2 },
  // Observation bench (Mountain-view overlook)
  { minX: 4.7, maxX: 7.1, minZ: 16.05, maxZ: 16.95, minY: LOWER_Y, maxY: LOWER_Y + 1.1 },
]

export const coldStorageObstacles: readonly ObstacleBounds[] = [
  ...coldStorageWallBoxes.map(([[x, y, z], [w, h, d]]) => ({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    minY: y - h / 2,
    maxY: y + h / 2,
  })),
  // Transparent frosted window glass barriers (kept out of opaque concrete wall mesh)
  { minX: -10.0, maxX: -5.8, minZ: -0.35, maxZ: -0.05, minY: UPPER_Y, maxY: UPPER_Y + 3.2 },
  { minX: -1.2, maxX: 3.0, minZ: -0.35, maxZ: -0.05, minY: UPPER_Y, maxY: UPPER_Y + 3.2 },
  ...coldStorageRailingObstacles,
  ...coldStoragePropObstacles,
]

// Interactive & storytelling boxes
export const returnMemoryTideBox: Box = [[-20.6, 4.4, -1.1], [0.9, 2.4, 2.2]]
export const restorationBenchBox: Box = [[-13.7, 4.2, -2.55], [1.8, 1.3, 1.1]]
export const tapeRecorderBox: Box = [[-10.1, 4.35, -2.55], [1.1, 1.2, 1.2]]
export const acousticGuitarBox: Box = [[-9.4, 4.15, -5.2], [1.0, 1.3, 1.0]]
export const archiveDeskBox: Box = [[-3.6, 4.2, -2.25], [2.8, 1.1, 1.2]]
export const frozenVaultBox: Box = [[8.4, 4.35, -3.5], [2.4, 1.6, 2.0]]
export const observationBenchBox: Box = [[5.9, 0.7, 16.5], [2.4, 1.2, 1.1]]
export const anomalyDepartureBox: Box = [[24.8, 1.35, 12.7], [1.2, 2.5, 2.4]]
