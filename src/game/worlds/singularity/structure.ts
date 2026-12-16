import { StaticGeometry, randomGenerator } from '../../rendering/staticGeometry'
import type { Quality } from '../../state/settings'
import type { Triplet } from '../receiver/layout'
import {
  openDoor, entrances, baffleZ, entryWidth, entryX, galleryEdge, galleryElevation, hallHalfWidth, passageEnd, passageHeight,
  railFront, railHeight, rear, ribs, ribBaseX, ribRadius, ribSpring, southInstrumentBays, structuralWindowPosts, vaultRadius, vaultSpring, wallBoxes,
  windowFront, windowPosts, windowTop,
} from './layout'
import { annulus, band, connector, panel } from './kit'
import { floorUV } from './floorFinish'

export const ivory = '#e2e0d8'
export const limestone = '#bdbcb4'
export const recess = '#91938f'
export const brass = '#b19a69'
export const bronze = '#62513a'
export const silver = '#a0a8a7'
export const dark = '#20272b'
export const light = '#ffe6c2'
const origin: Triplet = [0, 0, 0]
const full = Math.PI * 2
const panelProjection = { metres: [2.4, 2.4] as const }

export function createKit() {
  return {
    stone: new StaticGeometry(panelProjection),
    floor: new StaticGeometry(),
    trim: new StaticGeometry(),
    metal: new StaticGeometry(),
    glow: new StaticGeometry(),
    glass: new StaticGeometry(),
    panel: new StaticGeometry(),
  }
}

export type Kit = ReturnType<typeof createKit>

function floor(k: Kit) {
  const random = randomGenerator(6091)
  const addTile = (point: (u: number, v: number) => Triplet, profile: number, tint: string) => {
    const tile = panel(point, profile, 1)
    const positions = tile.getAttribute('position')
    const uv = tile.getAttribute('uv')
    for (let i = 0; i < positions.count; i++) uv.setXY(i, ...floorUV(positions.getX(i), positions.getZ(i)))
    k.floor.add(tile, origin, tint)
  }
  k.stone.box([0, -.25, -1.98], [hallHalfWidth * 2, .46, rear + 18.36], '#676967')
  const columns = 10
  const rows = 14
  const stride = hallHalfWidth * 2 / columns
  const colours = ['#f1f1ed', '#fcfbf5', '#f8f7f2', '#eeefec', '#f6f5ef']
  for (let col = 0; col < columns; col++) {
    const x0 = -hallHalfWidth + stride * col
    for (let row = 0; row < rows; row++) {
      addTile((u, v) => {
        const x = x0 + .008 + (stride - .016) * u
        const z = rear + (windowFront(x) - .09 - rear) * ((row + v) / rows)
        return [x, 0, z + (.5 - v) * .014]
      }, 4, colours[Math.floor(random() * colours.length)])
    }
  }
  const length = passageEnd - rear
  k.stone.box([entryX, -.202, (rear + passageEnd) / 2], [entryWidth + .66, .40, length], '#73756e')
  for (let i = 0; i < 5; i++) {
    addTile((u, v) => [entryX + (u - .5) * entryWidth, 0, rear + (i + 1 - v) * length / 5 + (v - .5) * .017],
      1, colours[i])
  }
}

