import { BoxGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'
import { courtyardProjection } from './memoryTideMaterials'

function stampPiece(
  parts: BufferGeometry[],
  geometry: BufferGeometry,
  y: number,
  tint: [number, number, number],
) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  geo.translate(0, y, 0)
  const pos = geo.getAttribute('position')
  const norm = geo.getAttribute('normal')
  const count = pos.count
  const uv = new Float32Array(count * 2)
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const px = pos.getX(i)
    const py = pos.getY(i)
    const pz = pos.getZ(i)
    const nx = Math.abs(norm.getX(i))
    const ny = Math.abs(norm.getY(i))
    const nz = Math.abs(norm.getZ(i))
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = px / 1.4
      uv[i * 2 + 1] = pz / 1.4
    } else if (nx >= nz) {
      uv[i * 2] = pz / 1.4
      uv[i * 2 + 1] = py / 1.4
    } else {
      uv[i * 2] = px / 1.4
      uv[i * 2 + 1] = py / 1.4
    }
    colors[i * 3] = tint[0]
    colors[i * 3 + 1] = tint[1]
    colors[i * 3 + 2] = tint[2]
  }
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.dispose()
  parts.push(geo)
}

/** Module 01: Carved sandstone pillar matching sheet asset 01 (layered base, shaft, ornamental band, bracketed capital). */
export function buildCarvedPillarGeometry(height = 3.4, detailed = true): BufferGeometry {
  const parts: BufferGeometry[] = []
  // Linear RGB matching Three.js sRGB->linear sandstone palette (#c8a172, #d6b180, #b58c5a)
  const warm: [number, number, number] = [0.58, 0.36, 0.16]
  const light: [number, number, number] = [0.66, 0.44, 0.21]
  const dark: [number, number, number] = [0.45, 0.27, 0.11]

  // Layered stepped base plinth
  stampPiece(parts, new BoxGeometry(0.56, 0.14, 0.56), 0.07, dark)
  stampPiece(parts, new BoxGeometry(0.46, 0.16, 0.46), 0.22, warm)
  stampPiece(parts, new BoxGeometry(0.38, 0.12, 0.38), 0.36, light)

  const capitalH = detailed ? 0.62 : 0.46
  const shaftH = Math.max(1.0, height - 0.42 - capitalH)
  const shaftMidY = 0.42 + shaftH / 2

  if (detailed) {
    // Lower square dado + fluted octagonal shaft + ornamental band + upper collar
    const lowerDado = shaftH * 0.26
    const upperShaft = shaftH * 0.58
    const collarH = shaftH * 0.16
    stampPiece(parts, new BoxGeometry(0.34, lowerDado, 0.34), 0.42 + lowerDado / 2, warm)
    stampPiece(parts, new CylinderGeometry(0.165, 0.175, upperShaft, 8), 0.42 + lowerDado + upperShaft / 2, light)
    // Carved ornamental horizontal rings & necking collar
    stampPiece(parts, new CylinderGeometry(0.20, 0.20, 0.12, 8), 0.42 + lowerDado + 0.06, dark)
    stampPiece(parts, new BoxGeometry(0.37, 0.11, 0.37), 0.42 + lowerDado + upperShaft - 0.05, dark)
    stampPiece(parts, new CylinderGeometry(0.18, 0.16, collarH, 8), 0.42 + lowerDado + upperShaft + collarH / 2, warm)

    // Bracketed capital (four projecting sandstone corbel brackets + abacus pad)
    const capY = 0.42 + shaftH
    stampPiece(parts, new CylinderGeometry(0.24, 0.17, 0.16, 8), capY + 0.08, light)
    stampPiece(parts, new BoxGeometry(0.78, 0.18, 0.26), capY + 0.26, warm)
    stampPiece(parts, new BoxGeometry(0.26, 0.18, 0.78), capY + 0.26, warm)
    stampPiece(parts, new BoxGeometry(0.56, 0.12, 0.56), capY + 0.41, dark)
    stampPiece(parts, new BoxGeometry(0.62, 0.14, 0.62), height - 0.07, light)
  } else {
    stampPiece(parts, new CylinderGeometry(0.17, 0.18, shaftH, 6), shaftMidY, warm)
    const capY = 0.42 + shaftH
    stampPiece(parts, new BoxGeometry(0.70, 0.18, 0.24), capY + 0.12, warm)
    stampPiece(parts, new BoxGeometry(0.24, 0.18, 0.70), capY + 0.12, warm)
    stampPiece(parts, new BoxGeometry(0.54, 0.16, 0.54), height - 0.08, light)
  }

  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  return merged
}

