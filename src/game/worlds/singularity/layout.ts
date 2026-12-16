import { entryX, passageEnd } from './arrival'
export { arrival, entryX, passageEnd } from './arrival'
import { galleryBounds, dialX, hallZ, seatBoxes, equipment, seatPoint, doorCeiling, eastDoor, foundations, guards as rails, plinth, promenade, shell, vestibule } from './horizon'
import { labLayout, openRooms } from './labs'
import type { Box, Triplet } from '../receiver/layout'
import type { WorldCollisionData, WorldInspectable } from '../types'
import { boxBounds } from '../../interactions/inspect'
import { blackHoleCenter } from '../../rendering/celestial/blackHoleAssets'

export const hallHalfWidth = 11.4
export const rear = 14.4
export const vaultRadius = 11.4
export const vaultSpring = 3.85
export const windowFront = (x: number) => -18.25 + 0.019 * x * x
export const windowTop = (x: number) => vaultSpring + Math.sqrt(Math.max(0, vaultRadius ** 2 - x ** 2))
export const galleryElevation = 4.8
export const galleryEdge = (z: number) => 8.25 + 0.59 * Math.cos((z + 2) * 0.29)
export const railFront = (x: number) => windowFront(x) + 1.45
export const railHeight = 1.1
export const windowPosts = [-11.4, -9.32, -7.1, -4.95, -2.78, 1.20, 4.70, 7.42, 9.55, 11.4]
export const structuralWindowPosts = [-11.4, -4.95, 7.42, 11.4]
export const southInstrumentBays = [0.9, 6.35] as const
export const ribs = [-13.2, -6.1, 1.1, 8.3, 14.15] as const
export const ribRadius = 10.82
export const ribSpring = 3.6
export const ribBaseX = Math.sqrt(ribRadius ** 2 - ribSpring ** 2)
export const entryWidth = 3.35
export const passageHeight = 3.18
export const baffleZ = 9.45

export const bench = { x: 2.25, z: -11.3, r: 5.45, angle: 0.39 }
export const benchPoint = (a: number): Triplet => [
  bench.x + bench.r * Math.sin(a), 0, bench.z + bench.r * (1 - Math.cos(a)),
]
export const armillary = { x: -4.35, z: -8.35, r: 1.08, height: 2.86 }
export const telescope = { x: 6.82, z: -10.35, r: 0.68, height: 2.67 }
export const consoles = [
  { x: -7, z: 1.3, yaw: 0.18 },
  { x: 7.1, z: -1.2, yaw: -0.22 },
]
export const entrances = [
  { side: -1, z: -10.0, title: 'RELATIVITY', accent: '#dcb174', index: '01' },
  { side: -1, z: -2.2, title: 'QUANTUM', accent: '#9cb2e0', index: '02' },
  { side: -1, z: 5.6, title: 'CHAOS', accent: '#86bdb1', index: '03' },
  { side: 1, z: eastDoor, title: 'EVENT HORIZON WALK', accent: '#d1a082', index: '↗' },
] as const

export const openDoor = (z: number) => z === eastDoor || openRooms.some(r => r.door === z)
const labs = openRooms.map(labLayout)
const west: Box[] = []
let start = -18.25
for (const r of openRooms) {
  west.push([[-hallHalfWidth, 2.6, (start + r.door - 1.57) / 2], [.52, 5.2, r.door - 1.57 - start]])
  west.push([[-hallHalfWidth, 4.16, r.door], [.52, 2.08, 3.14]])
  start = r.door + 1.57
}
west.push([[-hallHalfWidth, 2.6, (start + 15.95) / 2], [.52, 5.2, 15.95 - start]])

const halfPassage = entryWidth / 2
const hallFloor = { minX: -hallHalfWidth, maxX: hallHalfWidth, minZ: -18.6, maxZ: rear, topY: 0 }
const passageFloor = { minX: entryX - halfPassage - 0.34, maxX: entryX + halfPassage + 0.34,
  minZ: rear, maxZ: passageEnd + 0.25, topY: 0 }
const widthWest = entryX - halfPassage + hallHalfWidth
const widthEast = hallHalfWidth - entryX - halfPassage
export const wallBoxes: readonly Box[] = [
  ...west,
  [[hallHalfWidth, 2.6, (-14.4 + eastDoor - 1.57) / 2], [.52, 5.2, eastDoor - 1.57 + 14.4]],
  [[hallHalfWidth, 4.16, eastDoor], [.52, 2.08, 3.14]],
  [[hallHalfWidth, 2.6, (rear + eastDoor + 1.57) / 2], [.52, 5.2, rear - eastDoor - 1.57]],
  [[-hallHalfWidth + widthWest / 2, passageHeight / 2, rear], [widthWest, passageHeight, 0.46]],
  [[hallHalfWidth - widthEast / 2, passageHeight / 2, rear], [widthEast, passageHeight, 0.46]],
  [[entryX - halfPassage - 0.18, passageHeight / 2, (rear + passageEnd) / 2], [0.36, passageHeight, passageEnd - rear]],
  [[entryX + halfPassage + 0.18, passageHeight / 2, (rear + passageEnd) / 2], [0.36, passageHeight, passageEnd - rear]],
  [[entryX, passageHeight / 2, passageEnd], [entryWidth + 0.7, passageHeight, 0.5]],
  [[entryX + 0.42, 1.7, baffleZ], [3.35, 3.4, 0.55]],
]

