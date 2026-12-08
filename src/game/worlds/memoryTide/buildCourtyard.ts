import { CylinderGeometry, Float32BufferAttribute, type BufferGeometry } from 'three'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'
import {
  addBalustradeModule, addChhatriSilhouette, addHorizontalFrieze, addRoofCornice, addStaircaseModule,
  buildBalusterGeometry, buildCarvedPillarGeometry, buildKanguraGeometry, collectKanguraTransforms,
  courtyardProjection,
} from './kit'
import {
  balustradeSegments, courtyardFloors, courtyardObstacles, departureGateBox, detailedPillars,
  gatheringBenchBox, perimeterWalls, steppingStones, WATER_Y,
} from './layout'

function applyCourtyardLighting(geometry: BufferGeometry, ambientTint = true) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const colors = geometry.getAttribute('color') as Float32BufferAttribute | undefined
  if (!colors || !ambientTint) return geometry
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const ny = normal.getY(i)
    const nz = normal.getZ(i)

    // Warm golden raking sunset from south-southwest (+Z, -X); cooler shaded north/east faces
    const sunAlign = Math.max(0, 0.44 + nz * 0.24 - normal.getX(i) * 0.18 + Math.max(0, ny) * 0.24)
    // Gentle damp darkening near waterline (y <= 0.24 m)
    const wet = y < WATER_Y + 0.14 ? Math.max(0, 1 - Math.abs(y - WATER_Y * 0.7) / 0.22) : 0
    const heightLift = 0.90 + Math.min(0.18, Math.max(0, y) * 0.03)

    const r = Math.min(1, colors.getX(i) * heightLift * (0.90 + sunAlign * 0.18) * (1 - wet * 0.22))
    const g = Math.min(1, colors.getY(i) * heightLift * (0.89 + sunAlign * 0.14) * (1 - wet * 0.16))
    const b = Math.min(1, colors.getZ(i) * heightLift * (0.91 + sunAlign * 0.08) * (1 - wet * 0.18))
    colors.setXYZ(i, r, g, b)

    if (Math.abs(x) > 15.6 || z < -17.8) {
      colors.setXYZ(i, r * 0.94, g * 0.95, Math.min(1, b * 0.99))
    }
  }
  colors.needsUpdate = true
  return geometry
}

export interface CourtyardBatch {
  sandstone: BufferGeometry
  flagstone: BufferGeometry
  ornament: BufferGeometry
  distant: BufferGeometry
  hardware: BufferGeometry
  glow: BufferGeometry
  foliage: BufferGeometry
  pillarGeometry: BufferGeometry
  balusterGeometry: BufferGeometry
  kanguraGeometry: BufferGeometry
  pillarMatrices: typeof detailedPillars
  balusterPositions: Array<{ x: number; y: number; z: number }>
  kanguraTransforms: Array<{ x: number; y: number; z: number; rotY: number }>
  foliageTransforms: Array<{ x: number; y: number; z: number; rotY: number; scale: number }>
  leafTransforms: Array<{ x: number; y: number; z: number; rotY: number; scale: number }>
}