/** Module 02: Decorative horizontal stone frieze (paired molded bands + carved rosette relief). */
export function addHorizontalFrieze(
  sandstone: StaticGeometry,
  ornament: StaticGeometry,
  center: Triplet,
  size: Triplet,
  color = '#c7a070',
) {
  const [x, y, z] = center
  const [w, h, d] = size
  sandstone.chamferBox([x, y + h / 2 - 0.04, z], [w + 0.04, 0.08, d + 0.04], 0.014, '#b88f61')
  sandstone.chamferBox([x, y - h / 2 + 0.04, z], [w + 0.04, 0.08, d + 0.04], 0.014, '#b88f61')
  ornament.box([x, y, z], [w, Math.max(0.1, h - 0.12), d], color)
}

/** Module 03 (geometry helper): Sloped roof cornice + under-eave brackets + top frieze molding. */
export function addRoofCornice(
  sandstone: StaticGeometry,
  ornament: StaticGeometry,
  center: Triplet,
  spanX: number,
  spanZ: number,
  overhang = 0.58,
  tint = '#cfab7c',
) {
  const [x, y, z] = center
  addHorizontalFrieze(sandstone, ornament, [x, y + 0.2, z], [spanX, 0.34, spanZ], tint)
  // Upper sloped chhajja eaves projecting cleanly outward on all four faces
  const eaveW = spanX + overhang * 2
  const eaveD = spanZ + overhang * 2
  sandstone.chamferBox([x, y + 0.42, z], [eaveW, 0.11, eaveD], 0.025, '#d6b385')
  // Parapet coping beam above eaves
  sandstone.chamferBox([x, y + 0.56, z], [spanX + 0.14, 0.18, spanZ + 0.14], 0.02, '#c59d6d')
  // Corbel brackets under eave lip every ~1.6 m
  const countX = Math.max(2, Math.round(spanX / 1.6))
  for (let i = 0; i <= countX; i++) {
    const px = x - spanX / 2 + (spanX * i) / countX
    sandstone.box([px, y + 0.32, z - spanZ / 2 - overhang * 0.42], [0.12, 0.13, overhang * 0.72], '#ac8356')
    sandstone.box([px, y + 0.32, z + spanZ / 2 + overhang * 0.42], [0.12, 0.13, overhang * 0.72], '#ac8356')
  }
  const countZ = Math.max(2, Math.round(spanZ / 1.6))
  for (let i = 0; i <= countZ; i++) {
    const pz = z - spanZ / 2 + (spanZ * i) / countZ
    sandstone.box([x - spanX / 2 - overhang * 0.42, y + 0.32, pz], [overhang * 0.72, 0.13, 0.12], '#ac8356')
    sandstone.box([x + spanX / 2 + overhang * 0.42, y + 0.32, pz], [overhang * 0.72, 0.13, 0.12], '#ac8356')
  }
}

/** Instanced scalloped kangura merlon profile (sheet asset 03 crown parapet silhouette). */
export function buildKanguraGeometry(detailed = true): BufferGeometry {
  const parts: BufferGeometry[] = []
  stampPiece(parts, new BoxGeometry(0.32, detailed ? 0.22 : 0.30, 0.16), detailed ? 0.11 : 0.15, [0.57, 0.35, 0.15])
  if (detailed) {
    stampPiece(parts, new BoxGeometry(0.20, 0.14, 0.13), 0.28, [0.65, 0.42, 0.20])
  }
  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  return merged
}

/** Collect kangura transforms along rectangular roofline edges. */
export function collectKanguraTransforms(
  centerX: number,
  y: number,
  centerZ: number,
  spanX: number,
  spanZ: number,
  spacing = 0.42,
): Array<{ x: number; y: number; z: number; rotY: number }> {
  const out: Array<{ x: number; y: number; z: number; rotY: number }> = []
  const nx = Math.max(2, Math.floor(spanX / spacing))
  for (let i = 0; i <= nx; i++) {
    const px = centerX - spanX / 2 + (spanX * i) / nx
    out.push({ x: px, y, z: centerZ - spanZ / 2, rotY: 0 })
    out.push({ x: px, y, z: centerZ + spanZ / 2, rotY: 0 })
  }
  const nz = Math.max(2, Math.floor(spanZ / spacing))
  for (let i = 1; i < nz; i++) {
    const pz = centerZ - spanZ / 2 + (spanZ * i) / nz
    out.push({ x: centerX - spanX / 2, y, z: pz, rotY: Math.PI / 2 })
    out.push({ x: centerX + spanX / 2, y, z: pz, rotY: Math.PI / 2 })
  }
  return out
}

