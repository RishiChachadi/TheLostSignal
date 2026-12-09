import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, Vector2,
  type BufferGeometry,
} from 'three'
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

/** Module 01: Sculpted Rajasthani sandstone pillar matching 03-architectural-assets.png (kumbha base, dado ribs, carved necking, 2-tier bracketed madal capital). */
export function buildCarvedPillarGeometry(height = 3.4, detailed = true): BufferGeometry {
  const parts: BufferGeometry[] = []
  // Linear RGB matching Three.js sRGB->linear weathered sandstone palette
  const warm: [number, number, number] = [0.56, 0.35, 0.16]
  const light: [number, number, number] = [0.65, 0.43, 0.21]
  const dark: [number, number, number] = [0.43, 0.26, 0.11]
  const weathered: [number, number, number] = [0.51, 0.34, 0.18]

  const latheSegs = detailed ? 6 : 5
  const baseProfile = [
    new Vector2(0.001, 0),
    new Vector2(0.28, 0),
    new Vector2(0.27, 0.08),
    new Vector2(0.23, 0.16),
    new Vector2(0.25, 0.24),
    new Vector2(0.19, 0.33),
    new Vector2(0.19, 0.40),
    new Vector2(0.001, 0.40),
  ]
  stampPiece(parts, new BoxGeometry(0.58, 0.12, 0.58), 0.06, dark)
  stampPiece(parts, new LatheGeometry(baseProfile, latheSegs), 0.10, warm)

  const capitalH = detailed ? 0.68 : 0.48
  const baseTop = 0.50
  const shaftH = Math.max(0.95, height - baseTop - capitalH)

  if (detailed) {
    const lowerDado = shaftH * 0.27
    const upperShaft = shaftH * 0.57
    const neckH = shaftH * 0.16
    stampPiece(parts, new BoxGeometry(0.35, lowerDado, 0.35), baseTop + lowerDado / 2, weathered)
    // Vertical carved pilaster corner ribs on square dado
    stampPiece(parts, new BoxGeometry(0.39, lowerDado * 0.68, 0.14), baseTop + lowerDado / 2, light)
    stampPiece(parts, new BoxGeometry(0.14, lowerDado * 0.68, 0.39), baseTop + lowerDado / 2, light)

    stampPiece(parts, new CylinderGeometry(0.162, 0.175, upperShaft, 6), baseTop + lowerDado + upperShaft / 2, light)
    // Carved ornamental double collars & lotus band
    stampPiece(parts, new CylinderGeometry(0.205, 0.195, 0.11, 6), baseTop + lowerDado + 0.04, dark)
    stampPiece(parts, new BoxGeometry(0.38, 0.10, 0.38), baseTop + lowerDado + upperShaft - 0.05, dark)
    stampPiece(parts, new CylinderGeometry(0.185, 0.162, neckH, 6), baseTop + lowerDado + upperShaft + neckH / 2, warm)

    // Bell echinus & two-tier stepped sandstone madal bracket capital
    const capY = baseTop + shaftH
    const bellProfile = [
      new Vector2(0.001, 0),
      new Vector2(0.175, 0),
      new Vector2(0.22, 0.08),
      new Vector2(0.26, 0.17),
      new Vector2(0.21, 0.22),
      new Vector2(0.001, 0.22),
    ]
    stampPiece(parts, new LatheGeometry(bellProfile, 6), capY, light)
    stampPiece(parts, new BoxGeometry(0.60, 0.14, 0.28), capY + 0.26, dark)
    stampPiece(parts, new BoxGeometry(0.28, 0.14, 0.60), capY + 0.26, dark)
    stampPiece(parts, new BoxGeometry(0.84, 0.17, 0.25), capY + 0.41, warm)
    stampPiece(parts, new BoxGeometry(0.25, 0.17, 0.84), capY + 0.41, warm)
    stampPiece(parts, new BoxGeometry(0.60, 0.11, 0.60), capY + 0.54, weathered)
    stampPiece(parts, new BoxGeometry(0.66, 0.13, 0.66), height - 0.065, light)
  } else {
    stampPiece(parts, new CylinderGeometry(0.165, 0.178, shaftH, 6), baseTop + shaftH / 2, warm)
    const capY = baseTop + shaftH
    stampPiece(parts, new CylinderGeometry(0.23, 0.17, 0.14, 6), capY + 0.07, light)
    stampPiece(parts, new BoxGeometry(0.76, 0.18, 0.24), capY + 0.23, warm)
    stampPiece(parts, new BoxGeometry(0.24, 0.18, 0.76), capY + 0.23, warm)
    stampPiece(parts, new BoxGeometry(0.58, 0.15, 0.58), height - 0.075, light)
  }

  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  return merged
}