function obstacle([[x, y, z], [w, h, d]]: Box) {
  return { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2,
    minZ: z - d / 2, maxZ: z + d / 2 }
}

function curvedBounds(start: number, end: number, step: number, front: (x: number) => number,
  halfDepth: number, height: number): Box[] {
  const count = Math.ceil((end - start) / step)
  return Array.from({ length: count }, (_, index) => {
    const a = start + (end - start) * index / count
    const b = start + (end - start) * (index + 1) / count
    const z = front((a + b) / 2)
    return [[(a + b) / 2, height / 2, z], [b - a + 0.04, height, 2 * halfDepth + Math.abs(front(b) - front(a))]]
  })
}

const windowBounds = curvedBounds(-hallHalfWidth, hallHalfWidth, 0.95, windowFront, 0.12, 4)
const guards = curvedBounds(-hallHalfWidth, hallHalfWidth, 0.85, railFront, 0.065, railHeight)
const benchSpan = bench.r * Math.sin(bench.angle)
const benchBounds = curvedBounds(bench.x - benchSpan, bench.x + benchSpan, 0.82,
  x => bench.z + bench.r - Math.sqrt(bench.r ** 2 - (x - bench.x) ** 2), 0.29, 0.79)
export const bases: readonly Box[] = [
  ...ribs.flatMap((z) => [-1, 1].map((side): Box =>
    [[side * ribBaseX, 0.78, z], [1.02, 1.56, 0.69]])),
  ...southInstrumentBays.map((x): Box => [[x, .47, rear - .34], [3.92, .94, .58]]),
  ...entrances.filter(e => !openDoor(e.z)).map(({ side, z }): Box => [[side * (hallHalfWidth - 0.38), 1.93, z], [0.65, 3.86, 4.05]]),
  ...consoles.map(({ x, z }): Box => [[x, 0.61, z], [1.84, 1.22, 0.82]]),
]
const instrumentBounds: readonly Box[] = [
  [[armillary.x, 1.43, armillary.z], [1.72, 2.86, 1.72]],
  [[telescope.x, 1.34, telescope.z - 0.17], [1.4, 2.68, 1.62]],
]
const blockers = [...wallBoxes, ...windowBounds, ...guards, ...bases, ...shell, ...vestibule, ...foundations, ...galleryBounds, ...equipment, ...labs.flatMap(l => l.blockers)]
export const collision: WorldCollisionData = {
  floors: [hallFloor, passageFloor, ...labs.flatMap(l => l.floors), ...promenade],
  obstacles: [...blockers, ...labs.map(l => l.consoleBox), ...instrumentBounds, ...benchBounds, ...seatBoxes, ...rails, ...plinth].map(obstacle),
  ceilings: [doorCeiling, { ...passageFloor, minZ: rear - 0.24, bottomY: passageHeight }, ...labs.map(l => l.ceiling)],
  occluders: blockers.map(boxBounds),
}

export const targets: readonly WorldInspectable[] = [
  ...labs.map(l => ({ ...l.target, instrumentId: l.target.id })),
  { id: 'last-experiment', instrumentId: 'last-experiment', name: 'Inspect the transit instrument', message: '',
    bounds: boxBounds([[dialX, 1.77, hallZ], [1.58, 1.92, 1.92]]) },
  {
    id: 'horizon-bench', name: 'Sit at the meridian bench', message: '',
    bounds: boxBounds([[seatPoint[0], .46, seatPoint[2]], [1.05, .81, 2.36]]),
    seat: { position: seatPoint, target: blackHoleCenter, freeLook: true, label: 'On the Event Horizon Walk' },
  },
  {
    id: 'armillary-sphere',
    name: 'Inspect armillary sphere',
    message: 'The brass rings track a reference sky. The smallest sphere marks where the observer stands.',
    bounds: boxBounds(instrumentBounds[0]),
  },
  {
    id: 'observation-bench',
    name: 'Sit at the observation bench',
    message: '',
    bounds: boxBounds([[bench.x, 0.48, bench.z + 0.24], [benchSpan * 2, 0.76, 0.86]]),
    seat: {
      position: [bench.x, 1.23, bench.z - 0.015],
      target: blackHoleCenter,
      freeLook: true,
      label: 'Watching the accretion disk',
    },
  },
]