/** Module 04: Carved sandstone staircase flight with molded cheek-walls. */
export function addStaircaseModule(
  sandstone: StaticGeometry,
  axis: 'x' | 'z',
  startCoord: number,
  stepDelta: number,
  highY: number,
  lowY: number,
  perpMin: number,
  perpMax: number,
) {
  const risers = Math.round(Math.abs(highY - lowY) / 0.18)
  const dir = highY > lowY ? -1 : 1
  const spanPerp = perpMax - perpMin
  const midPerp = (perpMin + perpMax) / 2
  for (let s = 1; s < risers; s++) {
    const c0 = startCoord + (s - 1) * stepDelta
    const c1 = startCoord + s * stepDelta
    const midC = (c0 + c1) / 2
    const lenC = Math.abs(c1 - c0)
    const topY = highY + dir * s * 0.18
    const tone = s % 2 === 0 ? '#cea97b' : '#c39c6e'
    if (axis === 'z') {
      sandstone.chamferBox([midPerp, topY / 2, midC], [spanPerp, Math.max(0.08, topY), lenC + 0.02], 0.015, tone)
    } else {
      sandstone.chamferBox([midC, topY / 2, midPerp], [lenC + 0.02, Math.max(0.08, topY), spanPerp], 0.015, tone)
    }
  }
}

/** Module 05: Vase-turned stone baluster geometry matching sheet asset 05. */
export function buildBalusterGeometry(radialSegments = 8): BufferGeometry {
  const profile = [
    new Vector2(0.001, 0),
    new Vector2(0.085, 0),
    new Vector2(0.085, 0.06),
    new Vector2(0.052, 0.12),
    new Vector2(0.095, 0.25),
    new Vector2(0.048, 0.42),
    new Vector2(0.072, 0.50),
    new Vector2(0.082, 0.56),
    new Vector2(0.001, 0.56),
  ]
  const raw = new LatheGeometry(profile, radialSegments)
  const geo = raw.index ? raw.toNonIndexed() : raw
  const pos = geo.getAttribute('position')
  const count = pos.count
  const uv = new Float32Array(count * 2)
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    uv[i * 2] = pos.getX(i) * 2.2
    uv[i * 2 + 1] = pos.getY(i) * 1.8
    colors[i * 3] = 0.60
    colors[i * 3 + 1] = 0.38
    colors[i * 3 + 2] = 0.18
  }
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  if (geo !== raw) raw.dispose()
  return geo
}

/** Append rails and end posts for balustrade module 05, returning baluster coordinates for instancing. */
export function addBalustradeModule(
  sandstone: StaticGeometry,
  x: number,
  y: number,
  z: number,
  length: number,
  axis: 'x' | 'z',
): Array<{ x: number; y: number; z: number }> {
  const railW = axis === 'x' ? length : 0.26
  const railD = axis === 'z' ? length : 0.26
  // Lower curb rail & molded handrail
  sandstone.chamferBox([x, y + 0.09, z], [railW, 0.18, railD], 0.018, '#bc9566')
  sandstone.chamferBox([x, y + 0.80, z], [railW + 0.04, 0.14, railD + 0.04], 0.018, '#d4af80')
  // End newel piers
  for (const dir of [-1, 1]) {
    const px = axis === 'x' ? x + dir * (length / 2 - 0.16) : x
    const pz = axis === 'z' ? z + dir * (length / 2 - 0.16) : z
    sandstone.chamferBox([px, y + 0.45, pz], [0.34, 0.9, 0.34], 0.022, '#c8a070')
  }
  const inner = Math.max(0.4, length - 0.56)
  const count = Math.max(2, Math.floor(inner / 0.36))
  const balusters: Array<{ x: number; y: number; z: number }> = []
  for (let i = 0; i < count; i++) {
    const offset = -inner / 2 + (inner * (i + 0.5)) / count
    balusters.push({
      x: axis === 'x' ? x + offset : x,
      y: y + 0.18,
      z: axis === 'z' ? z + offset : z,
    })
  }
  return balusters
}

/** Module 08: Rooftop chhatri / background sanctuary dome pavilion silhouette. */
export function addChhatriSilhouette(
  distantGeo: StaticGeometry,
  kanguraTargets: Array<{ x: number; y: number; z: number; rotY: number }>,
  x: number,
  y: number,
  z: number,
  width = 3.2,
  pillarHeight = 2.6,
) {
  const half = width * 0.4
  distantGeo.chamferBox([x, y + 0.18, z], [width + 0.2, 0.36, width + 0.2], 0.03, '#c7a274')
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      distantGeo.box([x + sx * half, y + 0.36 + pillarHeight / 2, z + sz * half], [0.32, pillarHeight, 0.32], '#cfab7c')
    }
  }
  const topY = y + 0.36 + pillarHeight
  distantGeo.chamferBox([x, topY + 0.16, z], [width + 0.9, 0.16, width + 0.9], 0.03, '#d7b689')
  distantGeo.chamferBox([x, topY + 0.34, z], [width + 0.1, 0.26, width + 0.1], 0.02, '#c39c6d')
  kanguraTargets.push(...collectKanguraTransforms(x, topY + 0.47, z, width, width, 0.44))
}

export { courtyardProjection }
