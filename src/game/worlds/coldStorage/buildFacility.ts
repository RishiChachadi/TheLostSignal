import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, PlaneGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  coldStorageFloors, coldStorageWallBoxes, exteriorStairFloors, LOWER_Y, UPPER_Y,
} from './layout'

function paintGeometry(geom: BufferGeometry, hex: string) {
  const count = geom.attributes.position.count
  const c = new Color(hex)
  const cols = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    cols[i * 3] = c.r
    cols[i * 3 + 1] = c.g
    cols[i * 3 + 2] = c.b
  }
  geom.setAttribute('color', new BufferAttribute(cols, 3))
}

class Collector {
  readonly list: BufferGeometry[] = []

  push(geom: BufferGeometry, color?: string) {
    if (color) paintGeometry(geom, color)
    this.list.push(geom)
  }

  box(pos: readonly [number, number, number], size: readonly [number, number, number], color?: string) {
    const g = new BoxGeometry(size[0], size[1], size[2])
    g.translate(pos[0], pos[1], pos[2])
    this.push(g, color)
  }

  cyl(
    pos: readonly [number, number, number],
    rt: number,
    rb: number,
    h: number,
    segs: number,
    rot?: readonly [number, number, number],
    color?: string,
  ) {
    const g = new CylinderGeometry(rt, rb, h, segs)
    if (rot) {
      g.rotateX(rot[0])
      g.rotateY(rot[1])
      g.rotateZ(rot[2])
    }
    g.translate(pos[0], pos[1], pos[2])
    this.push(g, color)
  }

  merge(): BufferGeometry | null {
    if (!this.list.length) return null
    const merged = mergeGeometries(this.list)
    for (const geometry of this.list) geometry.dispose()
    return merged
  }
}

export interface FacilityBatches {
  concrete: BufferGeometry | null
  paving: BufferGeometry | null
  timber: BufferGeometry | null
  steel: BufferGeometry | null
  snow: BufferGeometry | null
  brass: BufferGeometry | null
  cardboard: BufferGeometry | null
  paper: BufferGeometry | null
  amberGlow: BufferGeometry | null
  coldGlow: BufferGeometry | null
  frostGlass: BufferGeometry | null
}

function addIndustrialWindow(
  steel: Collector,
  frost: Collector,
  snow: Collector,
  cx: number,
  wallZ: number,
  width = 4.2,
) {
  // 3 columns x 2 rows industrial steel mullions matching 02-interior.png & 01-hero.png
  const baseY = UPPER_Y + 1.0
  const winH = 2.15
  const topY = baseY + winH
  const midY = baseY + winH * 0.66
  // Outer steel perimeter + vertical mullions + horizontal transom
  steel.box([cx, baseY + 0.04, wallZ], [width + 0.08, 0.08, 0.22], '#3c434a')
  steel.box([cx, topY - 0.04, wallZ], [width + 0.08, 0.08, 0.22], '#3c434a')
  steel.box([cx, midY, wallZ], [width, 0.06, 0.18], '#3c434a')
  for (const dx of [-width / 2 + 0.04, -width / 6, width / 6, width / 2 - 0.04]) {
    steel.box([cx + dx, baseY + winH / 2, wallZ], [0.07, winH, 0.18], '#3c434a')
  }
  // Frosted glass panes (3 cols x 2 rows)
  const colW = width / 3 - 0.08
  for (let c = -1; c <= 1; c++) {
    const px = cx + c * (width / 3)
    frost.box([px, (baseY + midY) / 2, wallZ], [colW, midY - baseY - 0.08, 0.03])
    frost.box([px, (midY + topY) / 2, wallZ], [colW, topY - midY - 0.08, 0.03])
  }
  // Snow drift sitting along exterior sill
  snow.box([cx, baseY + 0.08, wallZ + 0.17], [width - 0.12, 0.07, 0.14], '#dce6f2')
}

