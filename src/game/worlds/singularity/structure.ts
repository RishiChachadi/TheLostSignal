import { Color } from 'three'
import { StaticGeometry, randomGenerator } from '../../rendering/staticGeometry'
import type { Quality } from '../../state/settings'
import type { Triplet } from '../receiver/layout'
import {
  baffleZ, entryWidth, entryX, galleryEdge, galleryElevation, hallHalfWidth, passageEnd, passageHeight,
  railFront, railHeight, rear, ribs, ribBaseX, ribRadius, ribSpring, southInstrumentBays, vaultRadius, vaultSpring, wallBoxes,
  windowFront, windowPosts, windowTop,
} from './layout'
import { annulus, band, connector, panel } from './kit'

export const ivory = '#e2d7bf'
export const recess = '#817b72'
export const brass = '#cda66b'
export const silver = '#9e9c91'
export const dark = '#363438'
export const light = '#ffd7a0'
const origin: Triplet = [0, 0, 0]
const full = Math.PI * 2
const panelProjection = { metres: [2.4, 2.4] as const }

export function createKit() {
  return {
    stone: new StaticGeometry(panelProjection),
    trim: new StaticGeometry(),
    metal: new StaticGeometry(),
    glow: new StaticGeometry(),
    glass: new StaticGeometry(),
    panel: new StaticGeometry(),
  }
}

export type Kit = ReturnType<typeof createKit>

function floorChart(k: Kit, x: number, z: number, detail: number) {
  for (const [r, w] of [[1.13, 0.026], [2.15, 0.047], [2.25, 0.016], [3.65, 0.035], [3.88, 0.011]]) {
    band(k.trim, (t, u, v) => [x + (r + u * w) * Math.cos(-t * full), .006 + v * .003,
      z + (r + u * w) * Math.sin(-t * full)], 32 + detail * 16, brass)
  }
  for (let mark = 0; mark < 24; mark++) {
    const a = mark * full / 24
    k.trim.box([x + Math.sin(a) * 3.19, .008, z + Math.cos(a) * 3.19],
      [.019, .005, mark % 6 ? .21 : .44], brass, [0, a, 0])
  }
}

function floor(k: Kit, detail: number) {
  const random = randomGenerator(6091)
  k.stone.box([0, -0.25, -1.98], [hallHalfWidth * 2, 0.46, rear + 18.36], '#a89c88')
  const columns = 10
  const rows = 14
  const stride = (hallHalfWidth * 2) / columns
  for (let col = 0; col < columns; col++) {
    const x0 = -hallHalfWidth + stride * col
    const x1 = x0 + stride
    for (let row = 0; row < rows; row++) {
      const colours = ['#d9cdb6', '#e1d5bd', '#ded1b8', '#e8dcc4', '#d7cbb4', '#e1d8c4']
      const colour = colours[Math.floor(random() * colours.length)]
      const tile = panel((u, v) => {
        const x = x0 + .009 + (x1 - x0 - .018) * u
        const z = rear + (windowFront(x) - 0.09 - rear) * ((row + v) / rows)
        return [x, 0, z + (0.5 - v) * .016]
      }, 4, 3)
      k.stone.add(tile, origin, colour)
      const points = tile.getAttribute('position')
      const coloursAttribute = tile.getAttribute('color')
      const tint = new Color(colour)
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i)
        const z = points.getZ(i)
        const lightX = x + .34 * (z + 16)
        const pool = Math.exp(-((lightX - 3.2) ** 2 / 34 + (z + 10.4) ** 2 / 104))
        const bands = Math.exp(-((lightX + 2.1) ** 2) / .34)
          + Math.exp(-((lightX - 4.3) ** 2) / .53)
        const luminance = .87 + .28 * pool - .17 * bands * pool
        coloursAttribute.setXYZ(i, tint.r * luminance, tint.g * luminance, tint.b * luminance)
      }
    }
  }
  const thresholdLength = passageEnd - rear
  k.stone.box([entryX, -0.20, (rear + passageEnd) / 2], [entryWidth + .66, .4, thresholdLength], '#a9a08e')
  for (let i = 0; i < 5; i++) {
    const width = thresholdLength / 5
    k.stone.box([entryX, -0.04, rear + (i + .5) * width], [entryWidth, .08, width - .017], i % 2 ? '#c9bda4' : '#bdb19c')
  }
  for (const x of [-1.25, -1.12, 1.12, 1.25]) {
    k.trim.box([x, .006, -3.2], [.032, .009, 20.3], brass)
  }
  floorChart(k, 0, 2.1, detail)
  floorChart(k, 0, -7.75, detail)
  for (const edge of [-1, 1]) {
    k.trim.box([entryX + edge * (entryWidth / 2 - .16), .006, 19.08], [.05, .006, 9.3], brass)
    k.trim.box([entryX + edge * .53, .006, 13.4], [.035, .006, 2.35], brass)
  }
}

