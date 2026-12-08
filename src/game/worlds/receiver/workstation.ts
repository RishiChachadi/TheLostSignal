import {
  CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Euler, Vector3,
} from 'three'
import { randomGenerator, type StaticGeometry } from '../../rendering/staticGeometry'
import { cabinet, desk, radio, type Triplet } from './layout'
import { axial, pipe, rod, rounded, roundedFrame } from './propGeometry'
import { addChair } from './chairGeometry'
import { lampBulb } from './practicalLamp'

const graphite = '#303635'
const brass = '#bc9c6d'
const paleMetal = '#bcb8a8'
export function addDesk(wood: StaticGeometry, metal: StaticGeometry, hardware: StaticGeometry, props: StaticGeometry) {
  const [center, size] = desk
  rounded(wood, center, size, 0.022, '#946d51', undefined, 2)
  wood.chamferBox([-4.400, 0.776, -0.77], [0.022, 0.051, 2.192], 0.008, '#89644b')
  wood.chamferBox([-5.31, 0.552, -0.77], [0.091, 0.377, 1.85], 0.012, '#63503b')
  wood.chamferBox([-5.045, 0.692, -0.77], [0.68, 0.091, 1.106], 0.013, '#6d513b')
  for (const z of [-1.57, 0.01]) {
    wood.chamferBox([-5.02, 0.375, z], [0.91, 0.67, 0.47], 0.017, '#73523b')
    wood.chamferBox([-5.015, 0.063, z], [0.82, 0.092, 0.415], 0.013, '#574633')
    metal.box([-4.557, 0.412, z], [0.040, 0.596, 0.392], '#30251e')
    for (const side of [-1, 1]) {
      wood.chamferBox([-4.532, 0.391, z + side * 0.207], [0.053, 0.552, 0.039], 0.009, '#795a43')
    }
    for (const [y, height] of [[0.219, 0.18], [0.410, 0.177], [0.583, 0.154]]) {
      wood.chamferBox([-4.542, y, z], [0.049, height, 0.377], 0.008, '#987053')
      const inset = 0.078
      for (const side of [-1, 1]) {
        axial(hardware, [-4.514, y, z + side * inset], 0.012, 0.010, '#886b4a', 8)
      }
      pipe(hardware, [[-4.515, y, z - inset], [-4.479, y - 0.014, z - inset * 0.80],
        [-4.472, y - 0.019, z], [-4.479, y - 0.014, z + inset * 0.80], [-4.515, y, z + inset]],
      0.006, '#b09976', 8)
    }
  }
  // A few surface cuts sit flush with the top and follow its working edge.
  props.box([-4.452, 0.8452, -0.235], [0.0013, 0.0006, 0.071], '#74503a', [0, -0.14, 0])
  props.box([-4.467, 0.8452, -0.285], [0.0009, 0.0006, 0.046], '#ad8766', [0, 0.16, 0])
  props.box([-4.496, 0.8452, 0.120], [0.0014, 0.0006, 0.084], '#785940', [0, -0.22, 0])
}

