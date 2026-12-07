import { BufferGeometry, Euler, Float32BufferAttribute, Vector3 } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import { surfaceProjection } from './receiverMaterials'
import { addExteriorCables } from './cables'
import { bakeLightwell } from './bakedLighting'
import { exteriorPiers, type Triplet } from './layout'

const concrete = '#74828a'
const darkConcrete = '#53646f'
const paleConcrete = '#8a999f'

function cast(batch: StaticGeometry, center: Triplet, size: Triplet, bevel: number, color: string, rotation?: Triplet) {
  batch.chamferBox(center, size, bevel, color, rotation)
}

function addPiers(batch: StaticGeometry) {
  for (const [index, [x, z, width, depth]] of exteriorPiers.entries()) {
    const base = index < 4 ? -34 : -38
    const cap = [28, 42, 31, 25, 48, 29, 43, 35, 26][index]
    const breaks = [base, -19 + index % 3, -7, 5.85, 14.3 + index % 2 * 2, cap]
    for (let section = 1; section < breaks.length; section++) {
      const bottom = breaks[section - 1]
      const top = breaks[section]
      const height = top - bottom
      const y = (top + bottom) / 2
      const tint = (section + index) % 4 === 0 ? '#64747d' : concrete
      cast(batch, [x, y, z], [width, height - 0.066, depth], 0.09, tint)
      const face = z + depth / 2
      if (index < 5) {
        // Front cheeks leave a deep central reveal between the cast ribs.
        const shoulder = width * (index % 2 === 0 ? 0.27 : 0.21)
        for (const side of [-1, 1]) {
          cast(batch, [x + side * (width - shoulder) * 0.445, y - 0.01, face + 0.093],
            [shoulder, height - 0.092, 0.55 + (side === 1 && index === 1 ? 0.25 : 0)], 0.085,
            side === -1 ? paleConcrete : '#6c7b84')
        }
        if (section === 2 || section === 4) {
          cast(batch, [x + width * 0.034, y + height * 0.05, face + 0.048],
            [width * 0.31, height * 0.66, 0.102], 0.036, darkConcrete)
          batch.box([x + width * 0.18, y + height * 0.05, face + 0.117],
            [0.075, height * 0.64, 0.058], '#8a9394')
        }
      }
      // A stepped collar marks the transfer into the next pour.
      if ((section === 2 && index !== 2) || (section === 5 && index < 4)) {
        cast(batch, [x, top - 0.32, z], [width + 0.36, 0.59, depth + 0.32], 0.075, '#65757d')
      }
    }
    if (index === 0 || index === 3 || index === 7) {
      cast(batch, [x - width * 0.31, 18 - index, z - depth * 0.54],
        [width * 0.75, 12 + index, depth * 0.44], 0.15, '#60717c')
    }
  }
}

function addSpans(batch: StaticGeometry) {
  cast(batch, [-3.14, 13.55, -11.85], [14.4, 2.39, 3.35], 0.18, '#76888f', [0, 0.28, 0])
  cast(batch, [-3.22, 12.32, -11.91], [13.6, 0.54, 2.74], 0.07, darkConcrete, [0, 0.28, 0])
  cast(batch, [10.02, 16.55, -14.55], [15.75, 2.32, 3.01], 0.16, '#7e8c94')
  cast(batch, [10.38, 15.36, -14.48], [13.0, 0.57, 2.19], 0.09, darkConcrete)
  cast(batch, [19.38, 19.75, -8.57], [13.2, 2.89, 3.75], 0.20, '#788a92', [0, -1.02, 0])
  cast(batch, [3.61, 11.7, -12.9], [3.75, 0.72, 4.8], 0.1, paleConcrete)
  cast(batch, [16.38, -12.75, -13.9], [5.1, 1.16, 4.35], 0.13, '#667b86')
  cast(batch, [9.8, -20.2, -14.64], [14.1, 2.22, 3.1], 0.16, darkConcrete)
}