function addPipeRailing(
  steel: Collector,
  snow: Collector,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  posts: number,
  withSnow = true,
) {
  const dx = x1 - x0
  const dy = y1 - y0
  const dz = z1 - z0
  const len = Math.hypot(dx, dy, dz)
  const yaw = Math.atan2(dx, dz)
  const pitch = -Math.asin(dy / len)
  const h = 1.02

  for (let i = 0; i <= posts; i++) {
    const t = i / posts
    const px = x0 + dx * t
    const py = y0 + dy * t
    const pz = z0 + dz * t
    steel.box([px, py + 0.03, pz], [0.11, 0.06, 0.11], '#393d42')
    steel.cyl([px, py + h / 2, pz], 0.024, 0.024, h, 6, undefined, '#4b5057')
  }

  for (const railY of [0.52, h]) {
    const g = new CylinderGeometry(0.022, 0.022, len, 6)
    g.rotateX(Math.PI / 2 + pitch)
    g.rotateY(yaw)
    g.translate((x0 + x1) / 2, (y0 + y1) / 2 + railY, (z0 + z1) / 2)
    steel.push(g, '#52575e')
  }

  if (withSnow) {
    const sg = new BoxGeometry(0.045, 0.03, len * 0.94)
    sg.rotateX(pitch)
    sg.rotateY(yaw)
    sg.translate((x0 + x1) / 2, (y0 + y1) / 2 + h + 0.025, (z0 + z1) / 2)
    snow.push(sg, '#d5e0ee')
  }
}

function addCagedLamp(
  steel: Collector,
  glow: Collector,
  x: number,
  y: number,
  z: number,
  wallOffsetZ = 0,
) {
  steel.box([x, y, z], [0.14, 0.22, 0.14], '#33383e')
  const front = z + wallOffsetZ
  for (const edge of [-0.23, -0.05]) {
    steel.cyl([x, y + edge, front], 0.074, 0.074, 0.025, 8, undefined, '#3a4047')
  }
  for (let rib = 0; rib < 5; rib++) {
    const angle = rib * Math.PI * 0.4
    steel.cyl([x + 0.062 * Math.cos(angle), y - 0.14, front + 0.062 * Math.sin(angle)],
      0.006, 0.006, 0.18, 4, undefined, '#3a4047')
  }
  glow.cyl([x, y - 0.14, front], 0.047, 0.047, 0.15, 8)
}

function addArchiveShelf(
  steel: Collector,
  cardboard: Collector,
  paper: Collector,
  cx: number,
  floorY: number,
  cz: number,
  alongX: boolean,
  length = 2.0,
  frostTrim = false,
) {
  const w = alongX ? length : 0.56
  const d = alongX ? 0.56 : length
  const h = 2.05
  const frameCol = frostTrim ? '#64768a' : '#4a5058'
  const boxCol = frostTrim ? '#8ea2b8' : '#b28f67'
  const folderCol = frostTrim ? '#95abc2' : '#c7baa2'

  // Corner uprights
  for (const sx of [-w / 2 + 0.03, w / 2 - 0.03]) {
    for (const sz of [-d / 2 + 0.03, d / 2 - 0.03]) {
      steel.box([cx + sx, floorY + h / 2, cz + sz], [0.05, h, 0.05], frameCol)
    }
  }
  // 4 shelf tiers + cardboard boxes + upright binders
  for (const [idx, sy] of [0.18, 0.76, 1.34, 1.92].entries()) {
    steel.box([cx, floorY + sy, cz], [w, 0.04, d], frameCol)
    if (idx < 3) {
      const boxOffset = (idx % 2 === 0 ? -0.35 : 0.35) * (length * 0.45)
      const bx = alongX ? cx + boxOffset : cx
      const bz = alongX ? cz : cz + boxOffset
      cardboard.box([bx, floorY + sy + 0.17, bz], [0.42, 0.3, 0.38], boxCol)
      const fx = alongX ? cx - boxOffset * 0.85 : cx
      const fz = alongX ? cz : cz - boxOffset * 0.85
      paper.box([fx, floorY + sy + 0.16, fz], [alongX ? 0.48 : 0.32, 0.28, alongX ? 0.32 : 0.48], folderCol)
    } else {
      // Top row storage boxes
      cardboard.box([cx, floorY + sy + 0.16, cz], [alongX ? 0.55 : 0.38, 0.28, alongX ? 0.38 : 0.55], boxCol)
    }
  }
}

