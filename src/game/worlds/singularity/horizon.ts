import type { Box, Triplet } from '../receiver/layout'
import type { FloorBounds } from '../../core/collision'

export const eastDoor = -3.9
const lead = 45
const radius = 22
const bendEnd = lead + Math.PI * radius
export const length = bendEnd + 6
export const hallZ = eastDoor - 2 * radius
export const hallX = 16 + lead - 6
export const endX = hallX - 40
export const dialX = hallX - 18
export const arches = [5, 16, 23, 37, 48, 57, 67, 76, 92, 101, 109, 116]
export const hallRibs = [5, 13, 22, 30, 36].map((d) => hallX - d)
export const lookouts = [30, 84]
export const bearing = (s: number) => Math.min(Math.PI, Math.max(0, (s - lead) / radius))
export function width(s: number) {
  const bay = Math.min(...lookouts.map((p) => Math.abs(s - p)))
  return Math.min(3.18, 1.52 + 0.38 * s) + 1.42 * Math.cos((Math.min(1, bay / 7) * Math.PI) / 2) ** 2
}

// Station in metres, positive lateral offset to the right facing the last hall.
export function walk(s: number, lateral = 0, y = 0): Triplet {
  const a = bearing(s)
  return [
    16 + lead + (radius + lateral) * Math.sin(a) + Math.min(0, s - lead) - Math.max(0, s - bendEnd),
    y,
    eastDoor - radius + (radius + lateral) * Math.cos(a),
  ]
}

export const vestibule: Box[] = [-1, 1].map((side) => [
  [13.7, 1.57, eastDoor + side * 1.67],
  [4.6, 3.14, 0.3],
])
export const shell: Box[] = [
  [
    [endX + 0.51, 1.5, hallZ],
    [1.04, 3, 16],
  ],
  [
    [endX - 0.32, 8.5, hallZ],
    [0.64, 17, 24],
  ],
  ...[-1, 1].flatMap((side): Box[] => [
    [
      [hallX - 20, 8.5, hallZ + side * 11.8],
      [40, 17, 0.6],
    ],
    [
      [hallX - 0.3, 8.5, hallZ + side * 7.38],
      [0.6, 17, 9.24],
    ],
  ]),
  [
    [hallX - 0.3, 11.4, hallZ],
    [0.6, 11.2, 5.52],
  ],
]
// Low plinths and the pilasters of the gallery project beyond the envelope.
export const galleryBounds: Box[] = [-1, 1].flatMap((side): Box[] => [
  [
    [hallX - 20, 0.32, hallZ + side * 11.28],
    [39.34, 0.64, 0.34],
  ],
  ...Array.from(
    { length: 7 },
    (_, i): Box => [
      [endX + 5 * (i + 1), 2.1, hallZ + side * 11.16],
      [0.43, 4.2, 0.6],
    ],
  ),
  [
    [hallX - 0.7, 1.54, hallZ + side * 3.51],
    [0.22, 3.08, 1.5],
  ],
  [
    [hallX + 0.23, 1.54, hallZ + side * 3.11],
    [0.46, 3.08, 0.7],
  ],
])
export const foundations: Box[] = hallRibs.flatMap((x) =>
  [-1, 1].map(
    (side): Box => [
      [x, 2, hallZ + side * 7.85],
      [1.08, 4, 5.5],
    ],
  ),
)
export const plinth: Box[] = Array.from({ length: 13 }, (_, i) => {
  const offset = (i - 6) * 0.28
  return [
    [dialX + offset, 1.35, hallZ],
    [0.282, 2.7, 2 * Math.sqrt(1.82 ** 2 - offset ** 2)],
  ]
})

export const promenade: FloorBounds[] = [
  { minX: 11.4, maxX: 16, minZ: eastDoor - 1.55, maxZ: eastDoor + 1.55 },
  { minX: endX, maxX: hallX + 0.01, minZ: hallZ - 11.5, maxZ: hallZ + 11.5 },
]
export const guards: Box[] = []
// Conservative overlapping support slabs. The rail, including the toe board, is the actual edge.
for (let i = 0; i < 54; i++) {
  const edges: Triplet[] = []
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 6; j++) {
      const s = (length * (6 * i + j)) / 324
      const point = walk(s, side * width(s))
      const [x, , z] = point
      if (j) {
        const [px, , pz] = edges[edges.length - 1]
        guards.push([
          [(x + px) / 2, 1, (z + pz) / 2],
          [Math.abs(px - x) + 0.22, 2, Math.abs(pz - z) + 0.22],
        ])
      }
      edges.push(point)
    }
  }
  const xs = edges.map((p) => p[0]),
    zs = edges.map((p) => p[2])
  promenade.push({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) })
}
export const doorCeiling = { minX: 10.64, maxX: 16, minZ: eastDoor - 1.6, maxZ: eastDoor + 1.6, bottomY: 2.57 }

export const benchS = lookouts[1]
export const seatPoint = walk(benchS, -2.65, 1.23)
export const seatBoxes: Box[] = [-0.9, -0.3, 0.3, 0.9].map((d) => [
  walk(benchS + d, -2.65, 0.38),
  [0.85, 0.76, 0.72],
])
export const scopes = [
  [30, 3.4],
  [81, 2.94],
  [103, -2.24],
]
export const equipment: Box[] = scopes.map(([s, l]) => [walk(s, l, 0.94), [0.88, 1.88, 0.88]])
