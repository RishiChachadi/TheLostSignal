import { CylinderGeometry } from 'three'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import { addInteriorCables } from './cables'
import { bakeLightwell } from './bakedLighting'
import { exit, floors, parapets, walls, type Box } from './layout'
import { addCabinet, addWorkstation } from './workstation'

const concrete = '#78838a'
const trim = '#555f62'
const bulkhead = '#46545a'

function addStructure(masonry: StaticGeometry, paving: StaticGeometry, metal: StaticGeometry, glow: StaticGeometry) {
  const random = randomGenerator(246)
  const slab = ([at, size]: Box, color = concrete) => masonry.box(at, size, color, undefined, true)
  for (const { minX, maxX, minZ, maxZ } of floors) {
    slab([[(minX + maxX) / 2, -0.61, (minZ + maxZ) / 2], [maxX - minX, 1.14, maxZ - minZ]], '#56636c')
    for (let x = minX; x < maxX; x += 1.5) {
      for (let z = minZ; z < maxZ; z += 1.5) {
        const width = Math.min(1.5, maxX - x)
        const depth = Math.min(1.5, maxZ - z)
        paving.chamferBox([x + width / 2, -0.035, z + depth / 2], [width - 0.014, 0.07, depth - 0.014], 0.008,
          ['#859094', '#7c888e', '#899396', '#78888e'][Math.floor(random() * 4)], undefined, true)
      }
    }
  }
  walls.forEach((box, index) => slab(box, index >= 6 ? '#627178' : concrete))
  parapets.forEach(([[x, y, z], [width, height, depth]]) => {
    masonry.chamferBox([x, y, z], [width, height, depth], 0.025, '#6c7c83', undefined, true)
    const horizontal = width > depth
    const length = horizontal ? width : depth
    const pieces = Math.max(1, Math.round(length / 1.65))
    for (let i = 0; i < pieces; i++) {
      const step = length / pieces
      const offset = (i + 0.5) * step - length / 2
      const size = step - 0.009
      masonry.chamferBox([x + (horizontal ? offset : 0), 0.9, z + (horizontal ? 0 : offset)],
        [horizontal ? size : width + 0.031, 0.122, horizontal ? depth + 0.031 : size],
        0.023, i % 3 === 1 ? '#899499' : '#929da1', undefined, true)
    }
  })
  masonry.chamferBox([-2.85, 4.17, -0.2], [6.3, 0.84, 9.4], 0.08, '#687178', undefined, true)
  masonry.chamferBox([3.15, 4.14, 3.02], [5.7, 0.78, 2.96], 0.063, '#687a80', undefined, true)
  masonry.chamferBox([-8.26, 3.11, 3.53], [4.51, 0.35, 1.96], 0.035, '#58666b', undefined, true)
  for (const z of [-3.6, -0.57, 2.32]) {
    masonry.chamferBox([-3.04, 3.68, z], [5.95, 0.32, 0.31], 0.035, trim, undefined, true)
  }
  masonry.chamferBox([-1.01, 3.84, -4.33], [2.63, 0.38, 0.99], 0.065, '#69777c', undefined, true)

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
  masonry.chamferBox([-6.05, 2.868, 3.46], [0.64, 0.36, 1.68], 0.053, '#68747a', undefined, true)
  metal.box([-6.03, 2.697, 3.45], [0.52, 0.042, 0.26], bulkhead)
  glow.box([-6.03, 2.671, 3.45], [0.39, 0.016, 0.093], '#bfccbb')
  for (const z of [2.704, 4.146]) masonry.chamferBox([-6.04, 1.32, z], [0.63, 2.64, 0.026], 0.009,
    '#899498', undefined, true)
  for (const z of [1.18, 2.5, 3.85]) {
    slab([[-1.901, 1.345, z], [0.017, 2.62, 0.019]], '#4c585b')
  }
  slab([[-1.766, 2.687, 2.62], [0.234, 0.042, 3.398]], '#89949a')
}

function addExit(metal: StaticGeometry, glow: StaticGeometry) {
  const [[x, , z]] = exit
  metal.chamferBox([x, 1.28, z], [1.92, 2.54, 0.3], 0.052, '#303f42')
  metal.chamferBox([x, 1.25, z - 0.164], [1.65, 2.32, 0.088], 0.025, '#46575b')
  for (const [y, height, color] of [[0.24, 0.172, '#646765'], [1.21, 1.67, '#536469'], [2.225, 0.188, '#606b6b']] as const) {
    metal.chamferBox([x, y, z - 0.224], [1.49, height, 0.055], 0.021, color)
  }
  for (const side of [-1, 1]) {
    const edge = x + side * 0.992
    metal.chamferBox([edge, 1.29, z - 0.168], [0.263, 2.545, 0.188], 0.032, '#6d6a5d')
    metal.box([edge, 1.32, z - 0.268], [0.141, 2.346, 0.041], '#4c4b41')
    glow.box([edge, 1.36, z - 0.292], [0.062, 2.12, 0.021], '#c7a475')
    for (const y of [0.31, 1.34, 2.4]) metal.box([edge, y, z - 0.306], [0.128, 0.027, 0.019], '#918370')
  }
  metal.chamferBox([x, 2.555, z - 0.161], [2.29, 0.182, 0.242], 0.029, '#646969')
  metal.chamferBox([x + 0.535, 1.165, z - 0.259], [0.156, 0.48, 0.062], 0.017, '#263335')
  metal.chamferBox([x + 0.535, 1.165, z - 0.323], [0.045, 0.238, 0.089], 0.017, '#94978b')
  glow.box([x + 0.536, 1.34, z - 0.294], [0.052, 0.019, 0.013], '#b59761')
  for (const y of [0.364, 2.117]) {
    for (const side of [-1, 1]) metal.add(new CylinderGeometry(0.016, 0.016, 0.007, 8),
      [x + side * 0.696, y, z - 0.257], '#a0a49b', [Math.PI / 2, 0, 0])
  }
}

export function buildRoom() {
  const masonry = new StaticGeometry()
  const paving = new StaticGeometry()
  const props = new StaticGeometry()
  const wood = new StaticGeometry()
  const metal = new StaticGeometry(true)
  const fabric = new StaticGeometry(true)
  const glow = new StaticGeometry()
  addStructure(masonry, paving, metal, glow)
  addWorkstation(props, metal, wood, fabric, glow)
  addCabinet(props, metal)
  addExit(metal, glow)
  addInteriorCables(props)
  return {
    masonry: masonry.finish(), paving: bakeLightwell(paving.finish(), 'paving'), props: props.finish(), wood: wood.finish(),
    metal: metal.finish(), fabric: fabric.finish(), glow: glow.finish(),
  }
}
