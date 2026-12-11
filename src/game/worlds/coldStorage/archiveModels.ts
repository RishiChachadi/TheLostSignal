import {
  BufferAttribute, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, PlaneGeometry,
  Quaternion, Shape, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Collector } from './facilityGeometry'
import { UPPER_Y } from './layout'

type Point = readonly [number, number, number]

interface ArchiveBatches {
  timber: Collector
  steel: Collector
  cardboard: Collector
  paper: Collector
  amberGlow: Collector
  coldGlow: Collector
  labels: Collector
  contact: Collector
}

const metal = '#807971'
const black = '#35332e'
const wood = '#987044'
const ivory = '#d2c2a0'
const atlasItems = [
  'FIELD RECORDS', 'TAPE · 04', 'AMBIENT / 02', 'KEEP DRY', 'SIDE B', 'CALIBRATION',
  'ROOM STUDIES', 'HOLD / REVIEW', 'DRIFT BRIDGE', 'COLD INVENTORY', '–18.4 °C', 'LOW HEAT',
  'L / CH 1', 'R / CH 2', 'STUDY NO. 4', 'FIELD SERVICE',
] as const

export function makeArchiveLabels() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  for (const [i, title] of atlasItems.entries()) {
    const x = i % 4 * 128
    const y = Math.floor(i / 4) * 128
    const meter = i === 12 || i === 13
    ctx.fillStyle = i === 10 ? '#273e45' : meter ? '#cfac64' : '#c5af86'
    ctx.fillRect(x, y, 128, 128)
    for (let j = 0; j < 70; j++) {
      ctx.fillStyle = j % 2 ? '#42302122' : '#fff4cc35'
      ctx.fillRect(x + (j * 43 + i * 7) % 128, y + (j * 23) % 128, 2 + j % 11, 1 + j % 3)
    }
    ctx.fillStyle = i === 10 ? '#abdfdf' : '#352e24'
    ctx.font = i === 10 ? 'bold 24px monospace' : 'bold 12px monospace'
    ctx.fillText(title, x + 8, y + 60, 112)
    ctx.font = '10px monospace'
    ctx.fillText(meter ? '−20  −10  0  +3' : 'S.02    /    ' + String(i + 1).padStart(2, '0'), x + 9, y + 83)
    ctx.strokeStyle = meter ? '#802e24' : '#68573c'
    ctx.strokeRect(x + 4, y + 34, 120, 61)
    if (meter) {
      ctx.beginPath(); ctx.moveTo(x + 61, y + 90); ctx.lineTo(x + 77, y + 62); ctx.stroke()
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function label(batch: Collector, point: Point, size: readonly [number, number], item: number, horizontal = false) {
  const g = new PlaneGeometry(...size)
  const uv = g.attributes.uv
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(j, (item % 4 + 0.025 + uv.getX(j) * 0.95) / 4,
      (3 - Math.floor(item / 4) + 0.29 + uv.getY(j) * 0.43) / 4)
  }
  if (horizontal) g.rotateX(-Math.PI / 2)
  g.translate(...point)
  batch.push(g, '#ffffff')
}

function bevel(batch: Collector, position: Point, size: Point, color: string, radius = 0.015) {
  const g = new RoundedBoxGeometry(...size, 1, radius)
  g.translate(...position)
  batch.push(g, color)
}

function rod(batch: Collector, from: Point, to: Point, radius: number, color: string, sides = 6) {
  const a = new Vector3(...from)
  const b = new Vector3(...to)
  const d = b.clone().sub(a)
  const part = new CylinderGeometry(radius, radius, d.length(), sides)
  part.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()))
  part.translate(...a.lerp(b, 0.5).toArray())
  batch.push(part, color)
}

function facing(batches: Collector[], origin: Point, yaw: number, build: () => void) {
  const starts = batches.map((c) => c.list.length)
  build()
  batches.forEach((c, i) => {
    for (const g of c.list.slice(starts[i])) {
      g.rotateY(yaw)
      g.translate(...origin)
    }
  })
}