export function addRadio(bakelite: StaticGeometry, metal: StaticGeometry, hardware: StaticGeometry, glow: StaticGeometry) {
  const [[, y, z], [, height, width]] = radio
  rounded(metal, [-5.098, y, z], [0.493, height, width], 0.031, '#3f4641')
  rounded(metal, [-4.839, y, z], [0.043, height - 0.053, width - 0.055], 0.013, '#867b65')
  roundedFrame(metal, [-4.817, y, z], 0.917, 0.540, [0.880, 0.507], 0.005, 0.023, '#655d4d')
  for (const x of [-5.222, -4.97]) {
    for (const side of [-1, 1]) {
      bakelite.chamferBox([x, 0.8565, z + side * 0.346], [0.083, 0.023, 0.122], 0.008, '#2c2925')
    }
  }
  const front = -4.817
  const screenZ = z - 0.172
  const screenY = y + 0.045
  roundedFrame(bakelite, [front + 0.017, screenY, screenZ], 0.490, 0.307, [0.413, 0.240], 0.024, 0.033, '#4c4538')
  roundedFrame(hardware, [front + 0.032, screenY, screenZ], 0.486, 0.302, [0.473, 0.289], 0.004, 0.029, '#726452')
  bakelite.chamferBox([front + 0.006, screenY, screenZ], [0.013, 0.242, 0.413], 0.005, '#18352f')

  const dialY = y + 0.091
  const dialZ = z + 0.252
  axial(metal, [front + 0.009, dialY, dialZ], 0.119, 0.025, '#555146', 22)
  for (let notch = 0; notch < 17; notch++) {
    const angle = -2.32 + notch * 0.29
    metal.box([front + 0.024, dialY + Math.cos(angle) * 0.106, dialZ + Math.sin(angle) * 0.106],
      [0.004, 0.014, 0.003], '#c2aa78', [angle, 0, 0])
  }
  for (const [index, offset] of [0.244, 0.35].entries()) {
    const knob = [front + 0.025, y - 0.113, z + offset] as Triplet
    axial(index === 0 ? hardware : bakelite, knob, 0.033 - index * 0.003, 0.045, index === 0 ? brass : graphite, 12)
    hardware.box([front + 0.05, knob[1] + 0.01, knob[2]], [0.005, 0.011, 0.005], paleMetal)
  }
  for (let index = 0; index < 5; index++) {
    const toggleZ = z - 0.336 + index * 0.078
    axial(bakelite, [front + 0.01, y - 0.181, toggleZ], 0.021, 0.012, graphite, 8)
    rod(hardware, [front + 0.017, y - 0.181, toggleZ], [front + 0.044, y - 0.165, toggleZ],
      0.007, paleMetal, 6)
  }
  for (const offset of [0.169, 0.226, 0.283]) {
    axial(metal, [front + 0.008, y - 0.202, z + offset], 0.013, 0.013, graphite, 8)
  }
  for (const yz of [-1, 1]) {
    for (const zz of [-1, 1]) {
      const screwY = y + yz * 0.243
      const screwZ = z + zz * 0.422
      axial(hardware, [front + 0.005, screwY, screwZ], 0.009, 0.010, '#a18e6b', 10)
      bakelite.box([front + 0.011, screwY, screwZ], [0.002, 0.002, 0.011], '#3f382c', [yz * 0.39 + zz * 0.23, 0, 0])
    }
  }
  const ventSide = z + width / 2
  metal.chamferBox([-5.162, y + 0.15, ventSide + 0.001], [0.29, 0.12, 0.012], 0.004, '#4c5046')
  for (let vent = 0; vent < 11; vent++) {
    const x = -5.035 - vent * 0.025
    bakelite.chamferBox([x, y + 0.15, ventSide + 0.008], [0.012, 0.087, 0.004], 0.0016, '#232725')
  }
  for (const side of [-1, 1]) {
    axial(hardware, [front + 0.005, y - 0.14, z + side * 0.428], 0.006, 0.008, '#73644d', 8)
  }
  metal.box([-5.17, y + height / 2 + 0.004, z + 0.176], [0.15, 0.012, 0.252], '#81775f')
  axial(metal, [-5.058, y + height / 2 + 0.031, z + 0.238], 0.024, 0.018, graphite)
  glow.add(new SphereGeometry(0.037, 12, 7), [-5.06, y + height / 2 + 0.026, z + 0.238], '#d5a36c',
    undefined, [1, 0.58, 1])
}

