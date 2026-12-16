import { CylinderGeometry, Euler, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'
import type { Quality } from '../../state/settings'
import { openDoor, armillary, bench, benchPoint, consoles, entrances, hallHalfWidth, telescope } from './layout'
import { band, connector, panel } from './kit'
import { brass, bronze, dark, ivory, limestone, light, recess, silver, type Kit } from './structure'

const tau = 2 * Math.PI
const origin: Triplet = [0, 0, 0]

function drum(batch: StaticGeometry, p: Triplet, top: number, bottom: number, depth: number,
  segments: number, colour: string, rotation?: Triplet) {
  batch.add(new CylinderGeometry(top, bottom, depth, segments), p, colour, rotation)
}

function ring(batch: StaticGeometry, p: Triplet, radius: number, tube: number, segments: number,
  colour: string, rotation: Triplet, arc = tau) {
  batch.add(new TorusGeometry(radius, tube, 7, segments, arc), p, colour, rotation)
}

function pedestal(k: Kit, x: number, z: number, radius: number, height: number, n: number) {
  drum(k.stone, [x, 0.066, z], radius * .97, radius, .132, n, ivory)
  drum(k.metal, [x, .050, z], radius * 1.01, radius * .99, .042, n, '#535b5b')
  drum(k.trim, [x, .148, z], radius * .89, radius * .96, .024, n, brass)
  drum(k.stone, [x, height * .46 + .11, z], radius * .66, radius * .83, height * .87, n, ivory)
  drum(k.stone, [x, height - .046, z], radius * .85, radius * .72, .13, n, ivory)
  drum(k.trim, [x, height + .02, z], radius * .79, radius * .85, .03, n, brass)
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10
    k.metal.box([x + Math.cos(a) * radius * .773, height * .42, z + Math.sin(a) * radius * .773],
      [.025, height * .55, .025], silver, [0, -a, 0])
  }
}

function buildArmillary(k: Kit, n: number) {
  const { x, z } = armillary
  pedestal(k, x, z, .72, .79, n)
  const center: Triplet = [x, 1.86, z]
  drum(k.trim, [x, .96, z], .22, .29, .32, n, brass)
  drum(k.metal, [x, 1.21, z], .119, .17, .36, n, dark)
  const cage: Triplet = [0, .31, .06]
  ring(k.trim, center, .94, .043, n * 2, brass, cage)
  ring(k.metal, center, .948, .014, n * 2, bronze, [0, .31, .06])
  const tilted: Triplet = [.73, .92, .28]
  ring(k.trim, center, .77, .032, n * 2, '#c6b68d', tilted)
  ring(k.metal, center, .64, .029, n * 2, silver, [1.06, -.38, -.44])
  ring(k.trim, center, .52, .028, n * 2, brass, [-.42, -.57, .36])
  ring(k.trim, center, .99, .028, n * 2, '#b58c50', [Math.PI / 2, 0, .04])
  ring(k.metal, center, .882, .013, n * 2, '#555052', [0, .31, .06])
  connector(k.trim, [x - .59, 1.86, z + .42], [x + .59, 1.86, z - .42], .036, .039, brass)
  k.metal.add(new SphereGeometry(.174, n, 12), center, '#56848b')
  ring(k.trim, center, .174, .009, n, brass, [Math.PI / 2, 0, 0])
  const origin = new Vector3(...center)
  for (const angle of [cage, tilted]) {
    const radius = angle === cage ? .945 : .774
    const euler = new Euler(...angle)
    for (const side of [-1, 1]) {
      const axle = new Vector3(side * radius, 0, 0).applyEuler(euler).add(origin)
      const inner = new Vector3(side * (radius - .16), 0, 0).applyEuler(euler).add(origin)
      connector(k.metal, inner.toArray(), axle.toArray(), .052, .052, bronze)
      k.trim.add(new SphereGeometry(.061, 9, 7), axle.toArray(), brass)
      k.metal.add(new SphereGeometry(.029, 7, 5), axle.addScaledVector(
        new Vector3(side, 0, 0).applyEuler(euler), .049).toArray(), silver)
    }
  }
  const marks = n === 18 ? 48 : 72
  for (let i = 0; i < marks; i++) {
    const a = i * tau / marks
    const major = i % (marks / 12) === 0
    k.metal.box([x + .986 * Math.sin(a), 1.895, z + .986 * Math.cos(a)],
      [major ? .016 : .010, .007, major ? .052 : .024], bronze, [0, a, 0])
  }
  const bearing: Triplet = [x, .91, z]
  ring(k.metal, bearing, .23, .027, n, bronze, [Math.PI / 2, 0, 0])
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6
    drum(k.metal, [x + Math.sin(a) * .265, .893, z + Math.cos(a) * .265],
      .019, .021, .027, 6, silver)
  }
}

