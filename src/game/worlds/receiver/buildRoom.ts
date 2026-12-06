import {
  CatmullRomCurve3, CylinderGeometry, Euler, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import { cabinet, chair, desk, exit, floors, parapets, radio, walls, type Box, type Triplet } from './layout'

const concrete = '#657782'
const recess = '#222d33'
const steel = '#40494a'
const black = '#14191a'
const wood = '#795c3f'
const amber = '#eead64'

export function buildRoom() {
  const masonry = new StaticGeometry()
  const props = new StaticGeometry()
  const glow = new StaticGeometry()
  const random = randomGenerator(246)
  const slab = ([at, size]: Box, color = concrete) => masonry.box(at, size, color, undefined, true)
  const cable = (points: Triplet[], radius: number, segments = 28, color = black) => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
    props.add(new TubeGeometry(curve, segments, radius, 5), [0, 0, 0], color)
  }

  for (const { minX, maxX, minZ, maxZ } of floors) {
    slab([[(minX + maxX) / 2, -0.61, (minZ + maxZ) / 2], [maxX - minX, 1.14, maxZ - minZ]], '#414d54')
    for (let x = minX; x < maxX; x += 1.5) {
      for (let z = minZ; z < maxZ; z += 1.5) {
        const width = Math.min(1.5, maxX - x)
        const depth = Math.min(1.5, maxZ - z)
        slab([[x + width / 2, -0.027, z + depth / 2], [width - 0.018, 0.054, depth - 0.018]],
          ['#708088', '#687982', '#74838a', '#63747c'][Math.floor(random() * 4)])
      }
    }
  }
  walls.forEach((box, index) => slab(box, index >= 6 ? '#52616a' : concrete))
  parapets.forEach((box) => {
    slab(box, '#596b73')
    const [[x, , z], [width, , depth]] = box
    slab([[x, 0.91, z], [width + 0.035, 0.085, depth + 0.035]], '#829096')
  })
  slab([[-2.85, 4.13, -0.2], [6.3, 0.76, 9.4]], '#57636a')
  slab([[3.15, 4.13, 3.02], [5.7, 0.76, 2.96]], '#5d6d75')
  slab([[-8.26, 3.1, 3.53], [4.51, 0.28, 1.96]], '#48575e')
  for (const z of [-3.6, -0.6, 2.35]) {
    slab([[-3.04, 3.65, z], [5.95, 0.36, 0.28]], '#46535a')
  }
  for (const z of [-3.4, -2, -0.6, 0.8, 2.14]) {
    masonry.box([-5.593, 1.87, z], [0.015, 3.72, 0.022], '#48555c')
    for (const y of [0.43, 1.85, 3.26]) props.box([-5.588, y, z + 0.14], [0.022, 0.045, 0.045], recess)
  }
  for (const x of [-8.65, -6.95]) {
    props.box([x, 2.94, 3.5], [0.76, 0.075, 0.18], recess)
    glow.box([x, 2.897, 3.5], [0.63, 0.015, 0.09], '#98bac6')
  }

  props.box(...desk, wood)
  for (const z of [-1.57, 0.01]) {
    props.box([-5.02, 0.36, z], [0.91, 0.72, 0.47], '#3b352e')
    for (const y of [0.27, 0.44, 0.61]) {
      props.box([-4.55, y, z], [0.04, 0.14, 0.43], wood)
      props.box([-4.517, y, z], [0.04, 0.025, 0.17], steel)
    }
  }
  props.box(...chair, '#886e52')
  props.box([-3.24, 0.78, -0.24], [0.13, 0.62, 0.63], '#705c48', [0, 0, -0.14])
  props.box([-3.52, 0.23, -0.24], [0.1, 0.42, 0.1], steel)
  for (const angle of [0, Math.PI / 2]) props.box([-3.52, 0.1, -0.24], [0.59, 0.07, 0.085], steel, [0, angle, 0])
  for (const z of [-0.56, 0.08]) {
    props.box([-3.52, 0.64, z], [0.48, 0.065, 0.065], '#6f5940')
    props.box([-3.34, 0.56, z], [0.06, 0.2, 0.052], steel)
  }

  props.box(...radio, '#363c38')
  props.box([-4.787, 1.16, -1.33], [0.027, 0.535, 0.93], '#8c7959')
  props.box([-4.765, 1.22, -1.49], [0.028, 0.32, 0.53], black)
  props.box([-4.745, 1.22, -1.49], [0.015, 0.25, 0.46], '#183b37')
  const waveform: Triplet[] = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30
    return [-4.735, 1.22 + Math.sin(t * 28) * Math.sin(t * Math.PI) * 0.074, -1.70 + t * 0.42]
  })
  glow.add(new TubeGeometry(new CatmullRomCurve3(waveform.map((p) => new Vector3(...p))), 35, 0.004, 4),
    [0, 0, 0], '#72c2af')
  for (const y of [1.04, 1.32]) {
    props.add(new CylinderGeometry(y > 1.2 ? 0.085 : 0.046, y > 1.2 ? 0.085 : 0.046, 0.073, 12),
      [-4.72, y, -1.02], '#5e5b4b', [0, 0, Math.PI / 2])
  }
  for (let i = 0; i < 5; i++) props.box([-4.765, 0.988, -1.73 + i * 0.095], [0.041, 0.028, 0.042], '#2a302b')
  glow.box([-4.748, 1.1, -0.93], [0.02, 0.023, 0.023], amber)
  props.box([-4.78, 0.856, -0.58], [0.38, 0.017, 0.31], '#c9b99a', [0, -0.16, 0])
  for (let i = 0; i < 5; i++) props.box([-4.78 + i * 0.043, 0.867, -0.58], [0.009, 0.002, 0.19], '#7e715d',
    [0, -0.16, 0])
  props.box([-4.7, 0.86, 0.17], [0.26, 0.025, 0.37], '#a39072', [0, 0.19, 0])
  props.add(new CylinderGeometry(0.056, 0.047, 0.12, 12, 1, true), [-4.67, 0.904, -0.24], '#b3976a')
  props.add(new TorusGeometry(0.032, 0.008, 5, 12), [-4.615, 0.916, -0.24], '#b3976a')

  props.add(new CylinderGeometry(0.135, 0.15, 0.045, 14), [-5.27, 0.868, 0.14], '#65513a')
  cable([[-5.27, 0.88, 0.14], [-5.37, 1.27, 0.12], [-5.24, 1.63, 0.03], [-4.96, 1.58, -0.09]], 0.026, 10, '#786445')
  props.add(new CylinderGeometry(0.08, 0.198, 0.17, 16, 1, true), [-4.94, 1.55, -0.10], '#594a37', [0, 0, 0.34])
  glow.add(new CylinderGeometry(0.169, 0.169, 0.025, 16), [-4.914, 1.47, -0.10], '#ffd69a', [0, 0, 0.34])

  const [[cx, cy, cz], [cw, ch, cd]] = cabinet
  props.box([cx, cy, cz + 0.19], [cw, ch, 0.12], recess)
  for (const x of [cx - cw / 2 + 0.04, cx - 0.06, cx + cw / 2 - 0.04]) {
    props.box([x, cy, cz], [0.08, ch, cd], steel)
  }
  for (const y of [0.06, 0.49, 0.96, 1.45, 2.02]) {
    props.box([cx, y, cz], [cw, 0.075, cd], steel)
    if (y >= 2) continue
    for (let i = 0; i < 8; i++) {
      props.box([cx - 0.96 + i * 0.106, y + 0.18, cz - 0.08],
        [0.062 + random() * 0.03, 0.23 + random() * 0.07, 0.24], ['#797568', '#4a5451', '#978a70'][i % 3])
    }
    props.box([cx + 0.52, y + 0.16, cz], [0.92, 0.23, 0.48], '#414847')
    props.box([cx + 0.52, y + 0.17, cz - 0.26], [0.25, 0.024, 0.035], '#7e8176')
  }

  const [[ex, , ez]] = exit
  props.box([ex, 1.29, ez], [1.75, 2.58, 0.31], '#37464e')
  props.box([ex, 1.28, ez - 0.167], [1.44, 2.32, 0.035], '#455961')
  props.box([ex + 0.53, 1.23, ez - 0.21], [0.048, 0.32, 0.07], '#8b9a9b')
  for (const sign of [-1, 1]) {
    props.box([ex + sign * 0.99, 1.29, ez - 0.17], [0.22, 2.58, 0.15], '#585649')
    glow.box([ex + sign * 0.97, 1.31, ez - 0.256], [0.065, 2.3, 0.026], '#e6ad70')
  }
  props.box([ex, 2.57, ez - 0.2], [2.32, 0.16, 0.21], steel)

  for (let i = 0; i < 5; i++) {
    const offset = i * 0.062
    cable([[-6.35, 0.036, 3.96 + offset], [-3.07, 0.036, 3.86 + offset],
      [-2.58 - offset, 0.036, 2.8], [-2.56 - offset, 0.036, 0.66],
      [-1.56, 0.036, -0.24 - offset], [1.85, 0.036, -0.43 - offset],
      [3.55 + offset, 0.036, 0.45], [5.62, 0.036, 1.8 + offset],
      [5.70, 0.92, 1.91 + offset], [6.16, 0.94, 1.99 + offset], [6.68, -1.6, 2.29 + offset]],
      0.026, 56, i % 2 ? '#273035' : '#161d21')
  }
  for (let i = 0; i < 3; i++) {
    cable([[-5.53, 4.1, -3.42 + i * 0.19], [-5.42, 2.1, -2.86 + i * 0.19],
      [-5.48, 0.2, -1.52 + i * 0.19], [-5.25, 0.035, 0.35 + i * 0.07]], 0.029, 23)
  }
  return { masonry: masonry.finish(), props: props.finish(), glow: glow.finish() }
}

