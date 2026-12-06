import {
  CatmullRomCurve3, CylinderGeometry, LatheGeometry, Quaternion, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector2, Vector3,
} from 'three'
import { randomGenerator, type StaticGeometry } from '../../rendering/staticGeometry'
import { cabinet, chair, desk, radio, type Triplet } from './layout'

const graphite = '#303635'
const brass = '#a18b66'
const paleMetal = '#a39e8c'
const leather = '#62543e'
const shaftY = new Vector3(0, 1, 0)

function rod(batch: StaticGeometry, from: Triplet, to: Triplet, radius: number, color: string, sides = 8) {
  const start = new Vector3(...from)
  const end = new Vector3(...to)
  const axis = end.clone().sub(start)
  const geometry = new CylinderGeometry(radius, radius, axis.length(), sides)
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(shaftY, axis.normalize()))
  batch.add(geometry, start.lerp(end, 0.5).toArray(), color)
}

function pipe(batch: StaticGeometry, points: Triplet[], radius: number, color: string, segments = 13) {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
  batch.add(new TubeGeometry(path, segments, radius, 5), [0, 0, 0], color)
}

function axial(batch: StaticGeometry, at: Triplet, radius: number, depth: number, color: string, sides = 12) {
  batch.add(new CylinderGeometry(radius, radius, depth, sides), at, color, [0, 0, Math.PI / 2])
}

function addDesk(wood: StaticGeometry, metal: StaticGeometry) {
  const [center, size] = desk
  wood.chamferBox(center, size, 0.026, '#946747', undefined, true)
  // A band of exposed end grain follows the working edge.
  wood.box([-4.396, 0.775, -0.77], [0.009, 0.027, 2.19], '#ba8d65', undefined, true)
  wood.chamferBox([-5.35, 0.55, -0.77], [0.13, 0.47, 1.88], 0.015, '#594534', undefined, true)
  for (const z of [-1.57, 0.01]) {
    wood.chamferBox([-5.02, 0.375, z], [0.91, 0.68, 0.47], 0.025, '#735237', undefined, true)
    metal.box([-5.02, 0.034, z], [0.80, 0.064, 0.39], '#3b3934')
    for (const [y, height] of [[0.205, 0.20], [0.405, 0.165], [0.58, 0.15]]) {
      wood.chamferBox([-4.552, y, z], [0.055, height, 0.415], 0.012, '#9a7050', undefined, true)
      rod(metal, [-4.526, y, z - 0.092], [-4.484, y, z - 0.092], 0.014, brass)
      rod(metal, [-4.526, y, z + 0.092], [-4.484, y, z + 0.092], 0.014, brass)
      rod(metal, [-4.485, y, z - 0.102], [-4.485, y, z + 0.102], 0.012, paleMetal)
    }
  }
}

function addChair(props: StaticGeometry, metal: StaticGeometry) {
  const [[x, , z]] = chair
  props.chamferBox([x, 0.465, z], [0.64, 0.146, 0.62], 0.057, leather)
  props.chamferBox([x - 0.012, 0.505, z], [0.59, 0.079, 0.574], 0.03, '#887358')
  const tilt: Triplet = [0, 0, -0.16]
  props.chamferBox([x + 0.242, 0.80, z], [0.14, 0.51, 0.61], 0.055, '#534938', tilt)
  props.chamferBox([x + 0.187, 0.81, z], [0.105, 0.446, 0.54], 0.044, '#7d694d', tilt)
  pipe(props, [[x + 0.282, 0.608, z - 0.222], [x + 0.322, 0.834, z - 0.25],
    [x + 0.344, 0.987, z - 0.188], [x + 0.345, 0.994, z],
    [x + 0.344, 0.987, z + 0.188], [x + 0.322, 0.834, z + 0.25],
    [x + 0.282, 0.608, z + 0.222]], 0.007, '#796b54', 19)
  rod(metal, [x + 0.225, 0.40, z], [x + 0.246, 0.68, z], 0.034, graphite)
  rod(metal, [x, 0.09, z], [x, 0.44, z], 0.051, graphite, 12)
  rod(metal, [x, 0.29, z], [x, 0.40, z], 0.033, '#8d8d80', 12)
  for (let foot = 0; foot < 5; foot++) {
    const angle = foot * Math.PI * 2 / 5
    const endX = x + Math.cos(angle) * 0.268
    const endZ = z + Math.sin(angle) * 0.268
    rod(metal, [x, 0.115, z], [endX, 0.065, endZ], 0.029, '#555956')
    props.add(new CylinderGeometry(0.034, 0.034, 0.041, 10),
      [endX, 0.039, endZ], '#292827', [Math.PI / 2, angle, 0])
  }
  for (const side of [-1, 1]) {
    const edge = z + side * 0.281
    pipe(metal, [[x + 0.197, 0.435, edge], [x + 0.224, 0.57, edge],
      [x + 0.128, 0.661, edge], [x - 0.235, 0.661, edge]], 0.017, '#696760', 9)
    props.chamferBox([x - 0.039, 0.677, edge], [0.41, 0.053, 0.07], 0.019, '#655341')
  }
}