function buildTelescope(k: Kit, n: number) {
  const { x, z } = telescope
  pedestal(k, x, z, .6, .71, n)
  drum(k.metal, [x, .87, z], .18, .26, .30, n, dark)
  drum(k.trim, [x, 1.17, z], .12, .17, .54, n, brass)
  for (const sign of [-1, 1]) {
    connector(k.trim, [x, 1.23, z], [x + sign * .25, 1.47, z], .11, .14, brass)
    connector(k.trim, [x + sign * .25, 1.46, z], [x + sign * .25, 1.83, z], .10, .14, brass)
    drum(k.metal, [x + sign * .258, 1.83, z], .102, .102, .13, n, silver, [0, 0, Math.PI / 2])
  }
  const rotation: Triplet = [-1.21, 0, .09]
  const unit = new Vector3(0, 1, 0).applyEuler(new Euler(...rotation))
  const tube = new Vector3(x, 1.88, z)
  const axis = (d: number): Triplet => tube.clone().addScaledVector(unit, d).toArray()
  drum(k.trim, axis(.07), .17, .125, 1.41, n, brass, rotation)
  drum(k.metal, axis(0), .181, .182, .28, n, dark, rotation)
  drum(k.trim, axis(.70), .211, .174, .18, n, '#c0aa7c', rotation)
  k.trim.add(new CylinderGeometry(.224, .213, .27, n, 1, true), axis(.848), brass, rotation)
  k.metal.add(new CylinderGeometry(.204, .196, .225, n, 1, true), axis(.853), dark, rotation)
  k.metal.add(new CylinderGeometry(.230, .230, .035, n, 1, true), axis(.973), bronze, rotation)
  k.metal.add(new SphereGeometry(.195, n, 12), axis(.81), '#3a6574', rotation, [1, .24, 1])
  k.trim.add(new SphereGeometry(.174, n, 10, 0, tau, 0, Math.PI / 2),
    axis(.840), '#456d76', rotation, [1, .13, 1])
  for (const offset of [-.43, -.22, .195, .39]) {
    drum(k.metal, axis(offset), .183, .180, .032, n, offset < 0 ? bronze : silver, rotation)
  }
  drum(k.trim, axis(-.68), .087, .066, .34, n, brass, rotation)
  drum(k.metal, axis(-.86), .077, .077, .095, n, dark, rotation)
  drum(k.panel, axis(-.911), .044, .044, .016, n, '#345368', rotation)
  connector(k.trim, [x + .32, 1.43, z], [x + .59, 1.43, z], .035, .04, brass)
  const wheel: Triplet = [x + .59, 1.43, z]
  ring(k.trim, wheel, .128, .018, n, brass, [0, Math.PI / 2, 0])
  drum(k.metal, wheel, .052, .052, .055, 10, bronze, [0, 0, Math.PI / 2])
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    connector(k.metal, wheel, [wheel[0], wheel[1] + .119 * Math.cos(a), z + .119 * Math.sin(a)],
      .014, .016, silver)
  }
  k.metal.add(new SphereGeometry(.046, 10, 8), [x + .61, 1.55, z], dark)
  for (const side of [-1, 1]) {
    drum(k.trim, [x + side * .31, 1.83, z], .077, .077, .044, n, bronze, [0, 0, Math.PI / 2])
    drum(k.metal, [x + side * .335, 1.83, z], .035, .035, .035, 8, silver, [0, 0, Math.PI / 2])
  }
}