function vault(k: Kit, detail: number) {
  const segments = 12
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < 5; j++) {
      k.stone.add(panel((u, v) => {
        const a = (i + .007 + .986 * u) * Math.PI / segments
        const x = vaultRadius * Math.cos(a)
        const y = vaultSpring + vaultRadius * Math.sin(a)
        const z = rear + (windowFront(x) - rear) * ((j + .006 + .988 * v) / 5)
        return [x, y, z]
      }, 4 + detail, 2), origin, i % 3 === 0 ? '#cfc5b1' : '#e3dbcc')
    }
  }
  // A continuous tile backer closes the recessed hairlines in the ceiling.
  k.stone.add(panel((u, v) => {
    const a = u * Math.PI
    const x = vaultRadius * Math.cos(a)
    return [x, vaultSpring + (vaultRadius + .10) * Math.sin(a), rear + (windowFront(x) - rear) * v]
  }, 48 + 12 * detail, 3), origin, recess)

  k.stone.add(panel((u, v) => {
    const x = hallHalfWidth * (1 - 2 * u)
    return [x, passageHeight + (windowTop(x) - passageHeight) * v, rear + 0.02]
  }, 48, 3), origin, '#b9b0a1')

  const start = -Math.asin(ribSpring / ribRadius)
  const end = Math.PI - start
  for (const z of ribs) {
    annulus(k.stone, [0, ribSpring, z], ribRadius, .53, .63, start, end, 45 + detail * 10, ivory)
    annulus(k.trim, [0, ribSpring, z - .32], ribRadius + .06, .065, .042, start, end, 45 + detail * 10, brass)
    annulus(k.trim, [0, ribSpring, z + .32], ribRadius + .06, .065, .042, start, end, 45 + detail * 10, silver)
    annulus(k.glow, [0, ribSpring, z], ribRadius - .015, .021, .037,
      .28, Math.PI - .28, 28 + detail * 10, light)
    for (const side of [-1, 1]) {
      k.stone.chamferBox([side * ribBaseX, .12, z], [1.03, .24, .73], .028, ivory)
      k.trim.box([side * ribBaseX, .254, z], [.91, .028, .64], brass)
      k.stone.chamferBox([side * (ribBaseX + .12), .68, z], [.82, 1.09, .64], .068, ivory,
        [0, 0, side * .29])
    }
  }

  // A blind sequence of instrument bays returns the scale of the window to the south wall.
  k.stone.box([0, 4.67, rear - .12], [22.7, .46, .42], ivory)
  k.trim.box([0, 4.91, rear - .36], [22.5, .055, .054], brass)
  for (const x of southInstrumentBays) {
    const z = rear - .34
    k.stone.chamferBox([x, .48, z], [3.92, .94, .58], .043, ivory)
    annulus(k.panel, [x, 2.92, z + .14], 0, 1.91, .09, 0, full, 48, '#655f5a')
    annulus(k.stone, [x, 2.92, z], 1.88, .23, .32, 0, full, 56, ivory)
    annulus(k.trim, [x, 2.92, z - .179], 1.89, .045, .039, 0, full, 52, brass)
    annulus(k.trim, [x, 2.92, z - .146], 1.39, .031, .031, 0, full, 52, silver)
    annulus(k.trim, [x, 2.92, z - .136], .27, .033, .028, 0, full, 32, brass)
    for (let i = 0; i < 12; i++) {
      const a = i * full / 12
      const cx = Math.cos(a)
      const cy = Math.sin(a)
      connector(k.trim, [x + 1.57 * cx, 2.92 + 1.57 * cy, z - .129],
        [x + 1.71 * cx, 2.92 + 1.71 * cy, z - .13], .023, .022, brass)
    }
  }
  for (const x of [-7.4, -4.5, -.6, 4.0, 7.25]) {
    const top = windowTop(x) - .23
    connector(k.stone, [x, 5.0, rear - .14], [x, top, rear - .14], .125, .28, ivory)
  }
  for (const y of [6.32, 8.52, 10.64]) {
    const width = Math.sqrt(vaultRadius ** 2 - (y - vaultSpring) ** 2) * 2
    k.trim.box([0, y, rear - .06], [width, .028, .11], '#92846f')
  }

  // Crown-mounted astronomical ring, suspended from three structural ribs.
  annulus(k.stone, [0, 11.95, -.8], 3.55, .37, .34, 0, full, 64 + detail * 12, ivory)
  annulus(k.trim, [0, 11.95, -.98], 3.65, .08, .04, 0, full, 64 + detail * 12, brass)
  annulus(k.glow, [0, 11.95, -.62], 3.59, .05, .027, 0, full, 64 + detail * 12, light)
  connector(k.trim, [-3.2, 13.95, -.8], [-4.15, 13.72, 1.1], .085, .08, silver)
  connector(k.trim, [3.2, 13.95, -.8], [4.15, 13.72, 1.1], .085, .08, silver)
  connector(k.trim, [0, 15.73, -.8], [0, 14.58, -6.1], .11, .14, silver)
}

