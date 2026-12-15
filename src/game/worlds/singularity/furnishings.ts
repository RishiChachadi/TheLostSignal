import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'
import type { Quality } from '../../state/settings'
import { armillary, bench, benchPoint, consoles, entrances, hallHalfWidth, telescope } from './layout'
import { band, connector, panel } from './kit'
import { brass, dark, ivory, light, recess, silver, type Kit } from './structure'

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
  drum(k.trim, [x, .148, z], radius * .89, radius * .96, .04, n, brass)
  drum(k.stone, [x, height * .46 + .11, z], radius * .66, radius * .83, height * .87, n, ivory)
  drum(k.stone, [x, height - .046, z], radius * .85, radius * .72, .13, n, ivory)
  drum(k.trim, [x, height + .02, z], radius * .79, radius * .85, .03, n, brass)
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10
    k.trim.box([x + Math.cos(a) * radius * .773, height * .42, z + Math.sin(a) * radius * .773],
      [.025, height * .55, .025], silver, [0, -a, 0])
  }
}

function buildArmillary(k: Kit, n: number) {
  const { x, z } = armillary
  pedestal(k, x, z, .72, .79, n)
  const center: Triplet = [x, 1.86, z]
  drum(k.trim, [x, .96, z], .22, .29, .32, n, brass)
  drum(k.metal, [x, 1.21, z], .119, .17, .36, n, dark)
  ring(k.trim, center, .94, .05, n * 2, brass, [0, .31, .06])
  ring(k.trim, center, .77, .032, n * 2, '#dfbc7c', [.73, .92, .28])
  ring(k.metal, center, .64, .029, n * 2, silver, [1.06, -.38, -.44])
  ring(k.trim, center, .52, .028, n * 2, brass, [-.42, -.57, .36])
  ring(k.trim, center, .99, .028, n * 2, '#b58c50', [Math.PI / 2, 0, .04])
  ring(k.metal, center, .882, .013, n * 2, '#555052', [0, .31, .06])
  connector(k.trim, [x - .59, 1.86, z + .42], [x + .59, 1.86, z - .42], .036, .039, brass)
  k.metal.add(new SphereGeometry(.175, n, 12), center, '#456a78')
  k.trim.add(new SphereGeometry(.079, 10, 8), [x, 2.8, z], brass)
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48
    k.metal.box([x + .986 * Math.sin(a), 1.891, z + .986 * Math.cos(a)],
      [.012, .011, i % 4 ? .026 : .053], dark, [0, a, 0])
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
  const axis = (d: number): Triplet => [x - d * .09, 1.88 + d * .35, z - d * .932]
  drum(k.trim, axis(.07), .17, .125, 1.41, n, brass, rotation)
  drum(k.metal, axis(0), .181, .182, .28, n, dark, rotation)
  drum(k.trim, axis(.78), .231, .171, .30, n, '#d4b27b', rotation)
  drum(k.metal, axis(.922), .225, .225, .045, n, dark, rotation)
  drum(k.panel, axis(.949), .182, .182, .02, n, '#314c62', rotation)
  drum(k.trim, axis(-.68), .087, .066, .34, n, brass, rotation)
  drum(k.metal, axis(-.86), .077, .077, .095, n, dark, rotation)
  drum(k.panel, axis(-.911), .044, .044, .016, n, '#345368', rotation)
  connector(k.trim, [x + .32, 1.43, z], [x + .59, 1.43, z], .035, .04, brass)
  ring(k.trim, [x + .59, 1.43, z], .128, .018, n, '#d3ae75', [0, Math.PI / 2, 0])
  k.metal.add(new SphereGeometry(.046, 10, 8), [x + .61, 1.55, z], dark)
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
  moulding(.505, .59, .075, k.panel, '#5e5050')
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
    [.49, .03, .235], '#315263', [-.25, yaw, 0])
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
    [1.67, .23, .21, ivory, k.stone],
    [1.58, .064, .24, brass, k.trim],
    [1.53, .032, .24, accent, k.glow],
  ] as const) {
    band(batch, (t, u, v) => {
      const a = t * Math.PI
      return p(Math.cos(a) * (r + w * u), 1.58 + Math.sin(a) * (r + w * u), d + .14 * v)
    }, n, colour)
    for (const edge of [-1, 1]) batch.box(p(edge * (r + .5 * w), .79, d + .067), [w, 1.58, .14], colour, rotation)
  }
  const doorFace = panel((u, v) => {
    const a = Math.PI * u
    return p(1.57 * Math.cos(a), 1.53 + 1.57 * Math.sin(a) * v, .19)
  }, n * 2, 3)
  k.panel.add(doorFace, origin, '#4a4846')
  k.panel.box(p(0, .775, .16), [3.15, 1.55, .09], '#4a4846', rotation)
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
    const geometry = panel((u, v) => [side * (hallHalfWidth - .61), 2.04 + .44 * v,
      z + side * (u - .5) * 2.64], 1, 1)
    const uv = geometry.getAttribute('uv')
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setY(vertex, (uv.getY(vertex) + 3 - index) / 4)
    }
    signs.add(geometry, origin, '#ffffff')
  })
  return signs.finish()
}