export function tapeReel(detailed: boolean, loaded: boolean) {
  const batch = new Collector()
  const segments = detailed ? 26 : 14
  const rim = new TorusGeometry(0.118, 0.008, detailed ? 6 : 4, segments)
  batch.push(rim, '#bcbcb0')
  if (loaded) batch.cyl([0, 0, -0.014], 0.107, 0.107, 0.026, segments, [Math.PI / 2, 0, 0], '#504036')
  for (let i = 0; i < 3; i++) {
    const angle = i * 2 * Math.PI / 3
    const spoke = new PlaneGeometry(0.028, 0.105)
    spoke.translate(0, 0.063, 0.002)
    spoke.rotateZ(angle)
    batch.push(spoke, '#c2bdaf')
  }
  batch.cyl([0, 0, 0.009], 0.036, 0.035, 0.019, segments, [Math.PI / 2, 0, 0], loaded ? '#b8854b' : '#777a72')
  batch.cyl([0, 0, 0.022], 0.010, 0.010, 0.012, 8, [Math.PI / 2, 0, 0], '#403f37')
  return batch.merge()!
}

function deck(b: ArchiveBatches, position: Point, yaw: number, detailed: boolean, withReels: boolean) {
  const { timber, steel, paper, labels, amberGlow } = b
  facing([timber, steel, paper, labels, amberGlow], position, yaw, () => {
    bevel(timber, [0, 0.256, 0], [0.68, 0.506, 0.253], '#886044', 0.022)
    bevel(steel, [0, 0.261, 0.132], [0.634, 0.461, 0.021], '#9e9d8e', 0.01)
    steel.box([0, 0.365, 0.146], [0.60, 0.232, 0.009], '#575850')
    steel.box([0, 0.097, 0.146], [0.59, 0.10, 0.018], '#2f3233')
    bevel(steel, [0, 0.200, 0.169], [0.25, 0.074, 0.051], '#484940', 0.009)
    for (const x of [-0.146, 0.146]) {
      steel.cyl([x, 0.247, 0.163], 0.017, 0.016, 0.023, 9, [Math.PI / 2, 0, 0], metal)
      if (withReels) {
        const reel = tapeReel(detailed, x < 0)
        reel.translate(x, 0.374, 0.174)
        steel.push(reel)
      }
    }
    steel.box([0, 0.224, 0.194], [0.30, 0.008, 0.004], '#74513b')
    for (const [i, x] of [-0.245, -0.165, 0.165, 0.245].entries()) {
      steel.cyl([x, 0.095, 0.175], i % 2 ? 0.020 : 0.026, 0.026, 0.032, detailed ? 13 : 8, [Math.PI / 2, 0, 0], i % 2 ? metal : '#353632')
      steel.box([x, 0.107, 0.194], [0.003, 0.016, 0.002], '#d4ba83')
    }
    for (let i = 0; i < 5; i++) steel.box([-0.087 + i * 0.043, 0.064, 0.168], [0.033, 0.022, 0.026], i === 1 ? '#913f30' : ivory)
    label(labels, [-0.052, 0.125, 0.162], [0.085, 0.041], 12)
    label(labels, [0.052, 0.125, 0.162], [0.085, 0.041], 13)
    label(labels, [0, 0.473, 0.149], [0.106, 0.028], 1)
    amberGlow.box([0.280, 0.175, 0.154], [0.025, 0.009, 0.006])
    if (detailed) {
      for (let i = 0; i < 7; i++) steel.box([-0.160 + i * 0.053, 0.509, -0.022], [0.024, 0.004, 0.105], '#615549')
      for (const x of [-0.291, 0.291]) for (const y of [0.045, 0.475]) {
        steel.cyl([x, y, 0.154], 0.008, 0.008, 0.004, 6, [Math.PI / 2, 0, 0], '#c3bca3')
      }
    }
  })
}

