import {
  CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry, type Material,
} from 'three'
import type { Quality } from '../../state/settings'
import type { Triplet } from '../receiver/layout'
import type { StaticGeometry } from '../../rendering/staticGeometry'
import { band, panel } from './kit'
import { brass, bronze, createKit, dark, ivory, light, limestone, silver } from './structure'
import { labRibs, type Room } from './labs'

export const circle = 2 * Math.PI
const origin: Triplet = [0, 0, 0]
export function canvasMap(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return { map, c: canvas.getContext('2d')! }
}

function chart(r: Room, size: number) {
  const { c, map } = canvasMap(size, size)
  map.anisotropy = 4
  const { half, front, back } = r
  c.setTransform(size / (2 * half), 0, 0, size / (front - back), size / 2, -back * size / (front - back))
  const quantum = r.id === 'quantum'
  const floor = c.createRadialGradient(0, -2, 0, 0, 0, half * 1.25)
  floor.addColorStop(0, quantum ? '#9192a9' : '#fff4dd')
  floor.addColorStop(.68, quantum ? '#65687b' : '#cecac0')
  floor.addColorStop(1, quantum ? '#282f40' : '#807e77')
  c.fillStyle = floor
  c.fillRect(-half, back, half * 2, front - back)
  c.fillStyle = '#44332160'
  for (let i = -10; i <= 12; i += 2) {
    c.fillRect(-half, i, half * 2, .013)
    c.fillRect(i, back, .013, 22)
  }
  c.strokeStyle = quantum ? '#b8b7ca' : '#83603c'
  for (const radius of [2.7, 2.8, 3.4, 4.95, 5.1, 6.6]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, circle)
    c.lineWidth = radius === 4.95 ? .059 : .028
    c.stroke()
  }
  for (let i = 0; i < 120; i++) {
    c.rotate(circle / 120)
    c.fillStyle = i % 5 ? '#937852' : '#624e37'
    c.fillRect(0, 2.85, i % 5 ? .02 : .045, i % 5 ? .12 : .4)
  }
  function pool(x: number, z: number, w: number, d: number) {
    c.save()
    c.translate(x, z)
    c.scale(w, d)
    const g = c.createRadialGradient(0, 0, .1, 0, 0, 1)
    g.addColorStop(0, '#181720eb')
    g.addColorStop(.55, '#291e208f')
    g.addColorStop(1, '#161a2100')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  pool(0, r.desk, 1.78, .82)
  pool(0, 0, quantum ? 3.7 : 3.2, quantum ? 1.8 : 3.2)
  for (const side of [-1, 1]) pool(side * 4, -.9, 1.6, 1.56)
  return map
}

