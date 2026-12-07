import { BoxGeometry, CylinderGeometry, PlaneGeometry } from 'three'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import { addInteriorCables } from './cables'
import { bakeLightwell, bakeRoomLighting } from './bakedLighting'
import { exit, floors, parapets, walls, type Box } from './layout'
import { surfaceProjection } from './receiverMaterials'
import { addPersonalProps } from './personalProps'
import { addCabinet, addWorkstation } from './workstation'

const concrete = '#807f76'
const trim = '#575e60'
const bulkhead = '#46545a'

function castWall(batch: StaticGeometry, [at, [width, height, depth]]: Box, color: string) {
  // Give the baked lighting enough samples along the original planar faces.
  batch.add(new BoxGeometry(width, height, depth, Math.ceil(width / 0.46), Math.ceil(height / 0.46),
    Math.ceil(depth / 0.46)), at, color)
}

function addStructure(masonry: StaticGeometry, paving: StaticGeometry, ceiling: StaticGeometry, metal: StaticGeometry, glow: StaticGeometry) {
  const random = randomGenerator(246)
  const slab = ([at, size]: Box, color = concrete) => masonry.box(at, size, color)
  for (const { minX, maxX, minZ, maxZ } of floors) {
    slab([[(minX + maxX) / 2, -0.61, (minZ + maxZ) / 2], [maxX - minX, 1.14, maxZ - minZ]], '#56636c')
    for (let x = minX; x < maxX; x += 1.5) {
      for (let z = minZ; z < maxZ; z += 1.5) {
        const width = Math.min(1.5, maxX - x)
        const depth = Math.min(1.5, maxZ - z)
        paving.chamferBox([x + width / 2, -0.035, z + depth / 2], [width - 0.014, 0.07, depth - 0.014], 0.008,
          ['#7f8581', '#788287', '#8a8980', '#79847f'][Math.floor(random() * 4)])
      }
    }
  }
  const wallTints = ['#77786f', '#797c77', '#67757b', '#6c7571', concrete, '#79746a', '#666e70', '#73766f']
  walls.forEach((box, index) => castWall(masonry, box, wallTints[index % wallTints.length]))
  parapets.forEach(([[x, y, z], [width, height, depth]]) => {
    masonry.chamferBox([x, y, z], [width, height, depth], 0.025, '#6c7c83')
    const horizontal = width > depth
    const length = horizontal ? width : depth
    const pieces = Math.max(1, Math.round(length / 1.65))
    for (let i = 0; i < pieces; i++) {
      const step = length / pieces
      const offset = (i + 0.5) * step - length / 2
      const size = step - 0.009
      masonry.chamferBox([x + (horizontal ? offset : 0), 0.9, z + (horizontal ? 0 : offset)],
        [horizontal ? size : width + 0.031, 0.122, horizontal ? depth + 0.031 : size],
        0.023, i % 3 === 1 ? '#899499' : '#929da1')
    }
  })
  masonry.chamferBox([-2.85, 4.17, -0.2], [6.3, 0.84, 9.4], 0.08, '#747068')
  // The original bevel wraps this board-formed soffit. Its grid carries the lamp's soft bounce.
  ceiling.add(new PlaneGeometry(6.14, 9.24, 15, 22), [-2.85, 3.746, -0.2], '#736b61',
    [Math.PI / 2, 0, 0])
  masonry.chamferBox([3.15, 4.14, 3.02], [5.7, 0.78, 2.96], 0.063, '#687a80')
  masonry.chamferBox([-8.26, 3.11, 3.53], [4.51, 0.35, 1.96], 0.035, '#58666b')
  for (const z of [-3.6, -0.57, 2.32]) {
    masonry.chamferBox([-3.04, 3.68, z], [5.95, 0.32, 0.31], 0.035, trim)
  }
  masonry.chamferBox([-1.01, 3.84, -4.33], [2.63, 0.38, 0.99], 0.065, '#69777c')

  for (const z of [-3.4, -2, -0.6, 0.8, 2.14]) {
    slab([[-5.593, 1.87, z], [0.015, 3.72, 0.022]], '#566469')
    for (const y of [0.43, 1.85, 3.26]) {
      metal.add(new CylinderGeometry(0.025, 0.025, 0.012, 8),
        [-5.591, y, z + 0.14], '#535757', [0, 0, Math.PI / 2])
    }
  }
  for (const x of [-9.58, -8.2, -6.83, -5.82, -4.28, -2.76, -1.23, 0.47, 1.91, 4.47, 5.74]) {
    slab([[x, 1.91, 4.134], [0.016, 3.78, 0.018]], '#5d686a')
  }
  for (const x of [-8.65, -7.04]) {
    metal.chamferBox([x, 2.92, 3.51], [0.78, 0.112, 0.226], 0.025, bulkhead)
    glow.box([x, 2.859, 3.51], [0.63, 0.015, 0.084], '#afbec0')
    for (const dx of [-0.30, 0.32]) metal.box([x + dx, 2.846, 3.51], [0.027, 0.02, 0.131], trim)
  }
  // The corridor portal is a reveal in the existing route. Its jamb skins stay within the wall envelopes.
  masonry.chamferBox([-6.05, 2.868, 3.46], [0.64, 0.36, 1.68], 0.053, '#68747a')
  metal.box([-6.03, 2.697, 3.45], [0.52, 0.042, 0.26], bulkhead)
  glow.box([-6.03, 2.671, 3.45], [0.39, 0.016, 0.093], '#bfccbb')
  for (const z of [2.704, 4.146]) masonry.chamferBox([-6.04, 1.32, z], [0.63, 2.64, 0.026], 0.009,
    '#899498')
  for (const z of [1.18, 2.5, 3.85]) {
    slab([[-1.901, 1.345, z], [0.017, 2.62, 0.019]], '#4c585b')
  }
  slab([[-1.766, 2.687, 2.62], [0.234, 0.042, 3.398]], '#89949a')
}