function desk(timber: Collector, steel: Collector, x: number, z: number, width: number, depth: number, y: number) {
  bevel(timber, [x, y - 0.043, z], [width, 0.086, depth], wood, 0.018)
  for (const end of [-1, 1]) {
    const px = x + end * (width * 0.5 - 0.085)
    for (const pz of [z - depth * 0.5 + 0.075, z + depth * 0.5 - 0.075]) timber.box([px, (UPPER_Y + y) / 2, pz], [0.105, y - UPPER_Y, 0.097], '#735538')
  }
  timber.box([x, y - 0.16, z + depth * 0.5 - 0.071], [width - 0.15, 0.15, 0.065], '#795b38')
  for (let i = 0; i < 3; i++) {
    const drawerY = y - 0.18 - i * 0.154
    const px = x + width * 0.33
    bevel(timber, [px, drawerY, z + depth / 2 - 0.038], [width * 0.28, 0.139, 0.049], i % 2 ? '#785337' : '#8d6241')
    timber.box([px, drawerY, z + 0.014], [width * 0.27, 0.128, depth - 0.10], '#795940')
    steel.box([px, drawerY + 0.013, z + depth / 2 + 0.011], [0.093, 0.017, 0.028], metal)
  }
}

function lamp(b: ArchiveBatches, x: number, y: number, z: number, detailed: boolean) {
  const { steel, amberGlow } = b
  const a: Point = [x, y + 0.054, z]
  const hinge: Point = [x - 0.077, y + 0.327, z - 0.074]
  const head: Point = [x + 0.158, y + 0.493, z + 0.093]
  steel.cyl([x, y + 0.024, z], 0.098, 0.111, 0.048, 16, undefined, '#68664b')
  for (const shift of [-0.021, 0.021]) {
    rod(steel, [a[0] + shift, a[1], a[2]], [hinge[0] + shift, hinge[1], hinge[2]], 0.009, '#897e57')
    rod(steel, [hinge[0] + shift, hinge[1], hinge[2]], [head[0] + shift, head[1], head[2]], 0.009, '#9c905f')
  }
  for (const [px, py, pz] of [a, hinge, head]) steel.cyl([px, py, pz], 0.028, 0.028, 0.057, 8, [0, 0, Math.PI / 2], black)
  const shade = new CylinderGeometry(0.040, 0.090, 0.090, detailed ? 20 : 12, 1, true)
  shade.rotateZ(-0.23)
  shade.translate(head[0] + 0.035, head[1] - 0.026, head[2])
  steel.push(shade, '#7e764d')
  amberGlow.cyl([head[0] + 0.03, head[1] - 0.059, head[2]], 0.055, 0.057, 0.007, 12)
}

function notebook(b: ArchiveBatches, x: number, y: number, z: number, index: number, color = '#aa8e6a') {
  const { timber, paper, labels } = b
  bevel(timber, [x, y + 0.011, z], [0.43, 0.022, 0.28], color, 0.006)
  for (const offset of [-0.108, 0.108]) {
    bevel(paper, [x + offset, y + 0.025, z], [0.202, 0.016, 0.265], '#d5c5a8', 0.004)
    for (let j = 0; j < 5; j++) paper.box([x + offset, y + 0.034, z - 0.081 + j * 0.025], [0.14 - (j % 3) * 0.017, 0.001, 0.0018], '#9e907b')
  }
  label(labels, [x + 0.105, y + 0.036, z - 0.046], [0.16, 0.044], index, true)
  rod(timber, [x - 0.12, y + 0.039, z + 0.13], [x + 0.046, y + 0.039, z + 0.102], 0.004, '#b77d42')
}

