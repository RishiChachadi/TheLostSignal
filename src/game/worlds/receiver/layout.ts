import { localArtifactPreview } from '../../../content/artifacts'
import type { Bounds, CeilingBounds } from '../../core/collision'

export type Triplet = [number, number, number]
export type Box = readonly [center: Triplet, size: Triplet]

export const floors: readonly Bounds[] = [
  { minX: -6, maxX: 6, minZ: -4.5, maxZ: 4.5 },
  { minX: -2.3, maxX: 2.3, minZ: -5.25, maxZ: -4.5 },
  { minX: -10.5, maxX: -6, minZ: 2.55, maxZ: 4.5 },
]

export const passageFloor: Bounds = { minX: 2.15, maxX: 4.35, minZ: 4.45, maxZ: 10.2 }

export const walls: readonly Box[] = [
  [[-5.8, 1.9, -0.975], [0.4, 3.8, 7.05]],
  [[-8.25, 1.5, 2.65], [4.5, 3, 0.2]],
  [[-10.4, 1.5, 3.525], [0.2, 3, 1.95]],
  [[-4.2, 1.9, 4.32], [12.6, 3.8, 0.36]],
  [[5.2, 1.9, 4.32], [1.6, 3.8, 0.36]],
  [[3.25, 3.16, 4.32], [2.3, 1.28, 0.36]],
  [[-1.77, 1.35, 2.62], [0.25, 2.7, 3.42]],
  [[0.47, 1.35, 0.92], [4.72, 2.7, 0.25]],
]

export const parapets: readonly Box[] = [
  [[-4.15, 0.45, -4.37], [3.7, 0.9, 0.26]],
  [[4.15, 0.45, -4.37], [3.7, 0.9, 0.26]],
  [[-2.17, 0.45, -4.78], [0.26, 0.9, 0.67]],
  [[2.17, 0.45, -4.78], [0.26, 0.9, 0.67]],
  [[0, 0.45, -5.12], [4.6, 0.9, 0.26]],
  [[5.87, 0.45, 0], [0.26, 0.9, 9]],
]

export const exteriorPiers = [
  [-9.6, -10.5, 3.35, 3.0], [3.5, -14.7, 2.55, 3.25],
  [16.4, -14.0, 3.2, 4.0], [23, -2.8, 4.1, 4.8],
  [-22.5, -32, 6, 6], [-10.5, -38, 3.6, 4.5], [18, -43, 5.3, 6],
  [29.5, -51, 7.5, 7.5], [45, -27, 5.2, 7.4],
] as const

export const desk: Box = [[-4.96, 0.78, -0.77], [1.15, 0.13, 2.26]]
export const chair: Box = [[-3.52, 0.47, -0.24], [0.65, 0.11, 0.65]]
export const cabinet: Box = [[-0.22, 1.03, 3.87], [2.24, 2.06, 0.5]]
export const exit: Box = [[3.25, 1.29, 4.31], [2.3, 2.58, 0.3]]
export const radio: Box = [[-5.07, 1.16, -1.33], [0.55, 0.6, 0.99]]
// Dedicated aim volumes. The props sit on existing furniture or flush with the wall.
export const artifactPlacements: Readonly<Record<string, Box>> = {
  '001': [[-4.57, 0.868, -1.16], [0.15, 0.06, 0.12]],
  '002': [[-4.51, 0.851, -0.42], [0.20, 0.04, 0.11]],
  '004': [[0.72, 1.49, 3.592], [0.31, 0.21, 0.14]],
  '005': [[-5.56, 1.41, -0.46], [0.14, 0.37, 0.47]],
  '006': [[-4.62, 0.855, -1.66], [0.20, 0.04, 0.10]],
  ...(localArtifactPreview ? { '007': [[-4.59, 0.857, -0.98], [0.19, 0.05, 0.13]] as Box } : {}),
}

export const exitInspection: Box = [[3.25, 1.29, 4.17], [2.16, 2.58, 0.26]]
export const passageWalls: readonly Box[] = [
  [[2.03, 1.65, 7.65], [0.24, 3.3, 6.3]],
  [[4.47, 1.65, 7.65], [0.24, 3.3, 6.3]],
  [[3.25, 1.65, 10.35], [2.6, 3.3, 0.4]],
]
export const portalMemoryTide: Box = [[3.25, 1.35, 10.12], [2.1, 2.1, 0.36]]
export const ceilings: readonly CeilingBounds[] = [
  { minX: -10.52, maxX: -6.0, minZ: 2.55, maxZ: 4.51, bottomY: 2.935, topY: 3.285 },
  { minX: -6.37, maxX: -5.73, minZ: 2.62, maxZ: 4.3, bottomY: 2.688, topY: 3.048 },
  { minX: 2.1, maxX: 4.4, minZ: 4.14, maxZ: 4.5, bottomY: 2.52, topY: 3.8 },
  { minX: 1.91, maxX: 4.59, minZ: 4.5, maxZ: 10.55, bottomY: 3.1, topY: 3.66 },
]
export const openDoorPanel: Box = [[4.16, 1.25, 5.12], [0.22, 2.32, 1.84]]
export const spawn = { x: -7.35, z: 3.47, yaw: -Math.PI / 2, pitch: 0 }
export const EYE_HEIGHT = 1.7

export function horizontalBounds([[x, , z], [width, , depth]]: Box): Bounds {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 }
}

const staticObstacles = [
  ...walls.filter(([, [, height]]) => height > 2),
  ...parapets, desk, chair, cabinet, ...passageWalls,
].map(horizontalBounds)

const closedExitBounds = horizontalBounds(exit)
const openDoorBounds = horizontalBounds(openDoorPanel)

export const obstacles = [...staticObstacles, closedExitBounds]

export function getFloors(doorOpen = false): readonly Bounds[] {
  return doorOpen ? [...floors, passageFloor] : floors
}

export function getObstacles(doorOpen = false): readonly Bounds[] {
  return doorOpen ? [...staticObstacles, openDoorBounds] : obstacles
}

export const sightBlockers = [...walls, ...parapets, desk, chair, ...passageWalls]