function addExit(metal: StaticGeometry, glow: StaticGeometry) {
  const [[x, , z]] = exit
  // Side reveals frame the doorway while leaving the central passage open when the bulkhead swings clear.
  for (const side of [-1, 1]) {
    metal.chamferBox([x + side * 0.96, 1.28, z], [0.22, 2.54, 0.34], 0.03, '#303f42')
    const edge = x + side * 0.992
    metal.chamferBox([edge, 1.29, z - 0.168], [0.263, 2.545, 0.188], 0.032, '#6d6a5d')
    metal.box([edge, 1.32, z - 0.268], [0.141, 2.346, 0.041], '#4c4b41')
    glow.box([edge, 1.36, z - 0.292], [0.062, 2.12, 0.021], '#c7a475')
    for (const y of [0.31, 1.34, 2.4]) metal.box([edge, y, z - 0.306], [0.128, 0.027, 0.019], '#918370')
  }
  metal.chamferBox([x, 2.555, z - 0.161], [2.29, 0.182, 0.242], 0.029, '#646969')
  metal.box([x, 0.012, z], [1.76, 0.024, 0.36], '#3a4549')
}

function addPassage(masonry: StaticGeometry, paving: StaticGeometry, metal: StaticGeometry, glow: StaticGeometry) {
  // Transitional concrete corridor beyond the south bulkhead, leading to a shallow dark water threshold.
  masonry.box([3.25, -0.61, 7.65], [2.72, 1.14, 6.3], '#46545d')
  paving.chamferBox([3.25, -0.035, 5.35], [2.2, 0.07, 1.7], 0.008, '#6f7c82')
  paving.box([3.25, -0.065, 8.2], [2.2, 0.07, 4.0], '#27353d')
  castWall(masonry, [[2.03, 1.65, 7.65], [0.24, 3.3, 6.3]], '#596564')
  castWall(masonry, [[4.47, 1.65, 7.65], [0.24, 3.3, 6.3]], '#525e61')
  masonry.chamferBox([3.25, 3.38, 6.55], [2.68, 0.56, 4.1], 0.04, '#4c5b63')
  masonry.chamferBox([3.25, 3.38, 10.35], [2.68, 0.56, 0.9], 0.04, '#4c5b63')
  // Low concrete threshold parapet and dark framing fins close the far end against unloaded space.
  masonry.chamferBox([3.25, 0.46, 10.38], [2.44, 0.96, 0.34], 0.025, '#4b5a63')
  masonry.chamferBox([3.25, 2.55, 10.38], [2.44, 1.2, 0.34], 0.025, '#43515a')
  for (const mullionX of [2.58, 3.25, 3.92]) {
    metal.box([mullionX, 1.45, 10.36], [0.06, 1.04, 0.12], '#293439')
  }
  // Reveal the upper slot and sill as illuminated hardware at the existing end of the passage.
  for (const y of [0.974, 1.958]) {
    metal.box([3.25, y, 10.177], [2.18, 0.075, 0.106], '#273638')
    glow.box([3.25, y + 0.01, 10.115], [2.06, 0.013, 0.024], '#5aa9a5')
  }
  for (const x of [2.27, 4.23]) {
    metal.box([x, 3.071, 9.16], [0.153, 0.069, 0.85], '#253638')
    glow.box([x, 3.026, 9.16], [0.051, 0.025, 0.72], '#85c9c1')
  }
}

export function buildRoom() {
  const masonry = new StaticGeometry(surfaceProjection.cast)
  const paving = new StaticGeometry(surfaceProjection.paving)
  const ceiling = new StaticGeometry(surfaceProjection.ceiling)
  const props = new StaticGeometry()
  const wood = new StaticGeometry(surfaceProjection.desk)
  const metal = new StaticGeometry(surfaceProjection.enamel)
  const hardware = new StaticGeometry()
  const bakelite = new StaticGeometry()
  const rubber = new StaticGeometry()
  const fabric = new StaticGeometry(surfaceProjection.upholstery)
  const glow = new StaticGeometry()
  addStructure(masonry, paving, ceiling, metal, glow)
  addWorkstation({ props, metal, hardware, bakelite, rubber, wood, fabric, glow })
  addCabinet(props, metal, hardware)
  addPersonalProps(props)
  addExit(metal, glow)
  addPassage(masonry, paving, metal, glow)
  addInteriorCables(metal, rubber)
  return {
    masonry: bakeRoomLighting(masonry.finish()), paving: bakeRoomLighting(bakeLightwell(paving.finish(), 'paving')), props: props.finish(), wood: wood.finish(),
    ceiling: bakeRoomLighting(ceiling.finish()), metal: metal.finish(), fabric: fabric.finish(), glow: glow.finish(),
    hardware: hardware.finish(), bakelite: bakelite.finish(), rubber: rubber.finish(),
  }
}