function observationBench(k: Kit, n: number) {
  const moulding = (y: number, width: number, height: number, batch: StaticGeometry, colour: string, front = 0) => {
    band(batch, (t, u, v) => {
      const a = (1 - 2 * t) * bench.angle
      const [x, , z] = benchPoint(a)
      return [x, y + v * height, z + front + width * (u - .5)]
    }, n * 2, colour)
  }
  moulding(.38, .64, .12, k.stone, ivory)
  moulding(.47, .63, .041, k.trim, brass)
  moulding(.505, .59, .075, k.panel, '#455451')
  moulding(.71, .107, .12, k.stone, ivory, -.29)
  moulding(.823, .10, .027, k.trim, brass, -.29)
  for (const a of [-.33, -.128, .128, .33]) {
    const [x, , z] = benchPoint(a)
    k.stone.chamferBox([x, .198, z], [.23, .396, .51], .038, ivory, [0, -a, 0])
    k.trim.box([x, .031, z], [.27, .058, .54], brass, [0, -a, 0])
    connector(k.trim, [x, .40, z - .23], [x, .79, z - .29], .034, .068, brass)
  }
}

function scientificConsole(k: Kit, { x, z, yaw }: (typeof consoles)[number]) {
  for (const sign of [-1, 1]) {
    k.stone.chamferBox([x + sign * .61, .42, z], [.25, .84, .60], .06, ivory, [0, yaw, 0])
    k.trim.box([x + sign * .61, .06, z], [.37, .12, .70], brass, [0, yaw, 0])
  }
  k.stone.chamferBox([x, .91, z], [1.8, .25, .84], .05, ivory, [-.25, yaw, 0])
  k.panel.box([x, 1.044, z], [1.56, .038, .65], dark, [-.25, yaw, 0])
  const spot = (u: number, v: number): Triplet => [
    x + u * Math.cos(yaw) + v * Math.sin(yaw),
    1.07 + v * Math.sin(.25),
    z - u * Math.sin(yaw) + v * Math.cos(yaw),
  ]
  k.metal.box(spot(-.39, -.09), [.58, .03, .34], '#787164', [-.25, yaw, 0])
  k.glow.box(spot(-.39, -.10).map((value, i) => i === 1 ? value + .016 : value) as Triplet,
    [.49, .03, .235], '#42636c', [-.25, yaw, 0])
  for (let i = 0; i < 12; i++) {
    k.trim.box(spot(.01 + (i % 4) * .16, -.16 + Math.floor(i / 4) * .12),
      [.076, .045, .054], i % 4 ? '#a29d8c' : brass, [-.25, yaw, 0])
  }
  k.glow.box(spot(-.38, .19), [.5, .018, .018], light, [-.25, yaw, 0])
}

