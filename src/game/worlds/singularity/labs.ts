import { Pendulums } from './pendulums'
import { Detector } from './optics'
import type { Box, Triplet } from '../receiver/layout'
import { boxBounds } from '../../interactions/inspect'
import { Clocks } from './clocks'

export const rooms = [
  { id: 'relativity', title: 'The Shape of Time', label: 'Compare clocks', door: -10, x: -23, z: -15.4,
    half: 8.65, back: -6, front: 9.3, desk: 4.4, side: true, color: '#efbe7b' },
  { id: 'quantum', title: 'The Nature of Observation', label: 'Operate optical bench', door: -2.2, x: -25, z: -2.2,
    half: 3.9, back: -5, front: 10.65, desk: 3.8, side: false, color: '#b8afff' },
  { id: 'chaos', title: 'The Weight of a Difference', label: 'Release pendulums', door: 5.6, x: -25, z: 8.9,
    half: 7.2, back: -5, front: 10.65, desk: 4.1, side: false, color: '#8ddfd7' },
] as const
export type Room = typeof rooms[number]
export const openRooms = rooms
export const createInstruments = () => ({ relativity: new Clocks(), quantum: new Detector(), chaos: new Pendulums() })
export type Instruments = ReturnType<typeof createInstruments>

export function world(r: Room, x: number, y: number, z: number): Triplet {
  return r.side ? [r.x + x, y, r.z + z] : [r.x + z, y, r.z - x]
}

export const labRibs = (r: Room) => [r.back + .34, r.id === 'quantum' ? -3.15 : -.65, 3.06, r.front - .39]

export function labLayout(r: Room) {
  const [minX, , minZ] = world(r, r.side ? -r.half : r.half, 0, r.back)
  const [maxX, , maxZ] = world(r, r.side ? r.half : -r.half, 0, r.front)
  const box = (x: number, y: number, z: number, w: number, h: number, d: number): Box =>
    [world(r, x, y, z), r.side ? [w, h, d] : [d, h, w]]
  const consoleBox = box(0, .68, r.desk, 2.1, 1.36, .82)
  const equipment: Box[] = []
  if (r.id === 'relativity') {
    for (const side of [-1, 1]) equipment.push(box(side * 4, 2.5, -.9, 1.58, 5, 1.58))
    for (let i = -5; i <= 5; i++) {
      const radius = Math.sqrt(2.45 ** 2 - (.42 * i) ** 2)
      equipment.push(box(0, .76, i * .42, 2 * radius, 1.52, .43))
    }
  }
  if (r.id === 'quantum') equipment.push(box(0, 1.18, 0, 5, 2.36, 1.6), box(0, 2.25, -1.63, 4.9, 4.5, .68))
  if (r.id === 'chaos') {
    for (const s of [-1, 1]) for (let i = -5; i <= 5; i++) {
      const radius = Math.sqrt(2.47 ** 2 - (.43 * i) ** 2)
      equipment.push(box(2.46 * s, 2.72, i * .43, 2 * radius, 5.44, .44))
    }
  }
  const walls: Box[] = [
    box(0, 1.6, r.back + .29, r.half * 2, 3.2, .53),
    ...labRibs(r).flatMap(z => [-1, 1].map(s => box(s * (r.half - .54), 1.7, z, 1, 3.4, .88))),
    [[minX, 4, (minZ + maxZ) / 2], [.6, 8, maxZ - minZ]],
    [[(minX + maxX) / 2, 4, minZ], [maxX - minX, 8, .6]],
    [[(minX + maxX) / 2, 4, maxZ], [maxX - minX, 8, .6]],
    [[maxX, 4, (minZ + r.door - 1.42) / 2], [.52, 8, r.door - 1.42 - minZ]],
    [[maxX, 4, (maxZ + r.door + 1.42) / 2], [.52, 8, maxZ - r.door - 1.42]],
  ]
  for (const side of [-1, 1]) walls.push([[-12.66, 1.6, r.door + side * 1.57], [4, 3.2, .3]])
  return {
    floors: [{ minX, maxX, minZ, maxZ },
      { minX: maxX, maxX: -11.4, minZ: r.door - 1.52, maxZ: r.door + 1.52 }],
    ceiling: { minX: maxX - .35, maxX: -10.64, minZ: r.door - 1.6, maxZ: r.door + 1.6, bottomY: 2.57 },
    blockers: [...walls, ...equipment], consoleBox,
    target: { id: r.id, name: r.label, bounds: boxBounds(box(0, 1, r.desk, 2.13, .98, .86)), message: '' },
  }
}

export function inside(r: Room, x: number, z: number) {
  if (x >= -10.65) return false
  if (x >= -14.35) return Math.abs(z - r.door) < 1.7
  return r.side ? z >= r.z + r.back && z <= r.z + r.front : Math.abs(z - r.z) <= r.half
}
