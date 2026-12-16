import {
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  Vector2,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three'
import type { Quality } from '../../state/settings'
import type { Triplet } from '../receiver/layout'
import { stoneMaps } from './Observatory'
import { annulus } from './kit'
import { createKit, type Kit } from './structure'

export const tau = 2 * Math.PI
export const zero: Triplet = [0, 0, 0]

export function masonry(quality: Quality) {
  const low = quality === 'low'
  const n = low ? 52 : quality === 'standard' ? 76 : 104
  const maps = stoneMaps(!low)
  const lit = { vertexColors: true, side: DoubleSide }
  const materials = {
    stone: low
      ? new MeshLambertMaterial({ ...lit, map: maps.map })
      : new MeshStandardMaterial({ ...lit, ...maps, roughness: 0.71, normalScale: new Vector2(0.17, 0.17) }),
    trim: new MeshStandardMaterial({ ...lit, roughness: 0.31, metalness: 0.39 }),
    panel: new MeshLambertMaterial(lit),
    glow: new MeshBasicMaterial(lit),
  }
  const textures: Texture[] = maps.normalMap ? [maps.normalMap, maps.map] : [maps.map]
  const owned = new Set<Material>(Object.values(materials))
  const meshes: Mesh[] = []
  function add(root: Group, geometry: BufferGeometry, material: Material, placements?: Matrix4[]) {
    const mesh = placements
      ? new InstancedMesh(geometry, material, placements.length)
      : new Mesh(geometry, material)
    if (mesh instanceof InstancedMesh) placements!.forEach((m, i) => mesh.setMatrixAt(i, m))
    owned.add(material)
    meshes.push(mesh)
    root.add(mesh)
    return mesh
  }
  function finish(root: Group, k: Kit, placements?: Matrix4[]) {
    for (const key of Object.keys(materials) as (keyof typeof materials)[]) {
      if (!k[key].triangleCount) continue
      const geo = k[key].finish()
      if (key === 'stone') {
        const p = geo.getAttribute('position'),
          c = geo.getAttribute('color')
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i)
          const shade = 0.66 + 0.4 * Math.min(1, Math.max(0, y / 3)) - 0.19 * Math.exp(-Math.abs(y) * 4)
          c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * (shade + 0.035))
        }
      }
      add(root, geo, materials[key], placements)
    }
  }
  function floor(root: Group, geo: BufferGeometry, map: Texture) {
    textures.push(map)
    map.anisotropy = low ? 4 : 8
    add(root, geo, new MeshLambertMaterial({ map, side: DoubleSide }))
  }
  function dispose() {
    meshes.forEach((m) => {
      if (m instanceof InstancedMesh) m.dispose()
      m.geometry.dispose()
    })
    owned.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }
  return { low, n, finish, floor, dispose, add }
}
export type Workshop = ReturnType<typeof masonry>

// Full-depth Gothic cutouts in the two rising webs. The circular web continues below the deck.
export function ribs(shop: Workshop, root: Group, placements: Matrix4[], interior = false) {
  const k = createKit()
  const origin: Triplet = [0, 4.6, 0]
  const n = shop.n
  const start = interior ? -0.869 : 0
  const end = interior ? Math.PI + 0.869 : tau
  for (const [r, w, d, color, batch] of [
    [6.2, 0.65, 0.72, '#dedbd0', k.stone],
    [6.12, 0.09, 0.62, '#817970', k.stone],
    [6.045, 0.077, 0.72, '#faf4e8', k.stone],
    [6.28, 0.042, 0.736, '#947953', k.trim],
    [6.36, 0.393, 0.772, '#fffdf6', k.stone],
    [6.76, 0.034, 0.743, '#68635b', k.stone],
  ] as const)
    annulus(batch, origin, r, w, d, start, end, n, color)
  for (const side of [-1, 1]) {
    const profile = new Shape()
    profile.moveTo(4.38, 0)
    profile.quadraticCurveTo(6.36, 1.8, 6.5, 5.8)
    profile.lineTo(6.73, 5.8)
    profile.bezierCurveTo(6.95, 2.3, 7.46, 0.68, 8.21, 0)
    profile.closePath()
    const slit = new Path()
    slit.moveTo(5.78, 0.39)
    slit.quadraticCurveTo(6.36, 1.33, 6.52, 2.95)
    slit.quadraticCurveTo(6.61, 3.34, 6.69, 2.95)
    slit.quadraticCurveTo(6.83, 1.34, 7.36, 0.39)
    slit.closePath()
    profile.holes.push(slit)
    const web = new ExtrudeGeometry(profile, {
      depth: 0.61,
      bevelThickness: 0.055,
      bevelSize: 0.044,
      bevelSegments: shop.low ? 1 : 3,
      curveSegments: shop.low ? 9 : 17,
    })
    web.translate(0, 0, -0.305)
    web.setIndex(Array.from({ length: web.attributes.position.count }, (_, i) => i))
    k.stone.add(web, zero, '#ebe6d9', [0, side < 0 ? Math.PI : 0, 0])
    k.stone.chamferBox([side * 6.4, 0.044, 0], [3.82, 0.116, 0.83], 0.031, '#aaa498')
    k.glow.box([side * 6.57, 0.11, 0], [0.54, 0.014, 0.25], '#ffdea5')
  }
  shop.finish(root, k, placements)
}