function panoramicWindow(k: Kit, detail: number) {
  const at = (x: number, y: number, offset = 0): Triplet => [x, y, windowFront(x) + offset]
  for (let i = 1; i < windowPosts.length; i++) {
    const start = windowPosts[i - 1]
    const end = windowPosts[i]
    const width = end - start
    k.glass.add(panel((u, v) => {
      const x = start + width * u
      return at(x, .64 + (windowTop(x) - .64) * v)
    }, 6, 4), origin, '#bdcdea')
  }
  windowPosts.forEach((x, i) => {
    const wide = i === 0 || i === 4 || i === 8 || i === windowPosts.length - 1
    const sections = wide ? [.31, .40] : [.055, .099]
    band(wide ? k.stone : k.metal, (t, u, v) => {
      const px = x + (u - .5) * sections[0]
      return at(px, .52 + (windowTop(px) - .52) * t, (v - .31) * sections[1])
    }, 9, wide ? ivory : silver)
    if (wide) connector(k.trim, at(x + .08, .64, .24), at(x + .08, windowTop(x + .08), .24), .025, .021, brass)
  })
  const profile = (y: (x: number) => number, height: number, depth: number, colour: string, batch: StaticGeometry) => {
    band(batch, (t, u, v) => {
      const x = (t * 2 - 1) * hallHalfWidth
      return at(x, y(x) + (1 - u) * height, .06 + depth * v)
    }, 54 + detail * 12, colour)
  }
  profile(() => -.03, .68, .38, ivory, k.stone)
  profile(() => .65, .047, .47, brass, k.trim)
  profile(x => windowTop(x) - .11, .145, .31, ivory, k.stone)
  for (const level of [.24, .47, .69, .85]) {
    profile(x => .70 + (windowTop(x) - .70) * level, .063, .105, silver, k.metal)
  }
}

function observationRail(k: Kit) {
  const point = (t: number, y: number, d = 0): Triplet => {
    const x = hallHalfWidth * (2 * t - 1)
    return [x, y, railFront(x) + d]
  }
  band(k.trim, (t, w, d) => point(t, railHeight - .045 * w, (d - .5) * .082), 44, brass)
  band(k.metal, (t, w, d) => point(t, .143 - .03 * w, (d - .5) * .039), 44, silver)
  for (let i = 0; i <= 18; i++) {
    const [x, , z] = point(i / 18, 0)
    k.trim.box([x, .52, z], [.031, 1.04, .055], brass)
    k.metal.box([x, .031, z], [.14, .061, .11], dark)
  }
  k.glass.add(panel((t, v) => point(t, .15 + v * .9), 44, 1), origin, '#9cb2c6')
}