function addRadio(props: StaticGeometry, metal: StaticGeometry, glow: StaticGeometry) {
  const [[, y, z], [, height, width]] = radio
  metal.chamferBox([-5.098, y, z], [0.493, height, width], 0.027, '#414643')
  metal.chamferBox([-4.839, y, z], [0.043, height - 0.053, width - 0.055], 0.015, '#897b63')
  const front = -4.817
  const screenZ = z - 0.172
  const screenY = y + 0.045
  // Four raised lips surround a recessed face and separate it from the instrument panel.
  for (const edge of [-1, 1]) {
    metal.chamferBox([front + 0.016, screenY + edge * 0.139, screenZ],
      [0.041, 0.042, 0.488], 0.009, '#51483a')
    metal.chamferBox([front + 0.016, screenY, screenZ + edge * 0.227],
      [0.041, 0.245, 0.038], 0.009, '#51483a')
  }
  props.chamferBox([front + 0.006, screenY, screenZ], [0.013, 0.242, 0.413], 0.005, '#18352f')
  for (let col = -3; col <= 3; col++) {
    glow.box([front + 0.013, screenY, screenZ + col * 0.049], [0.001, 0.207, 0.002], '#314b43')
  }
  for (const offset of [-0.076, -0.038, 0, 0.038, 0.076]) {
    glow.box([front + 0.014, screenY + offset, screenZ], [0.001, 0.002, 0.376], '#314b43')
  }
  const signal: Triplet[] = Array.from({ length: 23 }, (_, i) => {
    const t = i / 22
    return [front + 0.017, screenY + Math.sin(t * 27) * Math.sin(t * Math.PI) * 0.064, screenZ + (t - 0.5) * 0.376]
  })
  pipe(glow, signal, 0.0029, '#a9cbb4', 32)

  const dialY = y + 0.091
  const dialZ = z + 0.252
  axial(metal, [front + 0.009, dialY, dialZ], 0.119, 0.025, '#555146', 22)
  axial(metal, [front + 0.046, dialY, dialZ], 0.087, 0.065, '#7d7666', 22)
  axial(metal, [front + 0.084, dialY, dialZ], 0.071, 0.014, '#a7a093', 22)
  for (let notch = 0; notch < 17; notch++) {
    const angle = -2.32 + notch * 0.29
    metal.box([front + 0.024, dialY + Math.cos(angle) * 0.106, dialZ + Math.sin(angle) * 0.106],
      [0.004, 0.014, 0.003], '#c2aa78', [angle, 0, 0])
  }
  metal.box([front + 0.093, dialY + 0.049, dialZ - 0.017], [0.004, 0.018, 0.005], graphite, [-0.3, 0, 0])
  for (const [index, offset] of [0.14, 0.244, 0.35].entries()) {
    const knob = [front + 0.025, y - 0.113, z + offset] as Triplet
    axial(metal, knob, 0.033 - index * 0.003, 0.045, index === 0 ? brass : graphite, 12)
    metal.box([front + 0.05, knob[1] + 0.01, knob[2]], [0.005, 0.011, 0.005], paleMetal)
  }
  for (let index = 0; index < 5; index++) {
    const toggleZ = z - 0.336 + index * 0.078
    axial(metal, [front + 0.01, y - 0.181, toggleZ], 0.021, 0.012, graphite, 8)
    rod(metal, [front + 0.017, y - 0.181, toggleZ], [front + 0.044, y - 0.165, toggleZ],
      0.007, paleMetal, 6)
  }
  for (const [offset, color] of [[0.169, '#d3975b'], [0.226, '#a9ab76'], [0.283, '#644139']] as const) {
    axial(metal, [front + 0.008, y - 0.202, z + offset], 0.013, 0.013, graphite, 8)
    axial(glow, [front + 0.017, y - 0.202, z + offset], 0.009, 0.006, color, 8)
  }
  for (const yz of [-1, 1]) {
    for (const zz of [-1, 1]) axial(metal, [front + 0.005, y + yz * 0.243, z + zz * 0.422], 0.011, 0.008, '#504b42', 8)
  }
  for (let vent = 0; vent < 9; vent++) {
    metal.box([-5.04 - vent * 0.025, y + 0.16, z + width / 2 + 0.001],
      [0.012, 0.121, 0.008], '#282d2c')
  }
  metal.box([-5.17, y + height / 2 + 0.004, z + 0.176], [0.15, 0.012, 0.252], '#81775f')
  axial(metal, [-5.058, y + height / 2 + 0.031, z + 0.238], 0.024, 0.018, graphite)
  glow.add(new SphereGeometry(0.037, 12, 7), [-5.06, y + height / 2 + 0.026, z + 0.238], '#d5a36c',
    undefined, [1, 0.58, 1])
}