export const staircase = { x: 11.7, z: -8.2, radius: 3.35 }

export function buildExterior() {
  const concreteBatch = new StaticGeometry()
  const wires = new StaticGeometry()
  const piers = [
    [-9.6, -10.5, 3.35, 3.0], [3.5, -14.7, 2.55, 3.25],
    [16.4, -14.0, 3.2, 4.0], [23, -2.8, 4.1, 4.8],
    [-22.5, -32, 6, 6], [-10.5, -38, 3.6, 4.5], [18, -43, 5.3, 6],
    [29.5, -51, 7.5, 7.5], [45, -27, 5.2, 7.4],
  ]
  for (const [x, z, width, depth] of piers) {
    for (let y = -26; y <= 32; y += 5.8) {
      concreteBatch.box([x, y, z], [width, 5.73, depth], '#4f6471', undefined, true)
      concreteBatch.box([x - width * 0.3, y, z + depth * 0.52], [width * 0.17, 5.78, 0.22], '#6c8189', undefined, true)
      concreteBatch.box([x + width * 0.17, y, z + depth * 0.51], [width * 0.34, 5.72, 0.14], '#3b4d58', undefined, true)
    }
  }
  concreteBatch.box([-3, 13.2, -12.9], [16.2, 2.6, 4], '#627783', undefined, true)
  concreteBatch.box([14.4, 17.4, -13.7], [22.5, 2.4, 3.3], '#677d89', undefined, true)
  concreteBatch.box([13.4, -13.7, -14], [22.8, 2.5, 3.8], '#566e7b', undefined, true)
  const frame = new Euler(0.18, -0.26, -0.58)
  for (const [x, y, width, height] of [[-5, 0, 1.4, 13], [5, 0, 1.4, 13], [0, 6, 11, 1.4], [0, -6, 11, 1.4], [0, 0, 11, 0.76]]) {
    const at = new Vector3(x, y, 0).applyEuler(frame).add(new Vector3(22, 4, -25))
    concreteBatch.box([at.x, at.y, at.z], [width, height, 1.7], '#8299a4', [frame.x, frame.y, frame.z], true)
  }

  const { x, z, radius } = staircase
  for (let i = 0; i < 106; i++) {
    const angle = i * 0.123 + 0.9
    const y = -10.8 + i * 0.204
    const at: Triplet = [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius]
    concreteBatch.box(at, [3.06, 0.37, 0.53], i % 4 === 0 ? '#748690' : '#627883', [0, -angle, 0], true)
  }
  concreteBatch.box([8.24, -1.55, -5.35], [3.5, 0.52, 2.6], '#758992', undefined, true)
  concreteBatch.box([12.7, 7.53, -11.47], [3.6, 0.61, 2.2], '#758992', undefined, true)

  for (let i = 0; i < 4; i++) {
    const o = i * 0.21
    const curves: Triplet[][] = [
      [[-5.7 + o, 9, -8.5], [-2.5 + o, 2.7, -9.5], [2.9 + o, -0.55, -11.7], [7.5 + o, 3.3, -12.8], [9 + o, 9.5, -13.8]],
      [[5.9, 1.25 + o, 1.98 + o], [8.2, -5.4 + o, 0.76], [14.5, -7.8 + o, -1.7], [20.3, -0.8 + o, -3.6], [22.6, 9 + o, -4.2]],
      [[-13.2, 8 + o, -22], [-5.2, -1.4 + o, -24.5], [4.5, -4.9 + o, -27.5], [12, 4.5 + o, -31]],
    ]
    for (const points of curves) {
      const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
      wires.add(new TubeGeometry(path, 32, 0.056, 5), [0, 0, 0], '#27343d')
    }
  }
  return { concrete: concreteBatch.finish(), wires: wires.finish() }
}