/** Module 02: Decorative horizontal stone frieze (chamfered stringcourses + high-relief carved panel). */
export function addHorizontalFrieze(
  sandstone: StaticGeometry,
  ornament: StaticGeometry,
  center: Triplet,
  size: Triplet,
  color = '#cca576',
) {
  const [x, y, z] = center
  const [w, h, d] = size
  sandstone.chamferBox([x, y + h / 2 - 0.035, z], [w + 0.05, 0.075, d + 0.05], 0.014, '#b68c5c')
  sandstone.chamferBox([x, y - h / 2 + 0.035, z], [w + 0.05, 0.075, d + 0.05], 0.014, '#ad8456')
  ornament.box([x, y, z], [w, Math.max(0.1, h - 0.11), d], color)
}

/** Module 03: Sloped sandstone chhajja roof cornice + paired corbels + ornamental frieze. */
export function addRoofCornice(
  sandstone: StaticGeometry,
  ornament: StaticGeometry,
  center: Triplet,
  spanX: number,
  spanZ: number,
  overhang = 0.62,
  tint = '#cfab7c',
) {
  const [x, y, z] = center
  const eaveW = spanX + overhang * 2
  const eaveD = spanZ + overhang * 2

  if (spanX > 2 && spanZ > 2) {
    // Hollow perimeter cornice ring so upper-storey decks & interior stairwells remain open above.
    const rim = 0.28
    const rimHalfX = spanX / 2 - rim / 2
    const rimHalfZ = spanZ / 2 - rim / 2
    const sideLenZ = Math.max(0.2, spanZ - rim * 2)
    for (const sx of [-1, 1]) {
      addHorizontalFrieze(sandstone, ornament, [x + sx * rimHalfX, y + 0.19, z], [rim, 0.34, sideLenZ], tint)
      sandstone.chamferBox([x + sx * (spanX / 2 + overhang / 2), y + 0.43, z], [overhang + 0.08, 0.09, sideLenZ], 0.018, '#cfa776')
      sandstone.chamferBox([x + sx * (spanX / 2 + overhang / 2), y + 0.375, z], [overhang + 0.14, 0.075, sideLenZ], 0.016, '#d9b586')
      sandstone.chamferBox([x + sx * (spanX / 2 - rim / 2 + 0.06), y + 0.54, z], [rim + 0.08, 0.16, sideLenZ], 0.02, '#c39b6b')
    }
    for (const sz of [-1, 1]) {
      addHorizontalFrieze(sandstone, ornament, [x, y + 0.19, z + sz * rimHalfZ], [spanX, 0.34, rim], tint)
      sandstone.chamferBox([x, y + 0.43, z + sz * (spanZ / 2 + overhang / 2)], [eaveW - 0.08, 0.09, overhang + 0.08], 0.02, '#cfa776')
      sandstone.chamferBox([x, y + 0.375, z + sz * (spanZ / 2 + overhang / 2)], [eaveW, 0.075, overhang + 0.14], 0.018, '#d9b586')
      sandstone.chamferBox([x, y + 0.54, z + sz * (spanZ / 2 - rim / 2 + 0.06)], [spanX + 0.14, 0.16, rim + 0.08], 0.02, '#c39b6b')
    }
  } else {
    addHorizontalFrieze(sandstone, ornament, [x, y + 0.19, z], [spanX, 0.34, spanZ], tint)
    sandstone.chamferBox([x, y + 0.43, z], [eaveW - 0.08, 0.09, eaveD - 0.08], 0.022, '#cfa776')
    sandstone.chamferBox([x, y + 0.375, z], [eaveW, 0.075, eaveD], 0.018, '#d9b586')
    sandstone.chamferBox([x, y + 0.55, z], [spanX + 0.16, 0.18, spanZ + 0.16], 0.022, '#c39b6b')
  }

  const countX = Math.max(2, Math.round(spanX / 1.4))
  for (let i = 0; i <= countX; i++) {
    const px = x - spanX / 2 + (spanX * i) / countX
    sandstone.box([px, y + 0.295, z - spanZ / 2 - overhang * 0.42], [0.11, 0.14, overhang * 0.72], '#a67d50')
    sandstone.box([px, y + 0.295, z + spanZ / 2 + overhang * 0.42], [0.11, 0.14, overhang * 0.72], '#a67d50')
  }
  const countZ = Math.max(2, Math.round(spanZ / 1.4))
  for (let i = 0; i <= countZ; i++) {
    const pz = z - spanZ / 2 + (spanZ * i) / countZ
    sandstone.box([x - spanX / 2 - overhang * 0.42, y + 0.295, pz], [overhang * 0.72, 0.14, 0.11], '#a67d50')
    sandstone.box([x + spanX / 2 + overhang * 0.42, y + 0.295, pz], [overhang * 0.72, 0.14, 0.11], '#a67d50')
  }
}