function addLamp(metal: StaticGeometry, glow: StaticGeometry) {
  const lower: Triplet = [-5.27, 0.917, 0.15]
  const elbow: Triplet = [-5.335, 1.355, 0.035]
  const upper: Triplet = [-4.973, 1.585, -0.094]
  metal.add(new CylinderGeometry(0.126, 0.146, 0.048, 16), [-5.27, 0.87, 0.15], '#4a4235')
  metal.add(new CylinderGeometry(0.051, 0.068, 0.05, 12), [-5.27, 0.908, 0.15], '#77725b')
  for (const offset of [-0.027, 0.027]) {
    const fork = (point: Triplet): Triplet => [point[0], point[1], point[2] + offset]
    rod(metal, fork(lower), fork(elbow), 0.014, '#72624a')
    rod(metal, fork(elbow), fork(upper), 0.014, brass)
  }
  for (const joint of [lower, elbow, upper]) {
    metal.add(new CylinderGeometry(0.039, 0.039, 0.075, 12), joint, '#524737', [Math.PI / 2, 0, 0])
  }
  const shade = [
    [0.154, -0.085], [0.155, -0.063], [0.139, -0.028], [0.11, 0.015],
    [0.065, 0.062], [0.043, 0.071], [0.042, 0.112], [0.022, 0.112],
    [0.022, 0.067], [0.055, 0.056], [0.099, 0.01], [0.131, -0.038], [0.147, -0.085],
  ].map(([radius, height]) => new Vector2(radius, height))
  metal.add(new LatheGeometry(shade, 20), [-4.904, 1.545, -0.105], '#665944', [0, 0, 0.38])
  glow.add(new SphereGeometry(0.067, 12, 8), [-4.879, 1.477, -0.105], '#f9daa6', undefined, [1, 0.49, 1])
}

function addDeskObjects(props: StaticGeometry, metal: StaticGeometry) {
  const paper = ['#d1c3a0', '#e1d4b4']
  const spineZ = -0.64
  const notebookX = -4.662
  props.chamferBox([notebookX, 0.854, spineZ], [0.313, 0.018, 0.402], 0.006, '#554a3b', [0, 0.12, 0])
  for (const side of [-1, 1]) {
    props.chamferBox([notebookX, 0.868, spineZ + side * 0.089], [0.278, 0.018, 0.178], 0.007,
      paper[(side + 1) / 2], [side * 0.064, 0.12, 0])
  }
  const ink = randomGenerator(718)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 7; row++) {
      for (let word = 0; word < 4; word++) {
        props.box([notebookX - 0.104 + row * 0.034, 0.883 + word * 0.001, spineZ + side * 0.034 + side * word * 0.028],
          [0.0025, 0.0008, 0.01 + ink() * 0.013], row % 3 === 0 ? '#746b54' : '#9b8b72', [0, 0.12, 0])
      }
    }
  }
  rod(props, [-4.474, 0.856, -0.816], [-4.519, 0.857, -0.668], 0.006, '#7f4933', 7)
  const cup: Triplet = [-5.12, 0.845, -0.61]
  const ceramic = [
    [0, 0.005], [0.042, 0.005], [0.048, 0.02], [0.056, 0.109], [0.055, 0.121],
    [0.049, 0.121], [0.048, 0.105], [0.039, 0.019], [0, 0.019],
  ].map(([radius, height]) => new Vector2(radius, height))
  props.add(new LatheGeometry(ceramic, 18), cup, '#b4a27b')
  props.add(new CylinderGeometry(0.048, 0.048, 0.003, 18), [cup[0], 0.937, cup[2]], '#382a21')
  props.add(new TorusGeometry(0.035, 0.009, 6, 14), [cup[0] + 0.058, 0.912, cup[2]], '#b4a27b')

  pipe(props, [[-4.72, 0.912, -0.236], [-4.855, 0.934, -0.247],
    [-5.003, 0.921, -0.157], [-5.018, 0.921, -0.02], [-4.865, 0.934, 0.069],
    [-4.73, 0.912, 0.051]], 0.016, '#332f29')
  for (const z of [-0.22, 0.047]) {
    props.add(new CylinderGeometry(0.056, 0.061, 0.049, 14), [-4.714, 0.878, z], '#463d32')
    metal.add(new CylinderGeometry(0.050, 0.050, 0.013, 14), [-4.714, 0.907, z], '#77766b')
    props.add(new TorusGeometry(0.041, 0.014, 6, 14), [-4.714, 0.859, z], '#2a2927', [Math.PI / 2, 0, 0])
  }
  pipe(props, [[-4.675, 0.877, -0.244], [-4.603, 0.855, -0.30],
    [-4.53, 0.855, -0.26], [-4.521, 0.856, -0.156], [-4.568, 0.856, -0.126]], 0.004, '#39332e', 12)
  props.chamferBox([-4.75, 0.854, 0.237], [0.215, 0.013, 0.214], 0.004, '#57564b', [0, -0.09, 0])
  for (const z of [0.174, 0.213, 0.255, 0.291]) {
    props.box([-4.775, 0.874, z], [0.038, 0.028, 0.023], '#3c3e35')
    for (const side of [-1, 1]) {
      rod(metal, [-4.775 + side * 0.015, 0.868, z], [-4.775 + side * 0.039, 0.865, z], 0.003, brass, 5)
    }
  }
  for (const [x, z, color] of [[-4.883, 0.275, '#aa7a4b'], [-4.88, 0.199, '#6e4234'], [-4.573, 0.194, '#6b6253']] as const) {
    props.add(new CylinderGeometry(0.017, 0.017, 0.028, 8), [x, 0.861, z], color)
    rod(metal, [x - 0.026, 0.857, z], [x + 0.026, 0.857, z], 0.003, paleMetal, 5)
  }
}