function door(k: Kit, { side, z, accent }: (typeof entrances)[number], n: number) {
  const x = side * (hallHalfWidth - .32)
  const rotation: Triplet = [0, side * -Math.PI / 2, 0]
  const p = (u: number, y: number, d = 0): Triplet => [x - side * d, y, z + side * u]
  for (const [r, w, d, colour, batch] of [
    [1.68, .235, .20, ivory, k.stone],
    [1.64, .035, .238, limestone, k.stone],
    [1.57, .066, .216, '#4a5654', k.panel],
    [1.535, .028, .228, accent, k.metal],
  ] as const) {
    band(batch, (t, u, v) => {
      const a = t * Math.PI
      return p(Math.cos(a) * (r + w * u), 1.58 + Math.sin(a) * (r + w * u), d + .14 * v)
    }, n, colour)
    for (const edge of [-1, 1]) batch.box(p(edge * (r + .5 * w), .79, d + .067), [w, 1.58, .14], colour, rotation)
  }
  if (openDoor(z)) {
    k.trim.box(p(0, 3.72, .247), [2.78, .54, .065], brass, rotation)
    k.stone.add(panel((u, v) => {
      const a = u * Math.PI
      const base = 1.58 + 1.57 * Math.sin(a)
      return p(1.57 * Math.cos(a), base + (3.18 - base) * v, .17)
    }, n, 1), origin, limestone)
    if (side === 1) return
    k.panel.box([-12.91, -.135, z], [3.06, .27, 3.18], limestone)
    k.panel.box([-12.8, 3.14, z], [3.4, .15, 3.35], dark)
    for (const edge of [-1, 1]) {
      k.stone.box([-12.8, 1.52, z + edge * 1.62], [3.44, 3.08, .12], limestone)
      k.trim.box([-12.8, .012, z + edge * 1.13], [3.1, .02, .042], brass)
    }
    k.panel.add(panel((u, v) => [-11 + v * -3.44, 1.55 + 1.55 * Math.sin(u * Math.PI),
      z + 1.55 * Math.cos(u * Math.PI)], n, 2), origin, bronze)
    for (const x of [-11.3, -12.68, -14.12]) {
      band(k.stone, (t, w, d) => [x + .18 * d, 1.55 + (1.49 + .26 * w) * Math.sin(t * Math.PI),
        z + (1.49 + .26 * w) * Math.cos(t * Math.PI)], n, ivory)
      band(k.glow, (t, w, d) => [x + .06 + .04 * d, 1.55 + (1.48 + .02 * w) * Math.sin(t * Math.PI),
        z + (1.48 + .02 * w) * Math.cos(t * Math.PI)], n, accent)
      for (const edge of [-1, 1]) k.stone.box([x + .09, .78, z + edge * 1.59], [.18, 1.56, .2], ivory)
    }
    return
  }
  const doorFace = panel((u, v) => {
    const a = Math.PI * u
    return p(1.57 * Math.cos(a), 1.53 + 1.57 * Math.sin(a) * v, .19)
  }, n * 2, 3)
  k.panel.add(doorFace, origin, '#343f42')
  k.panel.box(p(0, .775, .16), [3.15, 1.55, .09], '#343f42', rotation)
  k.trim.box(p(0, 1.025, .228), [.019, 2.05, .018], silver, rotation)
  for (const edge of [-1, 1]) {
    k.panel.box(p(edge * .39, 1.18, .219), [.59, .12, .03], recess, rotation)
    k.glow.box(p(edge * .26, 1.18, .267), [.15, .016, .012], accent, rotation)
  }
  k.trim.box(p(0, 2.26, .247), [2.78, .54, .065], brass, rotation)
}

export function buildFurnishings(k: Kit, quality: Quality) {
  const n = quality === 'low' ? 18 : quality === 'standard' ? 25 : 36
  buildArmillary(k, n)
  buildTelescope(k, n)
  observationBench(k, n)
  consoles.forEach(console => scientificConsole(k, console))
  entrances.forEach(entrance => door(k, entrance, n))
}

export function buildSigns() {
  const signs = new StaticGeometry()
  entrances.forEach(({ side, z }, index) => {
    const geometry = panel((u, v) => [side * (hallHalfWidth - .61), (openDoor(z) ? 3.5 : 2.04) + .44 * v,
      z + side * (u - .5) * 2.64], 1, 1)
    const uv = geometry.getAttribute('uv')
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setY(vertex, (uv.getY(vertex) + 3 - index) / 4)
    }
    signs.add(geometry, origin, '#ffffff')
  })
  return signs.finish()
}