function addSnowFillet(
  snow: Collector,
  x0: number,
  y: number,
  z0: number,
  x1: number,
  z1: number,
  inwardX: number,
  inwardZ: number,
  width: number,
  height: number,
  segs: number,
) {
  const g = new PlaneGeometry(1, 1, 6, segs)
  const pos = g.attributes.position as BufferAttribute
  const uv = g.attributes.uv
  const colors = new Float32Array(pos.count * 3)
  const low = new Color('#a9b9cd')
  const high = new Color('#e3ecf4')
  const tint = new Color()
  const dx = x1 - x0
  const dz = z1 - z0
  const inwardOnRight = dx * inwardZ - dz * inwardX < 0

  for (let i = 0; i < pos.count; i++) {
    // Preserve upward winding around all four sides of the facility.
    const across = inwardOnRight ? uv.getX(i) : 1 - uv.getX(i)
    const t = 1 - uv.getY(i)
    const taper = Math.sin(t * Math.PI) ** 0.52
    const ripple = 0.75 + 0.20 * Math.sin(t * 16.8 + x0) + 0.12 * Math.sin(t * 39.1 - z1)
    const spread = width * (0.13 + 0.87 * taper) * ripple
    const drift = Math.sin(across * Math.PI) * (1 - across) ** 0.65 * taper * ripple
    const offset = spread * across
    const top = height * 1.55 * drift
    pos.setXYZ(i, x0 + dx * t + inwardX * offset, y + 0.004 + top, z0 + dz * t + inwardZ * offset)
    tint.copy(low).lerp(high, Math.min(1, 0.60 + drift * 0.95))
    colors.set([tint.r, tint.g, tint.b], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.computeVertexNormals()
  snow.push(g)
}

export function buildColdStorageFacility(detailed: boolean, high = false): FacilityBatches {
  const concrete = new Collector()
  const paving = new Collector()
  const timber = new Collector()
  const steel = new Collector()
  const snow = new Collector()
  const brass = new Collector()
  const cardboard = new Collector()
  const paper = new Collector()
  const amberGlow = new Collector()
  const coldGlow = new Collector()
  const frostGlass = new Collector()

  // 1. Floor slabs & exterior stair treads + solid cliffside under-supports (zero floating slabs!)
  for (const f of coldStorageFloors) {
    const w = f.maxX - f.minX
    const d = f.maxZ - f.minZ
    const topY = f.topY ?? 0
    const stair = exteriorStairFloors.includes(f)
    const minY = stair ? topY - 0.17 : f.minY ?? topY - 0.45
    const h = topY - minY
    const cx = (f.minX + f.maxX) / 2
    const cz = (f.minZ + f.maxZ) / 2
    const terrace = high && topY === UPPER_Y && f.maxZ === 4.2
    if (terrace) {
      const slab = new BoxGeometry(w, h, d, 54, 1, 16)
      slab.translate(cx, minY + h / 2, cz)
      paintGeometry(slab, '#969da6')
      const tint = new Color()
      const frost = new Color('#d7dfeb')
      const color = slab.attributes.color
      const p = slab.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        const z = p.getZ(i)
        const streak = Math.sin(x * 1.85 + z * 1.1) * Math.sin(x * 5.4 - z * 3.3)
        const thinSnow = Math.max(0, Math.sin(x * 0.72 + z * 1.28) * 0.40 + streak * 0.24 + (z - 2.2) * 0.20)
        tint.setRGB(color.getX(i), color.getY(i), color.getZ(i)).lerp(frost, thinSnow * 0.58)
        color.setXYZ(i, tint.r, tint.g, tint.b)
      }
      paving.push(slab)
    } else {
      paving.box([cx, minY + h / 2, cz], [w, h, d], '#969da6')
    }
  }
  // Solid stair stringer spine & rock footing under the 18-step exterior stair (Z: 4.20 -> 11.04)
  for (const s of exteriorStairFloors) {
    const d = s.maxZ - s.minZ
    const cz = (s.minZ + s.maxZ) / 2
    const topY = s.topY ?? 0
    concrete.box([5.4, (topY - 0.18 - 24) / 2, cz], [2.38, topY - 0.18 + 24, d], '#6c737d')
    // Snow accumulation along stair sides
    snow.box([4.36, topY + 0.035, cz], [0.28, 0.07, d * 0.86], '#dce6f2')
    snow.box([6.44, topY + 0.035, cz], [0.28, 0.07, d * 0.86], '#dce6f2')
  }

  // Embed cores below the lowest surveyed ground and keep the concrete cap attached to the slab.
  for (const px of [-10.2, -5.8, -1.4, 3.0, 6.2]) {
    concrete.box([px, -6.5, 3.85], [0.65, 19, 0.65], '#6b727c')
    concrete.box([px, 2.37, 3.85], [0.88, 0.70, 0.88], '#747980')
  }
  for (const [px, pz] of [[3.8, 17.0], [8.0, 17.0], [13.5, 13.8], [18.5, 13.8]]) {
    concrete.box([px, -14, pz], [0.65, 28, 0.65], '#6b727c')
  }

  // Bedrock-facing retaining blocks beneath both tunnel thresholds and the archive's north wall.
  concrete.box([-18.5, -5.7, -1.1], [4.9, 16.7, 2.65], '#626972')
  concrete.box([-3.5, -4.3, -6.25], [15.1, 14.2, 1.05], '#646c76')
  concrete.box([23, -11.1, 12.7], [4.9, 21.4, 2.7], '#626972')

  // 2. Concrete walls
  for (const [[x, y, z], [w, h, d]] of coldStorageWallBoxes) {
    concrete.box([x, y, z], [w, h, d], '#7a818b')
  }

  // 3. Timber ceilings, exposed ceiling joists, and steel brackets (01-hero.png & 02-interior.png)
  timber.box([-3.5, 6.32, -3.5], [15.4, 0.16, 6.6], '#7a593c') // Archive Room timber ceiling
  timber.box([-2.2, 6.42, 1.4], [18.2, 0.16, 3.2], '#745438')  // Terrace soffit timber overhang
  timber.box([-13.6, 6.32, -1.0], [4.8, 0.16, 5.0], '#745438') // Restoration room ceiling
  concrete.box([-2.2, 6.72, -1.9], [18.8, 0.42, 10.2], '#737a84') // Upper concrete roof slab
  concrete.box([8.5, 6.45, -3.5], [9.0, 0.55, 5.2], '#737a84')   // Frozen vault roof slab
  concrete.box([-18.5, 6.35, -1.1], [5.4, 0.6, 3.6], '#666e78')  // Arrival tunnel roof

  // Exposed timber joists & steel gusset brackets across Archive & Terrace soffit
  for (let jx = -10.5; jx <= 6.2; jx += 2.35) {
    timber.box([jx, 6.18, -1.9], [0.22, 0.24, 9.4], '#5d4129')
    steel.box([jx, 6.02, -0.05], [0.16, 0.22, 0.28], '#353a40')
  }
  // Roof parapet railing + subtle rooftop meteorological antenna/dish matching 01-hero.png & 03-exterior.png
  addPipeRailing(steel, snow, -11.2, 6.93, 3.1, 6.8, 6.93, 3.1, 7)
  addPipeRailing(steel, snow, -11.2, 6.93, -3.0, -11.2, 6.93, 3.1, 3)
  addPipeRailing(steel, snow, 6.8, 6.93, -3.0, 6.8, 6.93, 3.1, 3)
  steel.cyl([5.4, 8.1, 2.2], 0.04, 0.06, 2.3, 6, undefined, '#4b525c')
  steel.cyl([5.4, 8.75, 2.35], 0.36, 0.06, 0.14, 10, [Math.PI / 3, 0, 0], '#6c7480')

  // 4. Two 6-Pane Frosted Industrial Windows + Heavy Steel Archive Door
  addIndustrialWindow(steel, frostGlass, snow, -7.9, -0.2)
  addIndustrialWindow(steel, frostGlass, snow, 0.9, -0.2)
  // Door jamb & propped-open steel archive door leaf (X in [-4.0..-2.4])
  steel.box([-3.2, 5.65, -0.2], [1.66, 0.12, 0.26], '#3c434a')
  steel.box([-4.0, 4.44, -0.2], [0.1, 2.4, 0.26], '#3c434a')
  steel.box([-2.4, 4.44, -0.2], [0.1, 2.4, 0.26], '#3c434a')
  steel.box([-2.45, 4.44, -0.82], [0.08, 2.32, 1.15], '#4d5761') // Propped open inward
  // Caged exterior amber lamps flanking the Archive Door & lower overlook
  addCagedLamp(steel, amberGlow, -4.35, 5.25, 0.04, 0.04)
  addCagedLamp(steel, amberGlow, -2.05, 5.25, 0.04, 0.04)
  addCagedLamp(steel, amberGlow, -10.85, 5.1, 0.04, 0.04)
  addCagedLamp(steel, amberGlow, 4.12, 0.88, 13.8, 0)

  // 5. Timber-framed Departure Tunnel portal (X=20.5..25.5, Z=11.2..14.2, matching 03-exterior.png)
  timber.box([20.6, 1.48, 11.45], [0.28, 2.95, 0.28], '#634832')
  timber.box([20.6, 1.48, 13.95], [0.28, 2.95, 0.28], '#634832')
  timber.box([20.6, 2.88, 12.7], [0.32, 0.28, 2.8], '#634832')
  timber.box([23.0, 2.92, 12.7], [5.0, 0.22, 3.0], '#5a402c')
  // Departure threshold stone frame at East end
  concrete.box([25.25, 1.35, 12.7], [0.25, 2.5, 2.2], '#3f4956')
  coldGlow.box([25.12, 1.35, 12.7], [0.06, 2.1, 1.4])

  // Return portal recess in Arrival Tunnel (X = -20.8)
  concrete.box([-20.75, 4.45, -1.1], [0.22, 2.4, 2.1], '#5c6670')
  amberGlow.box([-20.62, 4.45, -1.1], [0.05, 2.0, 1.35])

  // 6. All Perimeter, Staircase, and Overlook Metal Pipe Railings
  addPipeRailing(steel, snow, -11.1, UPPER_Y, 1.4, -11.1, UPPER_Y, 4.15, 2)
  addPipeRailing(steel, snow, -11.1, UPPER_Y, 4.15, 4.15, UPPER_Y, 4.15, 6)
  addPipeRailing(steel, snow, 6.72, UPPER_Y, -0.15, 6.72, UPPER_Y, 4.15, 2)
  addPipeRailing(steel, snow, 4.2, UPPER_Y, -0.15, 6.72, UPPER_Y, -0.15, 2)
  // Exterior staircase sloped handrails
  addPipeRailing(steel, snow, 4.12, UPPER_Y, 4.2, 4.12, LOWER_Y, 11.04, 4)
  addPipeRailing(steel, snow, 6.68, UPPER_Y, 4.2, 6.68, LOWER_Y, 11.04, 4)
  // Lower overlook & walkway railings
  addPipeRailing(steel, snow, 3.3, LOWER_Y, 11.04, 3.3, LOWER_Y, 17.5, 3)
  addPipeRailing(steel, snow, 3.3, LOWER_Y, 17.5, 8.5, LOWER_Y, 17.5, 3)
  addPipeRailing(steel, snow, 8.5, LOWER_Y, 14.35, 8.5, LOWER_Y, 17.5, 2)
  addPipeRailing(steel, snow, 8.5, LOWER_Y, 14.35, 20.5, LOWER_Y, 14.35, 5)

  // 7. Interior Archive Props, Restoration Bench, Tape Recorder, Guitar, Desk & Mountain Bench
  // 02 Restoration Bench (X=-13.7, Z=-2.7)
  steel.box([-13.7, UPPER_Y + 0.45, -2.7], [1.9, 0.85, 0.8], '#4b525a')
  timber.box([-13.7, UPPER_Y + 0.9, -2.7], [1.98, 0.06, 0.86], '#886544')
  brass.cyl([-14.3, UPPER_Y + 1.12, -2.7], 0.03, 0.08, 0.36, 8)
  amberGlow.cyl([-14.3, UPPER_Y + 1.32, -2.7], 0.09, 0.13, 0.14, 8)
  paper.box([-13.5, UPPER_Y + 0.95, -2.65], [0.46, 0.04, 0.34], '#ded3be')
  coldGlow.cyl([-13.0, UPPER_Y + 1.0, -2.7], 0.16, 0.16, 0.08, 10) // Half-thawed tape reel

  // 03 Archive Work Desk, Chair, Lamp, Notebook & Mug (X=-3.6, Z=-2.25)
  timber.box([-3.6, UPPER_Y + 0.74, -2.25], [2.4, 0.07, 1.05], '#7e5637')
  timber.box([-4.55, UPPER_Y + 0.36, -2.25], [0.42, 0.72, 0.95], '#6d482d')
  timber.box([-2.65, UPPER_Y + 0.36, -2.25], [0.42, 0.72, 0.95], '#6d482d')
  brass.cyl([-4.45, UPPER_Y + 0.98, -2.0], 0.025, 0.08, 0.42, 8)
  amberGlow.cyl([-4.35, UPPER_Y + 1.18, -1.95], 0.08, 0.12, 0.14, 8)
  paper.box([-3.55, UPPER_Y + 0.79, -2.18], [0.52, 0.03, 0.36], '#e6dcc8') // Open engineering notebook
  paper.box([-2.95, UPPER_Y + 0.8, -2.35], [0.42, 0.06, 0.3], '#d8ceb8')  // Stack of circuit sketches
  paper.cyl([-3.2, UPPER_Y + 0.83, -2.02], 0.048, 0.042, 0.1, 8, undefined, '#c9bfb0') // Mug
  // Swivel chair
  timber.box([-3.6, UPPER_Y + 0.48, -3.05], [0.56, 0.09, 0.54], '#63432b')
  timber.box([-3.6, UPPER_Y + 0.86, -3.28], [0.54, 0.62, 0.1], '#63432b')
  steel.cyl([-3.6, UPPER_Y + 0.24, -3.05], 0.035, 0.035, 0.44, 6, undefined, '#383d42')

  // Vintage Reel-to-Reel Tape Recorder on West Archive Side Table (X=-10.25, Z=-2.55)
  steel.box([-10.25, UPPER_Y + 0.42, -2.55], [0.85, 0.84, 0.65], '#474e56')
  timber.box([-10.25, UPPER_Y + 1.24, -2.55], [0.34, 0.78, 0.56], '#6f4b30')
  steel.box([-10.06, UPPER_Y + 1.02, -2.55], [0.04, 0.3, 0.48], '#31363c')
  brass.cyl([-10.04, UPPER_Y + 1.42, -2.7], 0.14, 0.14, 0.03, 12, [0, 0, Math.PI / 2])
  brass.cyl([-10.04, UPPER_Y + 1.42, -2.4], 0.14, 0.14, 0.03, 12, [0, 0, Math.PI / 2])

  // Acoustic Guitar leaning in NW Archive Corner (X=-9.45, Z=-5.2)
  const gBody = new CylinderGeometry(0.22, 0.26, 0.11, 12)
  gBody.rotateX(Math.PI / 2 - 0.18)
  gBody.translate(-9.45, UPPER_Y + 0.34, -5.2)
  timber.push(gBody, '#b47844')
  timber.cyl([-9.45, UPPER_Y + 0.78, -5.32], 0.025, 0.03, 0.58, 6, [-0.18, 0, 0], '#4a2e1a')

  // Archive & Frozen Vault Shelving
  addArchiveShelf(steel, cardboard, paper, -7.5, UPPER_Y, -6.2, true, 3.6)
  addArchiveShelf(steel, cardboard, paper, 0.6, UPPER_Y, -6.2, true, 3.6)
  addArchiveShelf(steel, cardboard, paper, -10.45, UPPER_Y, -4.3, false, 2.2)
  addArchiveShelf(steel, cardboard, paper, 8.4, UPPER_Y, -5.35, true, 5.2, true)
  addArchiveShelf(steel, cardboard, paper, 8.4, UPPER_Y, -1.65, true, 5.2, true)

  // Mountain-View Wooden Bench at Lower Overlook (X=5.9, Z=16.5, facing South valley)
  steel.box([5.0, LOWER_Y + 0.22, 16.5], [0.08, 0.44, 0.54], '#393e44')
  steel.box([6.8, LOWER_Y + 0.22, 16.5], [0.08, 0.44, 0.54], '#393e44')
  timber.box([5.9, LOWER_Y + 0.46, 16.5], [2.15, 0.07, 0.56], '#7a5c42')
  timber.box([5.9, LOWER_Y + 0.78, 16.25], [2.15, 0.28, 0.07], '#7a5c42')
  snow.box([5.9, LOWER_Y + 0.94, 16.25], [1.85, 0.035, 0.08], '#dce6f2')

  // 8. Irregular Wind-Drifted Snow Fillets along Railings, Walls, Roof Eaves & Overlook Curbs (keeping center paths exposed)
  const segs = detailed ? 18 : 10
  addSnowFillet(snow, -11.0, UPPER_Y, 4.15, 4.1, 4.15, 0, -1, 0.72, 0.14, segs)
  addSnowFillet(snow, -11.0, UPPER_Y, 1.45, -11.0, 4.15, 1, 0, 0.68, 0.14, Math.max(6, Math.floor(segs / 2)))
  addSnowFillet(snow, 6.65, UPPER_Y, 0.0, 6.65, 4.15, -1, 0, 0.52, 0.12, Math.max(6, Math.floor(segs / 2)))
  addSnowFillet(snow, -10.8, UPPER_Y, -0.05, -4.2, -0.05, 0, 1, 0.45, 0.09, Math.max(8, Math.floor(segs / 2)))
  addSnowFillet(snow, -2.2, UPPER_Y, -0.05, 3.9, -0.05, 0, 1, 0.42, 0.09, Math.max(8, Math.floor(segs / 2)))
  addSnowFillet(snow, 3.35, LOWER_Y, 17.45, 8.45, 17.45, 0, -1, 0.75, 0.14, Math.max(8, Math.floor(segs / 2)))
  addSnowFillet(snow, 3.35, LOWER_Y, 14.35, 3.35, 17.45, 1, 0, 0.55, 0.12, Math.max(6, Math.floor(segs / 2)))
  addSnowFillet(snow, 8.6, LOWER_Y, 14.35, 20.3, 14.35, 0, -1, 0.48, 0.11, segs)
  if (high) {
    addSnowFillet(snow, -9.7, UPPER_Y, 3.95, -5.7, 3.95, 0, -1, 1.28, 0.13, 26)
    addSnowFillet(snow, -0.9, UPPER_Y, 3.92, 3.9, 3.92, 0, -1, 1.10, 0.10, 25)
    addSnowFillet(snow, 8.8, LOWER_Y, 14.25, 13.4, 14.25, 0, -1, 1.07, 0.14, 19)
  }
  // Roof edge snow caps
  snow.box([-2.2, 6.95, 3.0], [18.4, 0.09, 0.42], '#dce6f2')
  snow.box([-2.2, 6.95, -6.7], [18.4, 0.09, 0.55], '#dce6f2')

  return {
    concrete: concrete.merge(),
    paving: paving.merge(),
    timber: timber.merge(),
    steel: steel.merge(),
    snow: snow.merge(),
    brass: brass.merge(),
    cardboard: cardboard.merge(),
    paper: paper.merge(),
    amberGlow: amberGlow.merge(),
    coldGlow: coldGlow.merge(),
    frostGlass: frostGlass.merge(),
  }
}