export function addWorkstation(props: StaticGeometry, metal: StaticGeometry, wood: StaticGeometry, glow: StaticGeometry) {
  addDesk(wood, metal)
  addChair(props, metal)
  addRadio(props, metal, glow)
  addLamp(metal, glow)
  addDeskObjects(props, metal)
}

export function addCabinet(props: StaticGeometry, metal: StaticGeometry) {
  const [[x, , z], [width, height, depth]] = cabinet
  metal.chamferBox([x, height / 2, z + 0.199], [width, height, 0.094], 0.016, '#303738')
  for (const side of [-1, 1]) {
    metal.chamferBox([x + side * (width / 2 - 0.05), height / 2, z], [0.099, height, depth],
      0.017, '#555d5b')
  }
  for (const y of [0.052, 1.998]) {
    metal.chamferBox([x, y, z], [width, 0.104, depth], 0.016, '#555e5a')
  }
  metal.box([x + 0.04, 1.025, z], [0.056, 1.88, 0.465], '#4a544f')
  const random = randomGenerator(34)
  for (const y of [0.118, 0.57, 1.006, 1.469]) {
    metal.box([x - 0.524, y, z], [1.034, 0.054, 0.46], '#626862')
    let left = x - 0.976
    for (let index = 0; index < 10; index++) {
      const bookWidth = 0.029 + random() * 0.052
      const bookHeight = 0.237 + random() * 0.101
      const binding = ['#9e9275', '#69776b', '#645848', '#818581'][(index + Math.round(y)) % 4]
      const angle = index > 6 ? -0.10 * Math.min(index - 6, 2) : 0
      const spot: Triplet = [left + bookWidth / 2, y + 0.028 + bookHeight / 2, z - 0.035 + random() * 0.05]
      props.box(spot, [bookWidth, bookHeight, 0.26], binding, [0, 0, angle])
      props.box([spot[0] - Math.sin(angle) * 0.072, spot[1] + 0.072, spot[2] - 0.133],
        [bookWidth * 0.64, 0.032, 0.003], '#b8ac91', [0, 0, angle])
      left += bookWidth + 0.012
    }
  }
  for (const [index, y] of [0.264, 0.638, 1.012, 1.386, 1.76].entries()) {
    metal.chamferBox([x + 0.555, y, z - 0.194], [0.961, 0.338, 0.1], 0.018,
      index % 2 === 0 ? '#555d58' : '#4a5351')
    metal.box([x + 0.555, y + 0.064, z - 0.247], [0.194, 0.058, 0.009], '#99917d')
    props.box([x + 0.555, y + 0.065, z - 0.254], [0.155, 0.033, 0.006], '#bab094')
    pipe(metal, [[x + 0.454, y - 0.032, z - 0.244], [x + 0.470, y - 0.032, z - 0.279],
      [x + 0.642, y - 0.032, z - 0.279], [x + 0.656, y - 0.032, z - 0.244]], 0.011, '#aaa796', 8)
  }
}