export function chamber(r: Room, quality: Quality) {
  const root = new Group()
  root.position.set(r.x, 0, r.z)
  root.rotation.y = r.side ? 0 : Math.PI / 2
  const k = createKit()
  const n = quality === 'low' ? 32 : quality === 'standard' ? 48 : 64
  const updates: ((dt: number) => void)[] = []
  function mesh(geometry: BufferGeometry, material: Material, p: Triplet = origin) {
    const object = new Mesh(geometry, material)
    object.position.set(...p)
    root.add(object)
    return object
  }
  function display(w: number, h: number, at: Triplet, pixels = 512, height = 192, tilt = 0) {
    const { c, map } = canvasMap(pixels, height)
    const face = mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }), at)
    face.rotation.x = tilt
    return { c, map, face }
  }
  function drum(batch: StaticGeometry, x: number, y: number, z: number, radius: number,
    h: number, color: string, top = radius, segments = n) {
    batch.add(new CylinderGeometry(top, radius, h, segments), [x, y, z], color)
  }
  function hoop(batch: StaticGeometry, x: number, y: number, z: number, radius: number, w: number, h: number, color: string) {
    band(batch, (t, u, v) => [x + (radius + w * u) * Math.cos(t * circle), y + h * v,
      z + (radius + w * u) * Math.sin(t * circle)], n, color)
  }

  const { half, front, back, desk } = r
  const q = r.id === 'quantum'
  const wall = q ? '#606376' : '#b8b6ac'
  const height = q ? 6.8 : 9.6
  const floor = panel((u, v) => [(u * 2 - 1) * half, 0, front + (back - front) * v], 1, 1)
  mesh(floor, new MeshLambertMaterial({ map: chart(r, n === 32 ? 768 : 1536) }))
  k.panel.box([0, -.22, (back + front) / 2], [half * 2, .43, front - back], bronze)
  // Recess the structural slab below the engraved surface.
  const door = r.side ? r.door - r.z : r.z - r.door
  const end = r.side ? 0 : front
  const sideWall = (a: number, b: number, right: boolean) =>
    k.stone.box([right ? half : -half, height / 2, (a + b) / 2], [.26, height, b - a], wall)
  sideWall(back, front, false)
  if (r.side) {
    sideWall(back, door - 1.55, true)
    sideWall(door + 1.55, front, true)
    k.stone.box([half, (height + 3.06) / 2, door], [.26, height - 3.06, 3.1], wall)
    k.stone.box([0, height / 2, front], [2 * half, height, .26], wall)
  } else {
    sideWall(back, front, true)
    for (const s of [-1, 1]) {
      const limit = door + s * 1.55
      k.stone.box([(s * half + limit) / 2, height / 2, end], [half - s * limit, height, .26], wall)
    }
    k.stone.box([door, (height + 3.06) / 2, end], [3.1, height - 3.06, .26], wall)
  }
  k.stone.box([0, height, (back + front) / 2], [2 * half, .4, front - back], wall)
  // Elliptic ivory ribs wrap over the panorama and continue down to plated feet.
  const spring = q ? 2.8 : 3.35
  // Inset bays and side instruments break up the window returns.
  const ribs = labRibs(r)
  for (const s of [-1, 1]) {
    for (let j = 1; j < ribs.length; j++) {
      if (r.side && s > 0 && j === 3) continue
      const length = ribs[j] - ribs[j - 1] - .66
      const z = (ribs[j] + ribs[j - 1]) / 2
      const x = s * (half - .18)
      k.panel.box([x, 2.21, z], [.09, 4.42, length], q ? '#242739' : '#7d7d76')
      k.stone.chamferBox([x - s * .06, 2.1, z], [.11, 3.36, length - .25], .035, q ? wall : '#d1c8b9')
      for (const h of [.26, 3.99, 4.28]) {
        k.stone.chamferBox([s * (half - .31), h, z], [.43, .2, length + .12], .04, limestone)
        k.glow.box([s * (half - .42), h - .11, z], [.05, .023, length - .14], r.color)
      }
      if (length < 2.15) continue
      const scale = Math.min(1.42, length * .43)
      for (const radius of [.35, .78, .88, 1]) {
        band(k.trim, (t, u, v) => [x - s * (.19 + .07 * v),
          2.1 + (radius * scale + .046 * u) * Math.cos(t * circle),
          z + (radius * scale + .046 * u) * Math.sin(t * circle)], n, radius === 1 ? brass : bronze)
      }
      for (let m = 0; m < 24; m++) {
        const a = m * circle / 24
        k.trim.box([x - s * .224, 2.1 + .67 * scale * Math.cos(a), z + .67 * scale * Math.sin(a)],
          [.04, m % 3 ? .08 : .19, .028], brass, [a, 0, 0])
      }
      k.trim.add(new CylinderGeometry(.16, .24, .17, 16), [x - s * .19, 2.1, z], brass, [0, 0, s * Math.PI / 2])
    }
  }
  // Shallow soffit curved through the arch shoulders.
  for (let i = 0; i < 16; i++) {
    k.stone.add(panel((u, v) => {
      const a = (i + .006 + u * .988) * Math.PI / 16
      return [(half - .14) * Math.cos(a), spring + (height - spring - .16) * Math.sin(a),
        back + v * (front - back)]
    }, 3, 1), origin, i % 4 ? wall : limestone)
  }
  for (const z of ribs) {
    for (const [offset, w, d, material, color] of [
      [.12, .52, .65, k.stone, ivory], [.64, .09, .59, k.trim, bronze],
      [.73, .045, .55, k.glow, q ? '#b9b9ff' : light], [.775, .1, .46, k.stone, limestone],
    ] as const) {
      band(material, (t, u, v) => {
        const a = t * Math.PI
        const inset = offset + w * u
        return [(half - inset) * Math.cos(a), spring + (height - spring - inset) * Math.sin(a), z + d * (v - .5)]
      }, n / 2, color)
      for (const s of [-1, 1]) material.box([s * (half - offset - w / 2), spring / 2, z], [w, spring, d], color)
    }
    for (const s of [-1, 1]) k.stone.chamferBox([s * (half - .54), .27, z], [.99, .54, .88], .065, limestone)
  }
  for (const h of [height - .7, height - .47]) {
    hoop(k.trim, 0, h, 0, half * .49, .11, .16, brass)
    hoop(k.glow, 0, h - .02, 0, half * .49, .092, .018, light)
  }
  k.stone.box([0, .29, back], [half * 2, .58, .56], ivory)
  k.glass.box([0, height / 2, back], [2 * half, height, .035], '#91abc7')
  for (const y of [1.07, 5.7, 7.8].filter(y => y < height))
    k.trim.box([0, y, back + .11], [half * 2, .06, .16], silver)
  for (let i = -3; i <= 3; i++) {
    const x = r.side && i === 0 ? .05 : r.side && i === 1 ? 5.04 : (i + .5) * half / 3
    if (x >= half) continue
    k.metal.box([x, height / 2, back + .06], [.095, height, .2], silver)
    k.trim.box([x, .54, back + .44], [.065, 1.08, .065], bronze)
  }
  k.trim.box([0, 1.1, back + .44], [half * 2, .07, .07], brass)
  // The shared desk uses a sloping instrument plate with paired rotary banks.
  k.stone.chamferBox([0, .085, desk], [1.95, .17, .78], .04, limestone)
  k.panel.chamferBox([0, .55, desk], [1.63, .98, .55], .08, dark)
  for (const s of [-1, 1]) {
    k.stone.chamferBox([s * .78, .59, desk], [.23, 1, .65], .06, ivory)
    k.trim.box([s * .62, .59, desk + .29], [.05, .89, .045], brass)
  }
  for (let i = -6; i <= 6; i++) {
    k.metal.box([i * .077, .49, desk + .28], [.022, .43, .035], bronze)
    k.metal.box([i * .077, .49, desk - .28], [.022, .43, .035], bronze)
  }
  const tilt = -.86
  k.stone.chamferBox([0, 1.055, desk], [2.08, .78, .21], .07, ivory, [tilt, 0, 0])
  k.trim.chamferBox([0, 1.15, desk + .078], [1.94, .67, .061], .025, bronze, [tilt, 0, 0])
  k.panel.box([0, 1.18, desk + .107], [1.89, .62, .041], dark, [tilt, 0, 0])
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = (i - 1) * .172
    for (const x of [.62, .818]) {
      k.trim.add(new CylinderGeometry(.057, .073, .077, 16), [s * x, 1.23 + f * .65, desk + .15 - f * .76],
        i === 0 ? brass : silver, [Math.PI / 2 + tilt, 0, 0])
      k.glow.box([s * x, 1.27 + f * .65, desk + .182 - f * .76], [.014, .05, .012], r.color, [tilt, 0, 0])
    }
  }
  const lcd = display(1.01, .485, [0, 1.205, desk + .131], 512, 246, tilt)
  function readout(lines: string[]) {
    const { c, map } = lcd
    c.fillStyle = '#101e26'
    c.fillRect(0, 0, 512, 246)
    c.fillStyle = r.color
    c.font = '24px monospace'
    c.fillText('IV   /   ' + r.id.toUpperCase(), 22, 39)
    c.fillRect(22, 57, 468, 2)
    c.font = '30px monospace'
    lines.forEach((line, i) => {
      c.fillStyle = i === 0 ? '#fbe4bb' : '#afe3ee'
      c.fillText(line, 22, 108 + i * 53, 468)
    })
    map.needsUpdate = true
  }
  function finish() {
    const lit = { side: DoubleSide, vertexColors: true }
    const stone = k.stone.finish()
    const positions = stone.getAttribute('position')
    const colors = stone.getAttribute('color')
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i), z = positions.getZ(i)
      const shade = (.65 + .38 * Math.min(1, y)) * (1 - .35 * Math.max(0, (y - 4) / 6))
      const bounce = Math.exp(-Math.abs(z) / 3)
      colors.setXYZ(i, colors.getX(i) * shade, colors.getY(i) * shade,
        colors.getZ(i) * shade * (1 + (q ? .7 : .09) * bounce))
    }
    mesh(stone, new MeshLambertMaterial(lit))
    mesh(k.panel.finish(), new MeshLambertMaterial(lit))
    mesh(k.trim.finish(), new MeshStandardMaterial({ ...lit, metalness: .43, roughness: .33 }))
    mesh(k.metal.finish(), new MeshStandardMaterial({ ...lit, metalness: .31, roughness: .41 }))
    mesh(k.glow.finish(), new MeshBasicMaterial(lit))
    mesh(k.glass.finish(), new MeshBasicMaterial({ ...lit, transparent: true, opacity: .048, depthWrite: false, forceSinglePass: true }))
  }
  function dispose() {
    root.traverse(obj => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
  }
  return { k, root, n, mesh, drum, hoop, display, updates, readout, finish, dispose }
}
export type Workshop = ReturnType<typeof chamber>