export function addLamp(metal: StaticGeometry, hardware: StaticGeometry, glow: StaticGeometry) {
  const lower: Triplet = [-5.27, 0.927, 0.15]
  const elbow: Triplet = [-5.335, 1.355, 0.035]
  const upper: Triplet = [-4.973, 1.585, -0.094]
  const lathe = (batch: StaticGeometry, profile: readonly (readonly [number, number])[], at: Triplet,
    color: string, sides: number, rotation?: Triplet,
  ) => batch.add(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), sides), at, color, rotation)

  lathe(metal, [[0, 0], [0.137, 0], [0.144, 0.010], [0.144, 0.020], [0.132, 0.031],
    [0.083, 0.043], [0.055, 0.051], [0.051, 0.071], [0, 0.071]],
  [-5.27, 0.845, 0.15], '#4a4836', 18)
  for (const offset of [-0.024, 0.024]) {
    const fork = (point: Triplet): Triplet => [point[0], point[1], point[2] + offset]
    rod(metal, fork(lower), fork(elbow), 0.009, '#75634a', 8, 0.007)
    rod(metal, fork(elbow), fork(upper), 0.008, '#716548')
  }
  for (const joint of [lower, elbow, upper]) {
    metal.add(new CylinderGeometry(0.026, 0.026, 0.066, 12), joint, '#524737', [Math.PI / 2, 0, 0])
    rod(hardware, [joint[0], joint[1], joint[2] - 0.037], [joint[0], joint[1], joint[2] + 0.037], 0.011, brass, 8)
  }
  for (const sign of [-1, 1]) {
    const spring: Triplet[] = []
    for (let step = 0; step <= 26; step++) {
      const t = step / 26
      const turn = t * Math.PI * 2 * 6
      spring.push([-5.285 - t * 0.036 + 0.007 * Math.cos(turn), 1.021 + t * 0.220,
        0.143 - t * 0.082 + sign * 0.036 + 0.007 * Math.sin(turn)])
    }
    pipe(hardware, spring, 0.0019, '#958367', 26)
  }

  const shadeAt: Triplet = [-4.904, 1.545, -0.105]
  const shadeTurn: Triplet = [0, 0, 0.38]
  lathe(metal, [[0.149, -0.087], [0.153, -0.083], [0.153, -0.068],
    [0.140, -0.042], [0.119, -0.015], [0.090, 0.014], [0.064, 0.045],
    [0.047, 0.058], [0.043, 0.084], [0.039, 0.110], [0.024, 0.110], [0.024, 0.081]],
  shadeAt, '#5b5745', 24, shadeTurn)
  lathe(metal, [[0.024, 0.081], [0.039, 0.054], [0.062, 0.033], [0.090, 0.007],
    [0.117, -0.022], [0.137, -0.050], [0.148, -0.076], [0.149, -0.087]],
  shadeAt, '#a49774', 24, shadeTurn)
  const rim = new Vector3(0, -0.081, 0).applyEuler(new Euler(...shadeTurn)).add(new Vector3(...shadeAt)).toArray()
  const rolledEdge = new TorusGeometry(0.151, 0.0035, 5, 24)
  rolledEdge.rotateX(-Math.PI / 2).rotateZ(shadeTurn[2])
  hardware.add(rolledEdge, rim, '#938165')
  glow.add(new SphereGeometry(0.057, 14, 8), lampBulb, '#ffc782', undefined, [1, 0.53, 1])
}