function guitar(b: ArchiveBatches, detailed: boolean) {
  const { timber, steel, paper, labels } = b
  facing([timber, steel, paper, labels], [-9.45, UPPER_Y + 0.01, -5.2], 0.53, () => {
    const outline = new Shape()
    outline.moveTo(0, 0.025)
    outline.bezierCurveTo(0.26, 0.025, 0.235, 0.256, 0.143, 0.294)
    outline.bezierCurveTo(0.065, 0.342, 0.225, 0.466, 0.108, 0.521)
    outline.quadraticCurveTo(0, 0.556, -0.108, 0.521)
    outline.bezierCurveTo(-0.225, 0.466, -0.065, 0.342, -0.143, 0.294)
    outline.bezierCurveTo(-0.235, 0.256, -0.26, 0.025, 0, 0.025)
    const body = new ExtrudeGeometry(outline, { depth: 0.099, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.011, bevelThickness: 0.009, curveSegments: detailed ? 9 : 5 })
    body.translate(0, 0, -0.064)
    timber.push(body, '#b27d42')
    const binding = new ExtrudeGeometry(outline, { depth: 0.005, bevelEnabled: false, curveSegments: detailed ? 9 : 5 })
    binding.scale(0.946, 0.966, 1)
    binding.translate(0, 0.008, 0.043)
    timber.push(binding, '#b88950')
    steel.cyl([0, 0.337, 0.052], 0.048, 0.048, 0.005, 24, [Math.PI / 2, 0, 0], '#292722')
    const rosette = new TorusGeometry(0.055, 0.003, 5, 24)
    rosette.translate(0, 0.337, 0.055)
    steel.push(rosette, '#e0ba71')
    bevel(timber, [0, 0.228, 0.057], [0.140, 0.028, 0.016], '#5b3c29', 0.005)
    bevel(timber, [0, 0.688, 0.008], [0.061, 0.402, 0.063], '#765338')
    timber.box([0, 0.647, 0.048], [0.057, 0.426, 0.012], '#44352c')
    bevel(timber, [0, 0.933, -0.008], [0.081, 0.146, 0.031], '#754b30', 0.009)
    for (let i = 0; i < 12; i++) steel.box([0, 0.863 - i * (0.025 - 0.00052 * i), 0.055], [0.058, 0.0019, 0.003], '#c8b9a1')
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.007
      rod(steel, [x * 1.35, 0.232, 0.07], [x, 0.986 - i % 3 * 0.017, 0.058], 0.00076 + i * 0.00011, '#c5c0a1', 4)
      steel.cyl([(i < 3 ? -1 : 1) * 0.047, 0.893 + i % 3 * 0.030, -0.004], 0.008, 0.008, 0.027, 6, [0, 0, Math.PI / 2], metal)
    }
    steel.box([0, 0.054, -0.059], [0.32, 0.035, 0.26], '#464442')
    rod(steel, [0, 0.042, -0.12], [0, 0.53, -0.105], 0.013, black)
    bevel(timber, [0.51, 0.225, -0.064], [0.43, 0.45, 0.25], '#61513f')
    bevel(steel, [0.51, 0.167, 0.070], [0.39, 0.305, 0.026], '#4b4840')
    steel.cyl([0.51, 0.169, 0.085], 0.128, 0.128, 0.003, 24, [Math.PI / 2, 0, 0], '#5c5546')
    for (let i = 0; i < 11; i++) steel.box([0.51, 0.047 + i * 0.023, 0.089], [0.37, 0.003, 0.004], '#716a58')
    label(labels, [0.53, 0.381, 0.071], [0.138, 0.036], 12)
    for (let i = 0; i < 4; i++) steel.cyl([0.372 + i * 0.041, 0.339, 0.080], 0.012, 0.012, 0.024, 8, [Math.PI / 2, 0, 0], '#ad9c78')
    notebook(b, 0.48, 0.452, -0.072, 14, '#8d785b')
  })
}