function profiledRib(k: Kit, z: number, start: number, end: number, segments: number) {
  // Radial cross section from the inner cove to the outer shoulder. The face is cut into successive depths.
  const section = [
    [0, -.23], [.07, -.32], [.16, -.32], [.20, -.25], [.29, -.25], [.35, -.39],
    [.60, -.39], [.74, -.28], [.74, .28], [.60, .39], [.35, .39], [.29, .25],
    [.20, .25], [.16, .32], [.07, .32], [0, .23],
  ] as const
  section.forEach(([radius, depth], i) => {
    const [nextRadius, nextDepth] = section[(i + 1) % section.length]
    const inner = i === 3 || i === 11
    const shoulder = i >= 6 && i <= 8
    k.stone.add(panel((u, v) => {
      const angle = start + u * (end - start)
      const r = ribRadius + radius + (nextRadius - radius) * v
      return [r * Math.cos(angle), ribSpring + r * Math.sin(angle), z + depth + (nextDepth - depth) * v]
    }, segments, 1), origin, inner ? '#6b6f6c' : shoulder ? limestone : ivory)
  })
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
      }, 4 + detail, 2), origin, i % 3 === 0 ? '#c5c6bf' : '#d8d9d2')
    }
  }
  // A continuous tile backer closes the recessed hairlines in the ceiling.
  k.stone.add(panel((u, v) => {
    const a = u * Math.PI
    const x = (vaultRadius + .17) * Math.cos(a)
    return [x, vaultSpring + (vaultRadius + .17) * Math.sin(a), rear + (windowFront(x) - rear) * v]
  }, 48 + 12 * detail, 3), origin, recess)

  k.stone.add(panel((u, v) => {
    const x = hallHalfWidth * (1 - 2 * u)
    return [x, passageHeight + (windowTop(x) - passageHeight) * v, rear + 0.02]
  }, 48, 3), origin, '#b9bdb7')

  const start = -Math.asin(ribSpring / ribRadius)
  const end = Math.PI - start
  for (const z of ribs) {
    profiledRib(k, z, start, end, 36 + detail * 10)
    for (const direction of [-1, 1]) {
      annulus(k.metal, [0, ribSpring, z + .282 * direction], ribRadius + .231, .026, .026,
        start, end, 34 + detail * 8, silver)
    }
    annulus(k.glow, [0, ribSpring, z], ribRadius - .012, .013, .024,
      .41, Math.PI - .41, 28 + detail * 5, '#f3dec0')
    for (const side of [-1, 1]) {
      k.stone.chamferBox([side * ribBaseX, .12, z], [1.03, .24, .73], .028, ivory)
      k.stone.chamferBox([side * ribBaseX, .275, z], [.98, .105, .67], .028, limestone)
      k.metal.box([side * ribBaseX, .206, z], [.95, .037, .655], '#515958')
      k.stone.chamferBox([side * (ribBaseX + .12), .68, z], [.82, 1.09, .66], .084, ivory,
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
  windowPosts.forEach(x => {
    const wide = structuralWindowPosts.includes(x)
    const sections = wide ? [.33, .47] : [.050, .15]
    band(wide ? k.stone : k.metal, (t, u, v) => {
      const px = x + (u - .5) * sections[0]
      return at(px, .52 + (windowTop(px) - .52) * t, (v - .31) * sections[1])
    }, 9, wide ? ivory : silver)
    if (wide) {
      for (const side of [-1, 1]) {
        const stem = x + side * .097
        connector(k.metal, at(stem, .64, .326), at(stem, windowTop(stem), .326), .027, .024, '#858c89')
      }
      k.stone.chamferBox(at(x, .83, .17), [.49, .38, .53], .045, limestone)
    }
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
  for (const level of [.065, .53, .71, .86]) {
    const rail = (x: number) => .70 + (windowTop(x) - .70) * level
    profile(rail, .055, .105, '#707b7d', k.metal)
    profile(x => rail(x) + .034, .012, .119, silver, k.metal)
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
    band(k.stone, (t, w, d) => g(t, -.018 + w * .047, galleryElevation - .075 - .16 * d), 48, '#efeee6')
    band(k.stone, (t, w, d) => g(t, -.010 + w * .026, galleryElevation - .270 - .14 * d), 48, '#75807e')
    band(k.metal, (t, w, d) => g(t, -.013 + w * .023, galleryElevation - .334 - .030 * d), 48, silver)
    band(k.glow, (t, w, d) => g(t, .051 + w * .018, galleryElevation - .472 - .016 * d), 48, '#ead8b8')
    band(k.trim, (t, w, d) => g(t, w * .025, galleryElevation + .96 + .055 * d), 52, brass)
    band(k.metal, (t, w, d) => g(t, w * .017, galleryElevation + .18 + .026 * d), 52, silver)
    k.glass.add(panel((t, v) => g(t, .009, galleryElevation + .19 + .78 * v), 52, 1), origin, '#9cb2c6')
    for (let i = 0; i <= 26; i++) {
      const [x, , z] = g(i / 26, 0, 0)
      k.trim.box([x, galleryElevation + .50, z], [.037, 1.0, .048], brass)
    }
    for (let i = 0; i < 8; i++) {
      const [x, , z] = g((i + .42) / 8, 0, 0)
      if (entrances.some(e => e.side === side && openDoor(e.z) && Math.abs(z - e.z) < 1.85)) continue
      // A tapered curved bracket grows from the load-bearing side wall into the balcony edge.
      band(k.stone, (t, u, v) => [
        side * (hallHalfWidth + (Math.abs(x) - hallHalfWidth) * t),
        galleryElevation - .36 - (1.53 * (1 - t) ** 2 + .09) * (1 - u),
        z + side * (v - .5) * (.59 - .29 * t),
      ], 10, limestone)
      band(k.stone, (t, u, v) => [
        side * (hallHalfWidth + (Math.abs(x) - hallHalfWidth) * t),
        galleryElevation - .365 - (1.52 * (1 - t) ** 2 + .08) * (1 - u),
        z + side * (.29 + v * .05) * (1 - t * .48),
      ], 9, ivory)
      k.stone.chamferBox([side * 11.06, 3.33, z], [.24, .65, .61], .045, '#a4a9a2')
    }
    for (let i = 0; i < 8; i++) {
      const z = -13.35 + i * 3.73
      k.stone.chamferBox([side * 11.16, 3.78, z], [.34, .24, .56], .047, limestone)
      k.panel.box([side * 10.979, 3.78, z], [.024, .093, .32], dark)
      k.glow.box([side * 10.963, 3.79, z], [.012, .025, .20], light)
      if (i < 7) {
        const lip = side * 11.09
        if (!entrances.some(e => e.side === side && openDoor(e.z) && Math.abs(z + 1.79 - e.z) < 3)) {
          k.stone.box([lip, 1.48, z + 1.79], [.108, 2.90, 2.71], '#b4b7b0')
          k.stone.box([lip - side * .059, .14, z + 1.79], [.043, .22, 2.68], '#858d88')
        }
        k.stone.box([lip - side * .053, 5.88, z + 1.79], [.08, 2.11, 2.13], '#858b85')
        k.stone.box([lip - side * .102, 5.88, z + 1.79], [.039, 1.88, 1.88], '#b6b9af')
      }
    }
  }
}

function passage(k: Kit, detail: number) {
  wallBoxes.slice(0, -1).forEach(([p, size], i) => {
    k.stone.box(p, size, i < 2 ? '#666e6d' : '#a8ada5')
  })
  // Burial into the gallery-side structure keeps both vault and passage closed.
  k.stone.box([entryX, passageHeight + .19, (rear + passageEnd) / 2],
    [entryWidth + .7, .38, passageEnd - rear + .47], recess)
  k.stone.box([entryX, passageHeight + .23, rear], [entryWidth + .74, .46, .54], ivory)
  for (const z of [14.65, 16.78, 19, 21.35, 23.4]) {
    annulus(k.stone, [entryX, 1.49, z], 1.56, .17, .28, 0, Math.PI, 20 + detail * 4, ivory)
    annulus(k.stone, [entryX, 1.49, z + .148], 1.595, .047, .029, 0, Math.PI, 20 + detail * 4, '#7d8580')
    annulus(k.glow, [entryX, 1.49, z], 1.553, .012, .052, .35, Math.PI - .35, 18, light)
    for (const side of [-1, 1]) {
      k.stone.box([entryX + side * 1.64, .75, z], [.17, 1.5, .27], ivory)
      k.stone.box([entryX + side * 1.639, .20, z], [.20, .40, .34], limestone)
      if (z < 23.2) {
        k.stone.box([entryX + side * 1.65, .87, z + .85], [.073, 1.61, 1.34], '#939b94')
        k.stone.box([entryX + side * 1.606, .86, z + .85], [.037, 1.45, 1.12], '#bbc0b7')
      }
    }
  }
  const dialZ = passageEnd - .28
  annulus(k.panel, [entryX, 1.53, dialZ], 0, 1.47, .09, full, 0, 36, dark)
  for (const [r, w] of [[1.20, .083], [1.32, .028], [1.40, .04]]) {
    annulus(k.trim, [entryX, 1.53, dialZ - .065], r, w, .04, 0, full, 44, brass)
  }
  const x = entryX + .42
  k.stone.chamferBox([x, .115, baffleZ], [3.35, .23, .55], .048, limestone)
  k.stone.chamferBox([x, 1.74, baffleZ], [3.32, 3.16, .48], .102, ivory)
  k.stone.chamferBox([x, 3.33, baffleZ], [3.32, .13, .55], .048, '#c4c8bd')
  for (const side of [-1, 1]) {
    const z = baffleZ + side * .24
    k.panel.chamferBox([x, 1.64, z], [2.67, 2.70, .069], .031, '#384346')
    annulus(k.stone, [x, 1.67, z + side * .04], 1.08, .115, .076, 0, full, 48, limestone)
    annulus(k.trim, [x, 1.67, z + side * .074], 1.02, .048, .026, 0, full, 48, brass)
    annulus(k.metal, [x, 1.67, z + side * .076], .63, .027, .023, 0, full, 48, silver)
    annulus(k.glow, [x, 1.67, z + side * .081], .642, .014, .019, .22, 1.16, 18, light)
    for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      const dx = Math.cos(angle)
      const dy = Math.sin(angle)
      connector(k.metal, [x + dx * .69, 1.67 + dy * .69, z + side * .058],
        [x + dx * .93, 1.67 + dy * .93, z + side * .058], .025, .027, brass)
    }
  }
}

export function buildStructure(k: Kit, quality: Quality) {
  const detail = quality === 'low' ? 0 : quality === 'standard' ? 1 : 2
  floor(k)
  vault(k, detail)
  panoramicWindow(k, detail)
  observationRail(k)
  galleries(k, detail)
  passage(k, detail)
}