export function buildCourtyard(detailed = true): CourtyardBatch {
  const sandstone = new StaticGeometry(courtyardProjection.sandstone)
  const flagstone = new StaticGeometry(courtyardProjection.flagstone)
  const ornament = new StaticGeometry(courtyardProjection.ornament)
  const distant = new StaticGeometry(courtyardProjection.sandstone)
  const hardware = new StaticGeometry()
  const glow = new StaticGeometry()
  const foliage = new StaticGeometry()
  const random = randomGenerator(909)

  // 1. Submerged courtyard basin floor paver grid (y = 0.00 m under shallow water y = 0.12 m)
  const base = courtyardFloors[0]
  for (let x = base.minX; x < base.maxX; x += 3.25) {
    for (let z = base.minZ; z < base.maxZ; z += 3.25) {
      const w = Math.min(3.25, base.maxX - x)
      const d = Math.min(3.25, base.maxZ - z)
      const wobbleY = (random() - 0.5) * 0.003
      const tone = ['#cda97d', '#c39e72', '#d2b084', '#bc976b'][Math.floor(random() * 4)]
      flagstone.box([x + w / 2, -0.05 + wobbleY, z + d / 2], [w - 0.001, 0.10, d - 0.001], tone)
    }
  }
  flagstone.box([0, -0.35, 0], [39.5, 0.5, 45.5], '#a8865d')

  // 2. Stepped courtyard terrace decks (North 1.44, E/W 1.08, South 1.44, Connectors 1.26)
  // North terrace base plinth & flagstone paving
  sandstone.chamferBox([0, 0.70, -18.2], [38.0, 1.40, 8.0], 0.03, '#c8a172')
  flagstone.chamferBox([0, 1.41, -18.2], [37.9, 0.06, 7.95], 0.015, '#d6b283')
  // West & East shaded colonnade platforms (1.08 m)
  sandstone.chamferBox([-16.25, 0.52, 0], [5.5, 1.04, 26.8], 0.03, '#c49d6f')
  flagstone.chamferBox([-16.25, 1.05, 0], [5.45, 0.06, 26.75], 0.015, '#d2ae7f')
  sandstone.chamferBox([16.25, 0.52, 0], [5.5, 1.04, 26.8], 0.03, '#c49d6f')
  flagstone.chamferBox([16.25, 1.05, 0], [5.45, 0.06, 26.75], 0.015, '#d2ae7f')
  // Connector steps (1.26 m)
  for (const [cx, cz] of [[-16.0, -13.8], [16.0, -13.8], [-16.0, 13.8], [16.0, 13.8]]) {
    sandstone.chamferBox([cx, 0.63, cz], [5.0, 1.26, 0.82], 0.02, '#caa374')
  }
  // South departure terrace base & paving
  sandstone.chamferBox([0, 0.70, 18.2], [38.0, 1.40, 8.0], 0.03, '#c8a172')
  flagstone.chamferBox([0, 1.41, 18.2], [37.9, 0.06, 7.95], 0.015, '#d6b283')

  // Optional 0.40 m raised stone plinths on outer side margins
  for (const [px, pz] of [[-12.0, -2.5], [12.0, 2.5]]) {
    sandstone.chamferBox([px, 0.20, pz], [1.2, 0.40, 1.4], 0.025, '#c6a072')
  }

  // Carved horizontal friezes lining terrace edges
  addHorizontalFrieze(sandstone, ornament, [-8.4, 1.22, -14.22], [10.4, 0.36, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [8.4, 1.22, -14.22], [10.4, 0.36, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [-8.4, 1.22, 14.22], [10.4, 0.36, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [8.4, 1.22, 14.22], [10.4, 0.36, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [-13.52, 0.88, 0], [0.18, 0.34, 6.2], '#c59e6e')
  addHorizontalFrieze(sandstone, ornament, [13.52, 0.88, 0], [0.18, 0.34, 6.2], '#c59e6e')

  // 3. Broad stepwell ghat staircases
  addStaircaseModule(sandstone, 'z', -14.2, 0.5, 1.44, 0, -3.2, 3.2)
  addStaircaseModule(sandstone, 'z', -14.2, 0.45, 1.44, 0, -10.2, -6.4)
  addStaircaseModule(sandstone, 'z', 14.2, -0.5, 1.44, 0, -3.2, 3.2)
  for (const [z0, z1] of [[-11.5, -4.5], [-1.3, 1.3], [4.5, 11.5]]) {
    addStaircaseModule(sandstone, 'x', -13.5, 0.5, 1.08, 0, z0, z1)
    addStaircaseModule(sandstone, 'x', 13.5, -0.5, 1.08, 0, z0, z1)
  }

  // 4. Irregular Stepping Stones sitting proud in the basin (y = 0.18 m top)
  for (const stone of steppingStones) {
    const rot: Triplet = [0, stone.yaw, 0]
    sandstone.chamferBox([stone.x, 0.05, stone.z], [stone.width + 0.04, 0.16, stone.depth + 0.04], 0.03, '#917f62', rot)
    flagstone.chamferBox([stone.x, 0.14, stone.z], [stone.width, 0.08, stone.depth], 0.024, stone.tone, rot)
  }

  // 5. Central Two-Storey Open Pavilion (hero module 09 matching 01-hero & 03-architectural-assets)
  sandstone.chamferBox([0, 0.36, 0], [10.4, 0.72, 10.4], 0.04, '#be9768')
  flagstone.chamferBox([0, 0.70, 0], [10.25, 0.05, 10.25], 0.015, '#d5b283')
  addHorizontalFrieze(sandstone, ornament, [0, 0.52, -5.22], [10.45, 0.34, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [0, 0.52, 5.22], [10.45, 0.34, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [-5.22, 0.52, 0], [0.18, 0.34, 10.45], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [5.22, 0.52, 0], [0.18, 0.34, 10.45], '#c9a373')
  // Four Pavilion Approach Stairs
  addStaircaseModule(sandstone, 'z', -5.2, -0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'z', 5.2, 0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'x', -5.2, -0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'x', 5.2, 0.45, 0.72, 0, -1.6, 1.6)

  // Pavilion 2F deck slab split cleanly around stairwell opening [2.15..3.45, -2.84..2.6]
  sandstone.chamferBox([-1.125, 3.44, 0], [6.55, 0.32, 8.8], 0.03, '#c8a172')
  sandstone.chamferBox([3.925, 3.44, 0], [0.95, 0.32, 8.8], 0.03, '#c8a172')
  sandstone.chamferBox([2.80, 3.44, -3.62], [1.32, 0.32, 1.56], 0.03, '#c8a172')
  sandstone.chamferBox([2.80, 3.44, 3.50], [1.32, 0.32, 1.80], 0.03, '#c8a172')
  // Pavilion 1F->2F Interior Steps
  for (let i = 0; i < 16; i++) {
    const zMax = 2.6 - i * 0.34
    const topY = 0.72 + (i + 1) * 0.18
    sandstone.chamferBox([2.80, 0.72 + (topY - 0.72) / 2, zMax - 0.17], [1.28, topY - 0.72, 0.35], 0.015, i % 2 ? '#cda97b' : '#c39c6d')
  }

  const kanguraTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = []
  // Pavilion 1F-to-2F Mid Roof Cornice + Chhajja Eaves + Parapet Kangura
  addRoofCornice(sandstone, ornament, [0, 3.30, 0], 8.9, 8.9, 0.68, '#d1ad7e')
  kanguraTransforms.push(...collectKanguraTransforms(0, 3.96, 0, 8.8, 8.8, 0.44))

  // Pavilion Upper Roof Cornice + Chhajja Eaves + Parapet Kangura
  sandstone.chamferBox([0, 6.42, 0], [8.6, 0.34, 8.6], 0.03, '#c7a070')
  addRoofCornice(sandstone, ornament, [0, 6.26, 0], 8.6, 8.6, 0.72, '#d5b386')
  kanguraTransforms.push(...collectKanguraTransforms(0, 6.92, 0, 8.4, 8.4, 0.44))

  // 6. Colonade Roof Cornices & Shaded Porch Ceilings
  // North Arrival Porch Roof (covers Z in [-22.3..-14.5], top ~5.5)
  sandstone.chamferBox([0, 5.14, -18.4], [38.2, 0.60, 7.9], 0.04, '#c09869')
  addRoofCornice(sandstone, ornament, [0, 4.90, -14.8], 35.6, 0.75, 0.54, '#ccaa7a')
  kanguraTransforms.push(...collectKanguraTransforms(0, 5.56, -18.4, 37.6, 7.6, 0.48))

  // West & East Colonnade Roofs
  sandstone.chamferBox([-16.3, 4.78, 0], [5.4, 0.58, 28.4], 0.04, '#be9768')
  addRoofCornice(sandstone, ornament, [-14.0, 4.54, 0], 0.75, 27.6, 0.54, '#ccaa7a')
  sandstone.chamferBox([16.3, 4.78, 0], [5.4, 0.58, 28.4], 0.04, '#be9768')
  addRoofCornice(sandstone, ornament, [14.0, 4.54, 0], 0.75, 27.6, 0.54, '#ccaa7a')
  // West low colonnade beam lintel (ceiling clearance check over y = 1.08: bottomY = 3.18)
  sandstone.chamferBox([-17.2, 3.45, 0], [3.6, 0.54, 3.2], 0.03, '#b89062')

  // South Departure Gate Pavilion Roof (centered X in [-6..+6] leaving outer wings open to the misty bridge horizon!)
  sandstone.chamferBox([0, 5.14, 18.4], [12.4, 0.60, 7.9], 0.04, '#c49d6f')
  addRoofCornice(sandstone, ornament, [0, 4.90, 14.8], 11.4, 0.75, 0.54, '#ccaa7a')
  kanguraTransforms.push(...collectKanguraTransforms(0, 5.56, 18.4, 11.8, 7.6, 0.48))
  // South flank corner colonnade wing balustrades overlooking misty horizon bridge
  sandstone.chamferBox([-12.5, 2.38, 22.15], [13.2, 0.22, 0.48], 0.02, '#caa374')
  sandstone.chamferBox([12.5, 2.38, 22.15], [13.2, 0.22, 0.48], 0.02, '#caa374')

  // 7. Perimeter Walls & Portal Framing (Return to Receiver @ North, Cold Storage Arch @ South)
  perimeterWalls.forEach(([center, size]) => sandstone.chamferBox(center, size, 0.04, '#caa374'))
  // Receiver Portal Archway Framing (North z = -22.25)
  sandstone.chamferBox([0, 4.55, -22.25], [3.8, 1.3, 0.65], 0.04, '#a68258')
  addHorizontalFrieze(sandstone, ornament, [0, 3.92, -21.95], [3.6, 0.34, 0.14], '#cfa97a')
  hardware.chamferBox([0, 2.75, -22.55], [2.45, 2.6, 0.18], 0.03, '#2d3f47')
  glow.box([0, 2.82, -22.44], [2.16, 0.045, 0.04], '#63b8b2')
  glow.box([-1.06, 2.82, -22.44], [0.045, 2.32, 0.04], '#63b8b2')
  glow.box([1.06, 2.82, -22.44], [0.045, 2.32, 0.04], '#63b8b2')

  // Cold Storage Departure Threshold Archway (South z = +22.15)
  sandstone.chamferBox([0, 4.55, 22.15], [3.8, 1.3, 0.65], 0.04, '#b89468')
  addHorizontalFrieze(sandstone, ornament, [0, 3.92, 21.82], [3.6, 0.34, 0.14], '#d4af82')
  hardware.chamferBox(departureGateBox[0], [2.35, 2.5, 0.30], 0.03, '#41535c')
  glow.box([0, 2.75, 21.95], [1.96, 0.04, 0.04], '#a2c2cf')

  // 8. Carved Balustrades across courtyard terraces & upper pavilion gallery
  const balusterPositions: Array<{ x: number; y: number; z: number }> = []
  for (const seg of balustradeSegments) {
    balusterPositions.push(...addBalustradeModule(sandstone, seg.x, seg.y, seg.z, seg.length, seg.axis))
  }

  // 9. East Memory Gathering Area Props (bench, earthen cups, notebook slip, warm brass lantern)
  const [benchAt, benchSize] = gatheringBenchBox
  sandstone.chamferBox(benchAt, benchSize, 0.03, '#caa475')
  sandstone.chamferBox([benchAt[0] + 0.32, benchAt[1] + 0.36, benchAt[2]], [0.16, 0.36, benchSize[2]], 0.025, '#bd9668')
  // Two modest earthenware chai cups & small brass tea saucer on bench
  hardware.add(new CylinderGeometry(0.042, 0.032, 0.075, 10), [17.42, 1.59, -0.42], '#8e4d37')
  hardware.add(new CylinderGeometry(0.042, 0.032, 0.075, 10), [17.39, 1.59, -0.22], '#854733')
  // Folded handwritten scrap + brass lantern beside bench
  foliage.box([17.44, 1.566, -0.68], [0.22, 0.012, 0.16], '#dfd5c0', [0, 0.18, 0])
  hardware.chamferBox([17.52, 1.66, 0.85], [0.16, 0.22, 0.16], 0.02, '#695944')
  glow.box([17.52, 1.66, 0.85], [0.18, 0.14, 0.18], '#ffd092')

  // 10. Distant Architectural Silhouettes (rooftop chhatris, outer walls & distant southern bridge)
  for (const [cx, cz] of [[-17.2, -18.5], [17.2, -18.5], [-17.2, 18.5], [17.2, 18.5], [-16.3, 0], [16.3, 0]]) {
    addChhatriSilhouette(distant, kanguraTransforms, cx, cx === -16.3 || cx === 16.3 ? 5.05 : 5.42, cz, 3.2, 2.5)
  }
  // Distant misty sandstone arched bridge & far pavilion silhouettes south (+Z horizon, matching 01-hero.png)
  distant.box([0, 3.65, 42], [52, 0.95, 3.6], '#c4a17b')
  distant.box([0, 4.35, 42], [52, 0.45, 3.8], '#d1af88')
  for (const bx of [-21, -15, -9, -3, 3, 9, 15, 21]) {
    distant.box([bx, -0.4, 42], [1.5, 8.0, 3.4], '#b6926c')
  }
  addChhatriSilhouette(distant, kanguraTransforms, -14, 4.55, 42, 3.2, 2.5)
  addChhatriSilhouette(distant, kanguraTransforms, 14, 4.55, 42, 3.2, 2.5)
  addChhatriSilhouette(distant, kanguraTransforms, -2.5, 4.8, 58, 4.6, 3.2)

  // 11. Restrained Courtyard Vegetation Positions (grass tufts in stone corners + scattered fallen leaves)
  const foliageTransforms: Array<{ x: number; y: number; z: number; rotY: number; scale: number }> = [
    { x: -13.1, y: 1.08, z: -3.8, rotY: 0.4, scale: 1.0 },
    { x: -13.2, y: 1.08, z: 3.9, rotY: 1.8, scale: 0.9 },
    { x: -6.5, y: 1.44, z: -14.1, rotY: 2.3, scale: 1.1 },
    { x: 5.8, y: 1.44, z: -14.1, rotY: 0.9, scale: 0.85 },
    { x: 13.1, y: 1.08, z: -3.5, rotY: 1.2, scale: 1.05 },
    { x: 13.1, y: 1.08, z: 3.6, rotY: 2.7, scale: 0.95 },
    { x: -4.9, y: 0.72, z: -4.9, rotY: 0.5, scale: 1.0 },
    { x: 4.9, y: 0.72, z: 4.9, rotY: 2.1, scale: 0.9 },
    { x: -5.8, y: 1.44, z: 14.1, rotY: 1.4, scale: 0.95 },
    { x: 6.2, y: 1.44, z: 14.1, rotY: 0.2, scale: 1.0 },
  ]
  const leafTransforms = Array.from({ length: 28 }, (_, idx) => {
    const px = -14 + (random() * 28)
    const pz = -13 + (random() * 26)
    const onTerrace = Math.abs(px) > 13.6
    return {
      x: Number(px.toFixed(2)),
      y: onTerrace ? 1.084 : Math.abs(pz) > 14.4 ? 1.444 : 0.724,
      z: Number((onTerrace ? pz : px < 0 ? -15.2 - random() * 2.5 : 15.2 + random() * 2.5).toFixed(2)),
      rotY: idx * 0.7,
      scale: 0.75 + random() * 0.5,
    }
  })

  // Keep reference to courtyardObstacles so tree-shaker doesn't complain if inspected
  void courtyardObstacles

  return {
    sandstone: applyCourtyardLighting(sandstone.finish()),
    flagstone: applyCourtyardLighting(flagstone.finish()),
    ornament: applyCourtyardLighting(ornament.finish()),
    distant: applyCourtyardLighting(distant.finish()),
    hardware: hardware.finish(),
    glow: glow.finish(),
    foliage: foliage.finish(),
    pillarGeometry: buildCarvedPillarGeometry(3.4, detailed),
    balusterGeometry: buildBalusterGeometry(detailed ? 8 : 4),
    kanguraGeometry: buildKanguraGeometry(detailed),
    pillarMatrices: detailedPillars,
    balusterPositions: detailed ? balusterPositions : balusterPositions.filter((_, idx) => idx % 2 === 0),
    kanguraTransforms: detailed ? kanguraTransforms : kanguraTransforms.filter((_, idx) => idx % 2 === 0),
    foliageTransforms,
    leafTransforms,
  }
}