export function addDeskObjects(props: StaticGeometry, hardware: StaticGeometry) {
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
  // Small hand-sketched trace and column rule on the right notebook leaf.
  props.box([notebookX - 0.004, 0.883, spineZ + 0.022], [0.22, 0.0008, 0.0016], '#7a705a', [0, 0.12, 0])
  const sketch = [0, 0.012, -0.006, 0.018, -0.014, 0.008, 0.002]
  for (let i = 1; i < sketch.length; i++) {
    const dx = 0.019
    const dz = sketch[i] - sketch[i - 1]
    props.box([notebookX + 0.012 + (i - 0.5) * dx, 0.8835, spineZ + 0.115 + (sketch[i] + sketch[i - 1]) * 0.5],
      [Math.hypot(dx, dz), 0.0009, 0.0018], '#5e6b62', [0, 0.12 - Math.atan2(dz, dx), 0])
  }
  // Woven bookmark slip protruding from the south spine edge.
  props.box([notebookX - 0.09, 0.854, spineZ + 0.215], [0.018, 0.0016, 0.045], '#8a4c3b', [0, 0.17, 0])

  // Sharpened drafting pencil with brass ferrule band beside the open notebook.
  rod(props, [-4.474, 0.856, -0.816], [-4.514, 0.857, -0.684], 0.006, '#7f4933', 7)
  rod(hardware, [-4.514, 0.857, -0.684], [-4.519, 0.857, -0.668], 0.0062, brass, 7)
  rod(props, [-4.474, 0.856, -0.816], [-4.469, 0.8555, -0.832], 0.003, '#cbb58f', 6)

  // Loose calibration slip resting cleanly between the receiver and mug.
  props.box([-5.16, 0.8462, -0.76], [0.074, 0.0018, 0.062], '#dfd6ba', [0, 0.24, 0])
  for (let i = 0; i < 3; i++) {
    props.box([-5.16 + (i - 1) * 0.014, 0.8473, -0.76], [0.0022, 0.0006, 0.036 - i * 0.006], '#665d4c', [0, 0.24, 0])
  }

  const cup: Triplet = [-5.12, 0.845, -0.61]
  // Faint dried mug ring stain on the walnut desktop.
  props.add(new TorusGeometry(0.038, 0.0032, 4, 18), [-4.99, 0.8453, -0.52], '#3f2e21', [-Math.PI / 2, 0, 0], [1, 1, 0.12])
  const ceramic = [
    [0, 0.005], [0.042, 0.005], [0.048, 0.02], [0.056, 0.109], [0.055, 0.121],
    [0.049, 0.121], [0.048, 0.105], [0.039, 0.019], [0, 0.019],
  ].map(([radius, height]) => new Vector2(radius, height))
  props.add(new LatheGeometry(ceramic, 18), cup, '#b4a27b')
  props.add(new CylinderGeometry(0.048, 0.048, 0.003, 18), [cup[0], 0.937, cup[2]], '#382a21')
  const handleTurn = -0.36
  const cosH = Math.cos(handleTurn)
  const sinH = Math.sin(handleTurn)
  pipe(props, [
    [0.042, 0.947], [0.069, 0.951], [0.087, 0.927], [0.079, 0.901], [0.047, 0.884],
  ].map(([r, hy]): Triplet => [cup[0] + r * cosH, hy, cup[2] + r * sinH]), 0.008, '#b4a27b', 12)
  props.add(new TorusGeometry(0.052, 0.002, 4, 20), [cup[0], 0.963, cup[2]], '#c8b790', [-Math.PI / 2, 0, 0])
  pipe(props, [[notebookX - 0.143, 0.871, spineZ], [notebookX - 0.055, 0.875, spineZ],
    [notebookX + 0.067, 0.872, spineZ], [notebookX + 0.137, 0.869, spineZ]], 0.0025, '#8e7855', 8)

  props.chamferBox([-4.75, 0.854, 0.237], [0.215, 0.013, 0.214], 0.004, '#57564b', [0, -0.09, 0])
  for (const z of [0.174, 0.213, 0.255, 0.291]) {
    props.box([-4.775, 0.874, z], [0.038, 0.028, 0.023], '#3c3e35')
    for (const side of [-1, 1]) {
      rod(hardware, [-4.775 + side * 0.015, 0.868, z], [-4.775 + side * 0.039, 0.865, z], 0.003, brass, 5)
    }
  }
  for (const [x, z, color] of [[-4.883, 0.275, '#aa7a4b'], [-4.88, 0.199, '#6e4234'], [-4.573, 0.194, '#6b6253']] as const) {
    props.add(new CylinderGeometry(0.017, 0.017, 0.028, 8), [x, 0.861, z], color)
    rod(hardware, [x - 0.026, 0.857, z], [x + 0.026, 0.857, z], 0.003, paleMetal, 5)
  }
}