function galleries(k: Kit, detail: number) {
  for (const side of [-1, 1]) {
    const g = (t: number, inset: number, y: number): Triplet => {
      const z = side === 1 ? -14.85 + 28.7 * t : 13.85 - 28.7 * t
      return [side * (galleryEdge(z) + inset * (hallHalfWidth - galleryEdge(z))), y, z]
    }
    band(k.stone, (t, w, d) => g(t, w, galleryElevation - .47 * d), 52 + detail * 4, ivory)
    band(k.trim, (t, w, d) => g(t, w * .034, galleryElevation - .1 - .065 * d), 52, brass)
    band(k.glow, (t, w, d) => g(t, .02 + w * .018, galleryElevation - .455 - .031 * d), 52, light)
    band(k.trim, (t, w, d) => g(t, w * .025, galleryElevation + .96 + .055 * d), 52, brass)
    band(k.metal, (t, w, d) => g(t, w * .017, galleryElevation + .18 + .026 * d), 52, silver)
    k.glass.add(panel((t, v) => g(t, .009, galleryElevation + .19 + .78 * v), 52, 1), origin, '#9cb2c6')
    for (let i = 0; i <= 26; i++) {
      const [x, , z] = g(i / 26, 0, 0)
      k.trim.box([x, galleryElevation + .50, z], [.037, 1.0, .048], brass)
    }
    for (let i = 0; i < 8; i++) {
      const [x, , z] = g((i + .42) / 8, 0, 0)
      // A tapered curved bracket grows from the load-bearing side wall into the balcony edge.
      band(k.stone, (t, u, v) => [
        side * (hallHalfWidth + (Math.abs(x) - hallHalfWidth) * t),
        galleryElevation - .36 - (1.53 * (1 - t) ** 2 + .09) * (1 - u),
        z + side * (v - .5) * (.59 - .29 * t),
      ], 11, ivory)
    }
    for (let i = 0; i < 8; i++) {
      const z = -13.35 + i * 3.73
      k.stone.box([side * 11.18, 3.62, z], [.43, .31, .47], ivory)
      k.glow.box([side * 10.948, 3.61, z], [.014, .035, .22], light)
    }
  }
}

function passage(k: Kit, detail: number) {
  wallBoxes.forEach(([p, size], i) => {
    k.stone.box(p, size, i < 2 ? '#ada697' : '#b7a794')
  })
  // Burial into the gallery-side structure keeps both vault and passage closed.
  k.stone.box([entryX, passageHeight + .19, (rear + passageEnd) / 2],
    [entryWidth + .7, .38, passageEnd - rear + .47], recess)
  k.stone.box([entryX, passageHeight + .23, rear], [entryWidth + .74, .46, .54], ivory)
  for (const z of [14.65, 16.78, 19, 21.35, 23.4]) {
    annulus(k.stone, [entryX, 1.49, z], 1.56, .17, .18, 0, Math.PI, 18 + detail * 5, ivory)
    annulus(k.glow, [entryX, 1.49, z - .099], 1.575, .019, .018, .18, Math.PI - .18, 18, light)
    for (const side of [-1, 1]) {
      k.stone.box([entryX + side * 1.64, .75, z], [.17, 1.5, .18], ivory)
    }
  }
  const dialZ = passageEnd - .28
  annulus(k.panel, [entryX, 1.53, dialZ], 0, 1.47, .09, full, 0, 36, dark)
  for (const [r, w] of [[1.20, .083], [1.32, .028], [1.40, .04]]) {
    annulus(k.trim, [entryX, 1.53, dialZ - .065], r, w, .04, 0, full, 44, brass)
  }
  k.stone.chamferBox([entryX + .42, 1.68, baffleZ - .3], [3.34, 3.37, .13], .049, '#dbccb1')
  annulus(k.trim, [entryX + .42, 1.62, baffleZ + .313], 1.02, .044, .06, 0, full, 42, brass)
  annulus(k.panel, [entryX + .42, 1.62, baffleZ + .27], 0, 1.02, .088, 0, full, 42, '#5b5149')
  annulus(k.trim, [entryX + .42, 1.62, baffleZ + .32], .66, .035, .025, 0, full, 36, silver)
  annulus(k.glow, [entryX + .42, 1.62, baffleZ + .34], .64, .019, .03, .25, 1.22, 18, light)
  for (const x of [entryX - .88, entryX + 1.72]) {
    k.trim.box([x, 1.69, baffleZ + .287], [.032, 2.74, .023], brass)
  }
  k.stone.chamferBox([entryX + .42, 3.33, baffleZ], [3.35, .13, .62], .05, ivory)
}

export function buildStructure(k: Kit, quality: Quality) {
  const detail = quality === 'low' ? 0 : quality === 'standard' ? 1 : 2
  floor(k, detail)
  vault(k, detail)
  panoramicWindow(k, detail)
  observationRail(k)
  galleries(k, detail)
  passage(k, detail)
}