function archiveRack(b: ArchiveBatches, origin: Point, yaw: number, width: number, seed: number, vault: boolean, detailed: boolean) {
  const { steel, cardboard, paper, labels } = b
  const frame = vault ? '#697c86' : '#555853'
  facing([steel, cardboard, paper, labels], origin, yaw, () => {
    for (const x of [-width / 2, 0, width / 2]) for (const z of [-0.24, 0.24]) {
      steel.box([x, 1.028, z], [0.035, 2.056, 0.042], frame)
      steel.box([x, 0.021, z], [0.073, 0.042, 0.081], frame)
      if (detailed && z > 0) for (let j = 0; j < 12; j++) steel.box([x, 0.31 + j * 0.135, z + 0.022], [0.009, 0.018, 0.002], black)
    }
    const boxColors = vault ? ['#80999f', '#576f7c', '#9faeb0'] : ['#a48255', '#b8976b', '#877153', '#b9a181']
    for (const [row, y] of [0.145, 0.67, 1.16, 1.66, 2.045].entries()) {
      steel.box([0, y, 0], [width + 0.086, 0.034, 0.552], frame)
      steel.box([0, y - 0.019, 0.273], [width, 0.044, 0.016], frame)
      const slots = Math.round(width / 0.43)
      for (let i = 0; i < slots; i++) {
        const variant = (i * 7 + row * 11 + seed * 3) % 13
        const x = -width / 2 + (i + 0.5) * width / slots
        if (variant < 3 || (row === 4 && variant % 3)) continue
        if (variant < 7 && row !== 4 && !vault) {
          for (let k = 0; k < 4 + variant % 2; k++) {
            const dx = x - 0.116 + k * 0.054
            const h = 0.285 + (k % 3) * 0.023
            cardboard.box([dx, y + 0.02 + h / 2, 0.049], [0.043, h, 0.233], ['#9c8155', '#777857', '#a69376', '#6b695b'][k % 4])
            paper.box([dx, y + 0.208, 0.168], [0.023, 0.061, 0.005], '#c8bb96')
          }
        } else {
          const h = 0.18 + variant % 4 * 0.047
          const w = width / slots * (0.73 + variant % 3 * 0.051)
          const d = 0.33 + variant % 3 * 0.043
          const z = variant % 4 * 0.013 - 0.025
          const color = boxColors[variant % boxColors.length]
          cardboard.box([x, y + 0.017 + h / 2, z], [w, h, d], color)
          cardboard.box([x, y + 0.029 + h, z], [w + 0.022, 0.029, d + 0.019], color)
          steel.box([x - 0.055, y + h * 0.69, z + d / 2 + 0.002], [0.061, 0.013, 0.004], black)
          label(labels, [x + 0.060, y + h * 0.53, z + d / 2 + 0.004], [0.096, 0.036], vault ? 9 : (i + row + seed) % 8)
          if (vault) {
            for (const shift of [-0.29, 0.29]) paper.box([x + w * shift, y + h + 0.048, z], [0.016, 0.009, d * 0.93], '#becccb')
          }
        }
      }
    }
    if (detailed) for (const end of [-1, 1]) rod(steel, [end * width * 0.49, 0.21, -0.23], [-end * width * 0.49, 1.95, -0.23], 0.010, frame)
  })
}

function contactShade(batch: Collector, x: number, z: number, width: number, depth: number) {
  const g = new PlaneGeometry(width, depth, 4, 4)
  const uv = g.attributes.uv
  const tint = new Color('#372e27')
  const data = []
  for (let i = 0; i < uv.count; i++) {
    const amount = 0.45 * Math.sin(Math.PI * uv.getX(i)) * Math.sin(Math.PI * uv.getY(i))
    data.push(tint.r, tint.g, tint.b, amount)
  }
  g.setAttribute('color', new BufferAttribute(new Float32Array(data), 4))
  g.rotateX(-Math.PI / 2)
  g.translate(x, UPPER_Y + 0.005, z)
  batch.push(g)
}

export const thawDeck = { x: -13.43, y: UPPER_Y + 0.90, z: -2.83 } as const