/** Instanced scalloped ogee lotus-arch kangura merlon profile matching 03-architectural-assets.png. */
export function buildKanguraGeometry(detailed = true): BufferGeometry {
  const merlon = new Shape()
  merlon.moveTo(-0.165, 0)
  merlon.lineTo(0.165, 0)
  merlon.lineTo(0.165, 0.19)
  merlon.quadraticCurveTo(0.15, 0.29, 0.0, 0.38)
  merlon.quadraticCurveTo(-0.15, 0.29, -0.165, 0.19)
  merlon.closePath()

  const ext = new ExtrudeGeometry(merlon, {
    depth: 0.13,
    bevelEnabled: detailed,
    bevelThickness: detailed ? 0.015 : 0,
    bevelSize: detailed ? 0.012 : 0,
    bevelSegments: 1,
    curveSegments: detailed ? 2 : 1,
  })
  ext.translate(0, 0, -0.065)

  const parts: BufferGeometry[] = []
  stampPiece(parts, ext, 0, [0.58, 0.36, 0.16])
  if (detailed) {
    stampPiece(parts, new BoxGeometry(0.18, 0.16, 0.16), 0.11, [0.47, 0.29, 0.12])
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

export const riserTones = ['#cfa97a', '#c39b6c', '#d5b284', '#bd9667', '#cbb082'] as const

/** Module 04: Carved weathered sandstone staircase flight with heterogeneous masonry risers. */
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
    const tone = riserTones[(s + Math.abs(Math.round(startCoord))) % riserTones.length]
    if (axis === 'z') {
      sandstone.chamferBox([midPerp, topY / 2, midC], [spanPerp, Math.max(0.08, topY), lenC + 0.02], 0.018, tone)
    } else {
      sandstone.chamferBox([midC, topY / 2, midPerp], [lenC + 0.02, Math.max(0.08, topY), spanPerp], 0.018, tone)
    }
  }
}

/** Module 05: Vase-turned stone baluster geometry matching sheet asset 05. */
export function buildBalusterGeometry(radialSegments = 8): BufferGeometry {
  const profile = [
    new Vector2(0.001, 0),
    new Vector2(0.088, 0),
    new Vector2(0.088, 0.06),
    new Vector2(0.052, 0.12),
    new Vector2(0.098, 0.25),
    new Vector2(0.048, 0.42),
    new Vector2(0.075, 0.50),
    new Vector2(0.086, 0.56),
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
  sandstone.chamferBox([x, y + 0.09, z], [railW, 0.18, railD], 0.02, '#bc9566')
  sandstone.chamferBox([x, y + 0.80, z], [railW + 0.05, 0.14, railD + 0.05], 0.02, '#d5af80')
  for (const dir of [-1, 1]) {
    const px = axis === 'x' ? x + dir * (length / 2 - 0.16) : x
    const pz = axis === 'z' ? z + dir * (length / 2 - 0.16) : z
    sandstone.chamferBox([px, y + 0.45, pz], [0.35, 0.9, 0.35], 0.025, '#c79f6f')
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