export function addWorkstation({ props, metal, hardware, bakelite, rubber, wood, fabric, glow }: Record<
  'props' | 'metal' | 'hardware' | 'bakelite' | 'rubber' | 'wood' | 'fabric' | 'glow', StaticGeometry
>) {
  addDesk(wood, metal, hardware, props)
  addChair(fabric, metal, hardware, rubber)
  addRadio(bakelite, metal, hardware, glow)
  addLamp(metal, hardware, glow)
  addDeskObjects(props, hardware)
}

export function addCabinet(props: StaticGeometry, metal: StaticGeometry, hardware: StaticGeometry) {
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
  metal.chamferBox([x + 0.546, 1.034, z - 0.187], [1.020, 1.946, 0.048], 0.011, '#343b36')
  for (const side of [-1, 1]) {
    metal.chamferBox([x + side * 0.846, 0.045, z], [0.217, 0.088, 0.402], 0.013, '#343d38')
  }
  const random = randomGenerator(34)
  for (const y of [0.118, 0.57, 1.006, 1.469]) {
    metal.box([x - 0.524, y, z], [1.034, 0.054, 0.46], '#626862')
    let left = x - 0.976
    for (let index = 0; index < 10; index++) {
      const bookWidth = 0.029 + random() * 0.052
      const bookHeight = 0.237 + random() * 0.101
      const binding = ['#a08b64', '#59716b', '#755647', '#818581', '#70644b'][(index + Math.round(y)) % 5]
      const angle = index > 6 ? -0.10 * Math.min(index - 6, 2) : 0
      const spot: Triplet = [left + bookWidth / 2, y + 0.028 + bookHeight / 2, z - 0.035 + random() * 0.05]
      const coverRotation: Triplet = [0, 0, angle]
      const bookAt = (dx: number, dy: number, dz: number): Triplet => [
        spot[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
        spot[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
        spot[2] + dz,
      ]
      const depth = index % 3 === 0 ? 0.209 : 0.260
      const front = -0.130
      props.box(bookAt(0, 0, front + 0.010), [bookWidth, bookHeight, 0.020], binding, coverRotation)
      props.box(bookAt(0, 0, front + depth / 2 + 0.006),
        [bookWidth * 0.74, bookHeight - 0.014, depth - 0.020], index % 2 ? '#b7a785' : '#cbc0a2', coverRotation)
      for (const side of [-1, 1]) {
        props.box(bookAt(side * bookWidth * 0.446, 0, front + depth / 2 + 0.006),
          [bookWidth * 0.108, bookHeight, depth - 0.013], binding, coverRotation)
      }
      const labelY = index % 3 === 0 ? 0.041 : 0.074
      props.box(bookAt(0, labelY, front - 0.002), [bookWidth * 0.60, 0.025, 0.003], '#b8ac91', coverRotation)
      left += bookWidth + 0.012
    }
  }
  for (const [index, y] of [0.264, 0.638, 1.012, 1.386, 1.76].entries()) {
    metal.chamferBox([x + 0.555, y, z - 0.205], [0.944, 0.324, 0.069], 0.012,
      index % 2 === 0 ? '#555d58' : '#4a5351')
    metal.box([x + 0.555, y + 0.064, z - 0.247], [0.194, 0.058, 0.009], '#99917d')
    props.box([x + 0.555, y + 0.065, z - 0.254], [0.155, 0.033, 0.006], '#bab094')
    for (const offset of [0.455, 0.653]) {
      hardware.chamferBox([x + offset, y - 0.031, z - 0.247], [0.032, 0.046, 0.016], 0.005, '#98876e')
    }
    pipe(hardware, [[x + 0.454, y - 0.032, z - 0.244], [x + 0.470, y - 0.032, z - 0.279],
      [x + 0.642, y - 0.032, z - 0.279], [x + 0.656, y - 0.032, z - 0.244]], 0.011, '#b8aa8d', 8)
  }
}