export function buildArchiveInterior(b: ArchiveBatches, detailed: boolean, high: boolean) {
  const { timber, steel, paper, labels, contact, amberGlow, coldGlow } = b
  const workHeight = UPPER_Y + 0.90
  desk(timber, steel, -13.7, -2.71, 2.06, 0.82, workHeight)
  lamp(b, -14.52, workHeight, -2.83, detailed)
  deck(b, [thawDeck.x, thawDeck.y, thawDeck.z], 0, detailed, false)
  notebook(b, -14.14, workHeight, -2.49, 11)
  label(labels, [-13.68, workHeight - 0.14, -2.325], [0.22, 0.07], 15)
  bevel(steel, [-12.92, workHeight + 0.073, -2.72], [0.27, 0.147, 0.24], '#766c5a')
  label(labels, [-12.92, workHeight + 0.082, -2.597], [0.15, 0.05], 11)
  coldGlow.box([-12.83, workHeight + 0.078, -2.595], [0.012, 0.016, 0.004])
  bevel(paper, [-13.14, workHeight + 0.023, -2.44], [0.26, 0.038, 0.19], '#a4926d')
  label(labels, [-13.14, workHeight + 0.044, -2.44], [0.14, 0.07], 1, true)
  contactShade(contact, -13.7, -2.71, 2.5, 1.2)

  const table = UPPER_Y + 0.76
  desk(timber, steel, -3.6, -2.25, 2.42, 1.02, table)
  lamp(b, -4.46, table, -2.34, detailed)
  notebook(b, -3.84, table, -2.07, 8)
  // Prototype drift bridge, with part of the board still unpopulated.
  bevel(steel, [-3.18, table + 0.018, -2.33], [0.37, 0.029, 0.255], '#496f5d', 0.006)
  for (let i = 0; i < 7; i++) {
    const x = -3.31 + i * 0.039
    steel.box([x, table + 0.033, -2.33], [0.0028, 0.001, 0.182 - i % 3 * 0.018], '#b69a57')
    if (i % 3 !== 0) {
      steel.box([x, table + 0.055, -2.35 + i % 2 * 0.060], [0.024, 0.039, 0.032], i % 2 ? '#b29a71' : '#262d2b')
      steel.cyl([x, table + 0.058, -2.257], 0.009, 0.009, 0.046, detailed ? 8 : 5, undefined, '#66524d')
    }
  }
  bevel(paper, [-2.90, table + 0.011, -2.09], [0.29, 0.022, 0.22], '#75878b')
  label(labels, [-2.90, table + 0.023, -2.09], [0.20, 0.064], 8, true)
  const mug = new CylinderGeometry(0.047, 0.037, 0.095, detailed ? 16 : 10, 1, true)
  mug.translate(-2.64, table + 0.048, -2.42)
  paper.push(mug, '#b9a998')
  paper.cyl([-2.64, table + 0.011, -2.42], 0.038, 0.037, 0.020, 12, undefined, '#766956')
  const handle = new TorusGeometry(0.023, 0.006, 5, 12)
  handle.translate(-2.591, table + 0.052, -2.42)
  paper.push(handle, '#b9a998')
  contactShade(contact, -3.6, -2.54, 2.79, 1.85)

  // Upholstered chair set back from the drawer fronts.
  const chair = -3.14
  bevel(timber, [-3.61, UPPER_Y + 0.475, chair], [0.53, 0.10, 0.53], '#735748', 0.050)
  bevel(timber, [-3.61, UPPER_Y + 0.805, chair - 0.25], [0.51, 0.565, 0.125], '#74594d', 0.057)
  for (const dx of [-0.24, 0.24]) {
    for (const dz of [-0.219, 0.219]) rod(steel, [-3.61 + dx, UPPER_Y + 0.445, chair + dz], [-3.61 + dx * 1.17, UPPER_Y + 0.014, chair + dz * 1.12], 0.020, black)
    rod(steel, [-3.61 + dx, UPPER_Y + 0.46, chair - 0.22], [-3.61 + dx, UPPER_Y + 0.92, chair - 0.291], 0.016, metal)
    bevel(timber, [-3.61 + dx * 1.18, UPPER_Y + 0.659, chair - 0.019], [0.078, 0.042, 0.42], '#82634b')
    rod(steel, [-3.61 + dx, UPPER_Y + 0.46, chair + 0.159], [-3.61 + dx * 1.18, UPPER_Y + 0.659, chair + 0.159], 0.015, black)
  }

  const tapeHeight = UPPER_Y + 0.86
  facing([timber, steel], [-10.32, 0, -2.58], Math.PI / 2, () => desk(timber, steel, 0, 0, 0.87, 0.67, tapeHeight))
  deck(b, [-10.29, tapeHeight, -2.56], Math.PI / 2, detailed, true)
  facing([timber, paper, labels], [-10.34, tapeHeight, -2.94], Math.PI / 2, () => {
    paper.box([0, 0.024, 0.06], [0.207, 0.048, 0.16], '#b6a27b')
    label(labels, [0, 0.049, 0.06], [0.15, 0.056], 4, true)
  })
  guitar(b, detailed)
  contactShade(contact, -10.32, -2.56, 1.04, 1.14)
  contactShade(contact, -9.23, -5.19, 1.23, 0.65)

  for (const [x, z, yaw, w, seed, vault] of [
    [-7.50, -6.24, 0, 3.60, 4, false], [0.60, -6.24, 0, 3.60, 9, false],
    [-10.49, -4.32, Math.PI / 2, 2.20, 12, false],
    [8.42, -5.35, 0, 5.20, 2, true], [8.42, -1.65, Math.PI, 5.20, 6, true],
  ] as const) {
    archiveRack(b, [x, UPPER_Y, z], yaw, w, seed, vault, detailed)
    contactShade(contact, x, z, yaw === Math.PI / 2 ? 0.82 : w + 0.16, yaw === Math.PI / 2 ? w + 0.16 : 0.79)
  }

  // Ceiling fixtures, surface-mounted conduits and a cold-room temperature panel.
  for (const [x, z, warm] of [[-8.3, -3.8, true], [0.82, -3.7, true], [-13.6, -1.74, true], [8.45, -3.52, false]] as const) {
    steel.cyl([x, 6.029, z], 0.082, 0.083, 0.258, 8, undefined, black)
    steel.cyl([x, 5.885, z], warm ? 0.092 : 0.130, warm ? 0.25 : 0.131, 0.130, detailed ? 16 : 10, undefined, '#777467')
    const glow = warm ? amberGlow : coldGlow
    glow.cyl([x, 5.817, z], warm ? 0.18 : 0.102, warm ? 0.18 : 0.102, 0.012, 14)
  }
  bevel(steel, [8.41, 4.82, -5.02], [0.42, 0.27, 0.12], '#819399')
  label(labels, [8.42, 4.833, -4.957], [0.326, 0.120], 10)
  coldGlow.box([8.555, 4.756, -4.954], [0.025, 0.019, 0.006])
  steel.box([8.4, 5.74, -5.73], [0.72, 0.28, 0.092], '#5d6b71')
  for (let i = 0; i < 9; i++) steel.box([8.096 + i * 0.076, 5.74, -5.676], [0.047, 0.185, 0.021], '#363e43')
  for (const x of [-5.41, -0.42]) {
    rod(steel, [x, 4.1, -0.416], [x, 6.02, -0.416], 0.012, '#645d50')
    steel.box([x, 4.63, -0.428], [0.103, 0.153, 0.062], '#665b4b')
    steel.box([x, 4.66, -0.466], [0.035, 0.043, 0.019], '#dbba86')
  }
  rod(steel, [-10.51, 5.91, -6.713], [3.61, 5.91, -6.713], 0.018, '#696356')
  if (high) for (const x of [-9.8, -6.5, -3.2, 0.1, 3.4]) {
    steel.box([x, 5.91, -6.70], [0.066, 0.065, 0.045], '#4b4940')
  }
}