function addSuspendedFrame(batch: StaticGeometry, center: Triplet, rotation: Triplet, scale: number) {
  const orientation = new Euler(...rotation)
  const origin = new Vector3(...center)
  const spar = (at: Triplet, size: Triplet, color: string) => cast(batch,
    new Vector3(...at).multiplyScalar(scale).applyEuler(orientation).add(origin).toArray(),
    size.map((length) => length * scale) as Triplet, 0.12 * scale, color, rotation)
  for (const side of [-1, 1]) {
    spar([side * 5.1, 0, 0], [1.46, 15.4, 2.1], '#8a9ea7')
    spar([side * 5.1, 0, 1.13], [0.7, 15.4, 0.26], '#a3afb2')
    spar([0, side * 7, 0], [10.1, 1.28, 2.1], '#8398a4')
  }
  spar([0, -1.9, 0], [10.1, 0.94, 1.64], '#768f9d')
  spar([1.82, 2.75, -0.15], [0.95, 8.9, 1.68], '#879daa')
}

function buildFarStructures() {
  const batch = new StaticGeometry(surfaceProjection.distantCast)
  addSuspendedFrame(batch, [22.8, 5.4, -29], [0.14, -0.25, -0.59], 1.38)
  addSuspendedFrame(batch, [40, 18, -62], [-0.11, 0.39, 0.29], 2.05)
  addSuspendedFrame(batch, [-31, -17, -83], [0.23, 0.21, 0.58], 2.64)
  for (const [x, z, height, width] of [[-40, -64, 95, 5.4], [-18, -88, 117, 8.2], [24, -99, 102, 10], [58, -76, 90, 9]]) {
    cast(batch, [x, 10, z], [width, height, width * 0.79], 0.19, '#738997')
    cast(batch, [x + width * 0.24, 12, z + width * 0.41], [width * 0.28, height - 4, width * 0.16],
      0.14, '#9eaeb7')
  }
  cast(batch, [-27, 30, -72], [33, 3.8, 5.9], 0.23, '#7b919e', [0, 0.44, 0])
  cast(batch, [40.3, -26, -88.5], [41.4, 4, 7.1], 0.27, '#8597a5', [0, -0.64, 0])
  return batch.finish()
}

const stair = { x: 11.2, z: -8.9, inner: 2.02, outer: 4.48, rise: 0.218, turn: 0.111 }

function tread(angle: number, top: number, outer: number) {
  const start = angle - stair.turn * 0.51
  const end = angle + stair.turn * 0.51
  const points: number[] = []
  const indices: number[] = []
  const levels = [
    [top - 0.415, 0.057], [top - 0.35, 0], [top - 0.041, 0], [top, 0.04],
  ].map(([y, bevel]) => [
    [stair.inner + bevel, start], [stair.inner + bevel, end],
    [outer - bevel, end], [outer - bevel, start],
  ].map(([radius, theta]): Triplet => [
    stair.x + Math.cos(theta) * radius, y, stair.z + Math.sin(theta) * radius,
  ]))
  function quad(a: Triplet, b: Triplet, c: Triplet, d: Triplet) {
    const first = points.length / 3
    points.push(...a, ...b, ...c, ...d)
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  quad(levels[0][3], levels[0][2], levels[0][1], levels[0][0])
  for (let ring = 0; ring < levels.length - 1; ring++) {
    for (let edge = 0; edge < 4; edge++) {
      const next = (edge + 1) % 4
      quad(levels[ring][edge], levels[ring][next], levels[ring + 1][next], levels[ring + 1][edge])
    }
  }
  quad(levels[3][0], levels[3][1], levels[3][2], levels[3][3])
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function buildStaircase() {
  const colors = ['#86969d', '#83949a', '#7b8e95', '#85959c']
  const flights = []
  // Merge in vertical bands so the renderer can discard the runs above or below the aperture.
  for (let band = 0; band < 5; band++) {
    const batch = new StaticGeometry(surfaceProjection.distantCast)
    for (let offset = 0; offset < 42; offset++) {
      const index = band * 42 + offset
      const angle = 1.65 + (index - 104) * stair.turn
      const y = (index - 104) * stair.rise
      batch.add(tread(angle, y, stair.outer), [0, 0, 0], colors[index % colors.length],
        undefined)
    }
    flights.push(bakeLightwell(batch.finish(), 'stair'))
  }
  return flights
}

export function buildExterior() {
  const concreteBatch = new StaticGeometry(surfaceProjection.distantCast)
  const cables = new StaticGeometry()
  addPiers(concreteBatch)
  addSpans(concreteBatch)
  addExteriorCables(cables)
  return {
    concrete: bakeLightwell(concreteBatch.finish(), 'pier'), distant: bakeLightwell(buildFarStructures(), 'distant'),
    staircase: buildStaircase(), cables: cables.finish(),
  }
}
