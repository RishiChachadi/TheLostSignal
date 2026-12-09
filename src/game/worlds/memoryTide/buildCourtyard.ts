import {
  BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, PlaneGeometry, Vector2,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'
import {
  addBalustradeModule, addChhatriSilhouette, addHorizontalFrieze, addRoofCornice, addStaircaseModule,
  buildBalusterGeometry, buildCarvedPillarGeometry, buildKanguraGeometry, collectKanguraTransforms,
  courtyardProjection, riserTones,
} from './kit'
import {
  balustradeSegments, courtyardFloors, courtyardObstacles, detailedPillars,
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
    const nx = normal.getX(i)
    const ny = normal.getY(i)
    const nz = normal.getZ(i)

    // Warm golden raking afternoon sun from south-southwest (+Z, -X); cool sky bounce in recessed north/east shade
    const sunAlign = Math.max(0, 0.42 + nz * 0.25 - nx * 0.19 + Math.max(0, ny) * 0.24)
    // Smooth capillary dampness & algae patina rising cleanly from WATER_Y up ~0.34 m on bottom treads/plinths
    const waterDist = Math.max(0, y - 0.04)
    const wet = y < WATER_Y + 0.26 ? Math.max(0, 1 - waterDist / 0.34) : 0
    // Overhead colonnade soffit & deep niche AO darkening
    const underNorthColonnade = z < -14.2 && y > 2.2 ? Math.max(0, 1 - (5.0 - y) * 0.35) * 0.16 : 0
    const underSideColonnade = Math.abs(x) > 13.6 && Math.abs(z) < 14.2 && y > 2.0 ? 0.12 : 0
    const deepCorner = (Math.abs(x) > 16.5 || z < -20.2) ? 0.08 : 0
    const heightLift = 0.89 + Math.min(0.17, Math.max(0, y) * 0.028) - underNorthColonnade - underSideColonnade - deepCorner

    const r = Math.min(1, colors.getX(i) * heightLift * (0.90 + sunAlign * 0.19) * (1 - wet * 0.28))
    const g = Math.min(1, colors.getY(i) * heightLift * (0.89 + sunAlign * 0.14) * (1 - wet * 0.22))
    const b = Math.min(1, colors.getZ(i) * heightLift * (0.91 + sunAlign * 0.08) * (1 - wet * 0.24))
    colors.setXYZ(i, r, g, b)
  }
  colors.needsUpdate = true
  return geometry
}

function appendContactShadowPad(
  parts: BufferGeometry[],
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  darkness = 0.42,
) {
  const geo = new PlaneGeometry(w, d, 2, 2).toNonIndexed()
  geo.rotateX(-Math.PI / 2)
  const pos = geo.getAttribute('position')
  const colors = new Float32Array(pos.count * 4)
  for (let i = 0; i < pos.count; i++) {
    const radial = Math.hypot(pos.getX(i) / (w * 0.5), pos.getZ(i) / (d * 0.5))
    const alpha = Math.max(0, 1 - radial * 0.92) * darkness
    colors[i * 4] = 0.11
    colors[i * 4 + 1] = 0.08
    colors[i * 4 + 2] = 0.06
    colors[i * 4 + 3] = alpha
  }
  geo.translate(x, y, z)
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4))
  parts.push(geo)
}

function buildTeapotGeometry(): BufferGeometry {
  const profile = [
    new Vector2(0.001, 0),
    new Vector2(0.055, 0),
    new Vector2(0.085, 0.045),
    new Vector2(0.082, 0.095),
    new Vector2(0.042, 0.125),
    new Vector2(0.048, 0.138),
    new Vector2(0.001, 0.145),
  ]
  const body = new LatheGeometry(profile, 10)
  body.computeVertexNormals()
  return body
}

export interface CourtyardBatch {
  sandstone: BufferGeometry
  flagstone: BufferGeometry
  ornament: BufferGeometry
  distant: BufferGeometry
  concrete: BufferGeometry
  hardware: BufferGeometry
  glow: BufferGeometry
  foliage: BufferGeometry
  contactShadow: BufferGeometry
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
  const concrete = new StaticGeometry()
  const hardware = new StaticGeometry()
  const glow = new StaticGeometry()
  const foliage = new StaticGeometry()
  const shadowParts: BufferGeometry[] = []
  const random = randomGenerator(909)

  // 1. Submerged courtyard basin floor paver grid (y = 0.00 m under shallow water y = 0.12 m)
  const base = courtyardFloors[0]
  for (let x = base.minX; x < base.maxX; x += 3.25) {
    for (let z = base.minZ; z < base.maxZ; z += 3.25) {
      const w = Math.min(3.25, base.maxX - x)
      const d = Math.min(3.25, base.maxZ - z)
      const wobbleY = (random() - 0.5) * 0.003
      const tone = ['#cda97d', '#bf996d', '#d3b083', '#b89265', '#c7a47b'][Math.floor(random() * 5)]
      flagstone.box([x + w / 2, -0.05 + wobbleY, z + d / 2], [w - 0.001, 0.10, d - 0.001], tone)
    }
  }
  flagstone.box([0, -0.35, 0], [39.5, 0.5, 45.5], '#a8865d')

  // 2. Stepped courtyard terrace decks (North 1.44, E/W 1.08, South 1.44, Connectors 1.26) with tonal variation
  sandstone.chamferBox([0, 0.70, -18.2], [38.0, 1.40, 8.0], 0.032, '#c59d6d')
  flagstone.chamferBox([0, 1.41, -18.2], [37.9, 0.06, 7.95], 0.015, '#d3af80')
  sandstone.chamferBox([-16.25, 0.52, 0], [5.5, 1.04, 26.8], 0.032, '#c09869')
  flagstone.chamferBox([-16.25, 1.05, 0], [5.45, 0.06, 26.75], 0.015, '#cfab7c')
  sandstone.chamferBox([16.25, 0.52, 0], [5.5, 1.04, 26.8], 0.032, '#c69e70')
  flagstone.chamferBox([16.25, 1.05, 0], [5.45, 0.06, 26.75], 0.015, '#d5b283')
  for (const [cx, cz] of [[-16.0, -13.8], [16.0, -13.8], [-16.0, 13.8], [16.0, 13.8]]) {
    sandstone.chamferBox([cx, 0.63, cz], [5.0, 1.26, 0.82], 0.024, '#c8a071')
  }
  sandstone.chamferBox([0, 0.70, 18.2], [38.0, 1.40, 8.0], 0.032, '#caa272')
  flagstone.chamferBox([0, 1.41, 18.2], [37.9, 0.06, 7.95], 0.015, '#d7b485')

  // Optional 0.40 m raised stone plinths on outer side margins
  for (const [px, pz] of [[-12.0, -2.5], [12.0, 2.5]]) {
    sandstone.chamferBox([px, 0.20, pz], [1.2, 0.40, 1.4], 0.028, '#c29b6d')
    appendContactShadowPad(shadowParts, px, 0.008, pz, 1.48, 1.68, 0.25)
  }

  // Carved horizontal friezes lining terrace edges
  addHorizontalFrieze(sandstone, ornament, [-8.4, 1.22, -14.22], [10.4, 0.36, 0.18], '#c9a272')
  addHorizontalFrieze(sandstone, ornament, [8.4, 1.22, -14.22], [10.4, 0.36, 0.18], '#cfa877')
  addHorizontalFrieze(sandstone, ornament, [-8.4, 1.22, 14.22], [10.4, 0.36, 0.18], '#caa373')
  addHorizontalFrieze(sandstone, ornament, [8.4, 1.22, 14.22], [10.4, 0.36, 0.18], '#c49d6e')
  addHorizontalFrieze(sandstone, ornament, [-13.52, 0.88, 0], [0.18, 0.34, 6.2], '#c39c6d')
  addHorizontalFrieze(sandstone, ornament, [13.52, 0.88, 0], [0.18, 0.34, 6.2], '#c7a070')

  // 3. Broad stepwell ghat staircases
  addStaircaseModule(sandstone, 'z', -14.2, 0.5, 1.44, 0, -3.2, 3.2)
  addStaircaseModule(sandstone, 'z', -14.2, 0.45, 1.44, 0, -10.2, -6.4)
  addStaircaseModule(sandstone, 'z', 14.2, -0.5, 1.44, 0, -3.2, 3.2)
  for (const [z0, z1] of [[-11.5, -4.5], [-1.3, 1.3], [4.5, 11.5]]) {
    addStaircaseModule(sandstone, 'x', -13.5, 0.5, 1.08, 0, z0, z1)
    addStaircaseModule(sandstone, 'x', 13.5, -0.5, 1.08, 0, z0, z1)
  }

  // 4. Irregular Stepping Stones sitting proud in the basin (y = 0.18 m top) with rounded weathered capstones
  for (const stone of steppingStones) {
    const rot: Triplet = [0, stone.yaw, 0]
    sandstone.chamferBox([stone.x, 0.05, stone.z], [stone.width + 0.04, 0.16, stone.depth + 0.04], 0.032, '#8b775b', rot)
    flagstone.chamferBox([stone.x, 0.14, stone.z], [stone.width, 0.08, stone.depth], 0.026, stone.tone, rot)
  }

  // 5. Central Two-Storey Open Pavilion (hero module 09)
  sandstone.chamferBox([0, 0.36, 0], [10.4, 0.72, 10.4], 0.04, '#be9667')
  flagstone.chamferBox([0, 0.70, 0], [10.25, 0.05, 10.25], 0.015, '#d5b283')
  addHorizontalFrieze(sandstone, ornament, [0, 0.52, -5.22], [10.45, 0.34, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [0, 0.52, 5.22], [10.45, 0.34, 0.18], '#c9a373')
  addHorizontalFrieze(sandstone, ornament, [-5.22, 0.52, 0], [0.18, 0.34, 10.45], '#c49d6e')
  addHorizontalFrieze(sandstone, ornament, [5.22, 0.52, 0], [0.18, 0.34, 10.45], '#c9a373')
  addStaircaseModule(sandstone, 'z', -5.2, -0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'z', 5.2, 0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'x', -5.2, -0.45, 0.72, 0, -1.6, 1.6)
  addStaircaseModule(sandstone, 'x', 5.2, 0.45, 0.72, 0, -1.6, 1.6)

  // Pavilion 2F deck slab + flagstone paving split cleanly around stairwell opening
  sandstone.chamferBox([-1.125, 3.44, 0], [6.55, 0.32, 8.8], 0.032, '#c8a172')
  sandstone.chamferBox([3.925, 3.44, 0], [0.95, 0.32, 8.8], 0.032, '#c59e6f')
  sandstone.chamferBox([2.80, 3.44, -3.62], [1.32, 0.32, 1.56], 0.032, '#c8a172')
  sandstone.chamferBox([2.80, 3.44, 3.50], [1.32, 0.32, 1.80], 0.032, '#c8a172')
  flagstone.chamferBox([-1.125, 3.582, 0], [6.52, 0.04, 8.76], 0.012, '#d5b283')
  flagstone.chamferBox([3.925, 3.582, 0], [0.92, 0.04, 8.76], 0.012, '#d2ae7f')
  flagstone.chamferBox([2.80, 3.582, -3.62], [1.30, 0.04, 1.54], 0.012, '#d5b283')
  flagstone.chamferBox([2.80, 3.582, 3.50], [1.30, 0.04, 1.78], 0.012, '#d5b283')
  for (let i = 0; i < 16; i++) {
    const zMax = 2.6 - i * 0.34
    const topY = 0.72 + (i + 1) * 0.18
    sandstone.chamferBox(
      [2.80, 0.72 + (topY - 0.72) / 2, zMax - 0.17],
      [1.28, topY - 0.72, 0.35],
      0.016,
      riserTones[i % riserTones.length],
    )
  }

  const kanguraTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = []
  addRoofCornice(sandstone, ornament, [0, 3.04, 0], 8.9, 8.9, 0.70, '#d1ad7e')
  kanguraTransforms.push(...collectKanguraTransforms(0, 3.66, 0, 8.95, 8.95, 0.44))

  sandstone.chamferBox([0, 6.42, 0], [8.6, 0.34, 8.6], 0.032, '#c7a070')
  addRoofCornice(sandstone, ornament, [0, 6.26, 0], 8.6, 8.6, 0.74, '#d5b386')
  kanguraTransforms.push(...collectKanguraTransforms(0, 6.92, 0, 8.4, 8.4, 0.44))

  // 6. Colonnade Roof Cornices & Shaded Porch Ceilings
  sandstone.chamferBox([0, 5.14, -18.4], [38.2, 0.60, 7.9], 0.04, '#be9667')
  addRoofCornice(sandstone, ornament, [0, 4.90, -14.8], 35.6, 0.75, 0.56, '#ccaa7a')
  kanguraTransforms.push(...collectKanguraTransforms(0, 5.56, -18.4, 37.6, 7.6, 0.48))

  sandstone.chamferBox([-16.3, 4.76, 0], [5.4, 0.58, 28.4], 0.04, '#bc9566')
  addRoofCornice(sandstone, ornament, [-14.0, 4.52, 0], 0.75, 27.6, 0.56, '#ccaa7a')
  sandstone.chamferBox([16.3, 4.76, 0], [5.4, 0.58, 28.4], 0.04, '#c0996a')
  addRoofCornice(sandstone, ornament, [14.0, 4.52, 0], 0.75, 27.6, 0.56, '#ccaa7a')
  sandstone.chamferBox([-17.2, 3.45, 0], [3.6, 0.54, 3.2], 0.032, '#b89062')

  sandstone.chamferBox([0, 5.14, 18.4], [12.4, 0.60, 7.9], 0.04, '#c49d6f')
  addRoofCornice(sandstone, ornament, [0, 4.90, 14.8], 11.4, 0.75, 0.56, '#ccaa7a')
  kanguraTransforms.push(...collectKanguraTransforms(0, 5.56, 18.4, 11.8, 7.6, 0.48))
  sandstone.chamferBox([-12.5, 2.38, 22.15], [13.2, 0.22, 0.48], 0.022, '#caa374')
  sandstone.chamferBox([12.5, 2.38, 22.15], [13.2, 0.22, 0.48], 0.022, '#caa374')

  // Contact shadows under every column plinth & interior stairwell base
  for (const p of detailedPillars) {
    const padSize = 0.88 * (p.scale ?? 1)
    appendContactShadowPad(shadowParts, p.x, p.y + 0.008, p.z, padSize, padSize, 0.34)
  }

  // 7. Architecturally Integrated Thresholds (Recessed Stone-to-Concrete Receiver Passage & Frost-Travertine Exit)
  perimeterWalls.forEach(([center, size], idx) => {
    sandstone.chamferBox(center, size, 0.04, idx % 2 === 0 ? '#caa374' : '#bf986a')
  })

  // North Return Threshold (`portal-receiver`, z = -22.25): sandstone lintel stepping into damp concrete chamber
  sandstone.chamferBox([0, 4.55, -22.15], [4.0, 1.35, 0.68], 0.04, '#b38c60')
  addHorizontalFrieze(sandstone, ornament, [0, 3.92, -21.82], [3.8, 0.34, 0.16], '#cfa97a')
  sandstone.chamferBox([-1.32, 2.75, -22.05], [0.44, 2.75, 0.56], 0.03, '#b89266')
  sandstone.chamferBox([1.32, 2.75, -22.05], [0.44, 2.75, 0.56], 0.03, '#b89266')
  // Inner concrete brutalist vestibule walls, ribbed archway, damp floor sill & cool skylight aperture
  concrete.chamferBox([-1.06, 2.75, -22.34], [0.22, 2.65, 0.72], 0.02, '#435256')
  concrete.chamferBox([1.06, 2.75, -22.34], [0.22, 2.65, 0.72], 0.02, '#435256')
  concrete.chamferBox([0, 3.92, -22.34], [2.32, 0.24, 0.72], 0.02, '#3a484c')
  concrete.box([0, 1.455, -22.28], [2.20, 0.03, 0.84], '#354348')
  concrete.box([0, 2.75, -22.58], [2.02, 2.45, 0.14], '#172329')
  hardware.box([-0.92, 2.72, -22.49], [0.06, 2.38, 0.06], '#2e4147')
  hardware.box([0.92, 2.72, -22.49], [0.06, 2.38, 0.06], '#2e4147')
  glow.box([0, 3.74, -22.44], [1.76, 0.11, 0.12], '#78b8ba')
  glow.box([0, 1.49, -22.46], [1.82, 0.045, 0.16], '#4f8c91')

  // South Departure Threshold (`portal-cold-storage`, z = +22.15): frost-veined travertine alcove & weathered iron grate
  sandstone.chamferBox([0, 4.55, 22.12], [4.0, 1.35, 0.68], 0.04, '#b89468')
  addHorizontalFrieze(sandstone, ornament, [0, 3.92, 21.78], [3.8, 0.34, 0.16], '#d4af82')
  sandstone.chamferBox([-1.32, 2.75, 22.02], [0.44, 2.75, 0.56], 0.03, '#c29c6e')
  sandstone.chamferBox([1.32, 2.75, 22.02], [0.44, 2.75, 0.56], 0.03, '#c29c6e')
  concrete.chamferBox([-1.04, 2.75, 22.36], [0.22, 2.65, 0.72], 0.02, '#62737b')
  concrete.chamferBox([1.04, 2.75, 22.36], [0.22, 2.65, 0.72], 0.02, '#62737b')
  concrete.chamferBox([0, 3.92, 22.36], [2.28, 0.24, 0.72], 0.02, '#5a6b73')
  concrete.box([0, 1.455, 22.26], [2.16, 0.03, 0.88], '#6f8189')
  concrete.box([0, 2.75, 22.62], [1.96, 2.45, 0.14], '#2e3e47')
  for (const gx of [-0.62, -0.21, 0.21, 0.62]) {
    hardware.box([gx, 2.72, 22.52], [0.055, 2.38, 0.06], '#4d5d64')
  }
  glow.box([0, 3.55, 22.48], [1.72, 0.14, 0.08], '#bed6df')
  glow.box([0, 1.49, 22.48], [1.72, 0.045, 0.14], '#9ec4d1')

  // 8. Carved Balustrades
  const balusterPositions: Array<{ x: number; y: number; z: number }> = []
  for (const seg of balustradeSegments) {
    balusterPositions.push(...addBalustradeModule(sandstone, seg.x, seg.y, seg.z, seg.length, seg.axis))
  }

  // 9. Rich Storytelling Around East Memory Gathering Area (`[17.6, 1.32, 0]`)
  const [benchAt, benchSize] = gatheringBenchBox
  sandstone.chamferBox(benchAt, benchSize, 0.032, '#c8a172')
  sandstone.chamferBox([benchAt[0] + 0.32, benchAt[1] + 0.36, benchAt[2]], [0.16, 0.36, benchSize[2]], 0.025, '#bc9567')
  // Decorative shallow alcove pilasters framing the gathering seat against the east wall
  sandstone.chamferBox([18.75, 2.78, -1.75], [0.42, 3.3, 0.36], 0.025, '#b68e61')
  sandstone.chamferBox([18.75, 2.78, 1.75], [0.42, 3.3, 0.36], 0.025, '#b68e61')
  appendContactShadowPad(shadowParts, benchAt[0], 1.086, benchAt[2], benchSize[0] + 0.34, benchSize[2] + 0.28, 0.32)

  // Clay teapot, brass saucer, two unmatched kulhads (one slightly tipped), notebook, pencil, chalk hopscotch & pebble cairn
  hardware.add(buildTeapotGeometry(), [17.46, 1.56, 0.16], '#8f4d35')
  hardware.add(new CylinderGeometry(0.11, 0.10, 0.012, 12), [17.45, 1.566, -0.34], '#7c6749')
  hardware.add(new CylinderGeometry(0.042, 0.032, 0.075, 10), [17.47, 1.598, -0.40], '#8e4d37')
  hardware.add(new CylinderGeometry(0.038, 0.029, 0.068, 10), [17.39, 1.594, -0.24], '#9c593f', [0, 0, 0.22])
  // Open notebook, folded memory slip, brass lantern housing & glowing amber glass
  foliage.box([17.44, 1.568, -0.74], [0.24, 0.018, 0.18], '#e2d8c3', [0, 0.16, 0])
  foliage.box([17.50, 1.578, -0.60], [0.11, 0.008, 0.08], '#f2ead8', [0, -0.28, 0])
  hardware.chamferBox([17.52, 1.67, 0.85], [0.16, 0.24, 0.16], 0.02, '#62523d')
  hardware.add(new CylinderGeometry(0.055, 0.055, 0.035, 10), [17.52, 1.80, 0.85], '#7a664c')
  glow.box([17.52, 1.67, 0.85], [0.18, 0.15, 0.18], '#ffcf8d')

  // Childhood stone pebble cairn & faded slate chalk slab on East terrace beside bench
  flagstone.chamferBox([16.35, 1.094, 0.92], [0.68, 0.024, 0.68], 0.008, '#958b7e', [0, 0.09, 0])
  hardware.add(new CylinderGeometry(0.055, 0.062, 0.032, 9), [16.58, 1.10, -0.82], '#8e7d69')
  hardware.add(new CylinderGeometry(0.038, 0.046, 0.028, 9), [16.58, 1.128, -0.82], '#a69682')
  hardware.add(new CylinderGeometry(0.024, 0.030, 0.022, 8), [16.58, 1.152, -0.82], '#bfb09c')

  // 10. Distant Architectural Silhouettes & Grounded Viaduct Bridge (all chhatris sit cleanly on roofs or piers)
  for (const [cx, cz] of [[-17.2, -18.5], [17.2, -18.5], [-4.2, 18.4], [4.2, 18.4], [-16.3, 0], [16.3, 0]]) {
    addChhatriSilhouette(distant, kanguraTransforms, cx, cx === -16.3 || cx === 16.3 ? 5.03 : 5.42, cz, 3.2, 2.5)
  }
  distant.box([0, 3.65, 42], [52, 0.95, 3.6], '#c4a17b')
  distant.box([0, 4.35, 42], [52, 0.45, 3.8], '#d1af88')
  for (const bx of [-21, -15, -9, -3, 3, 9, 15, 21]) {
    distant.box([bx, -0.4, 42], [1.5, 8.0, 3.4], '#b6926c')
  }
  addChhatriSilhouette(distant, kanguraTransforms, -14, 4.55, 42, 3.2, 2.5)
  addChhatriSilhouette(distant, kanguraTransforms, 14, 4.55, 42, 3.2, 2.5)
  distant.chamferBox([-2.5, 2.15, 58], [5.4, 5.3, 5.4], 0.04, '#be9972')
  addChhatriSilhouette(distant, kanguraTransforms, -2.5, 4.8, 58, 4.6, 3.2)

  // 11. Restrained Courtyard & Damp Waterline Vegetation (22 tufts + leaves)
  const foliageTransforms: Array<{ x: number; y: number; z: number; rotY: number; scale: number }> = [
    { x: -13.1, y: 1.08, z: -3.8, rotY: 0.4, scale: 1.05 },
    { x: -13.2, y: 1.08, z: 3.9, rotY: 1.8, scale: 0.95 },
    { x: -6.5, y: 1.44, z: -14.1, rotY: 2.3, scale: 1.1 },
    { x: 5.8, y: 1.44, z: -14.1, rotY: 0.9, scale: 0.85 },
    { x: 13.1, y: 1.08, z: -3.5, rotY: 1.2, scale: 1.05 },
    { x: 13.1, y: 1.08, z: 3.6, rotY: 2.7, scale: 0.95 },
    { x: -4.9, y: 0.72, z: -4.9, rotY: 0.5, scale: 1.05 },
    { x: 4.9, y: 0.72, z: 4.9, rotY: 2.1, scale: 0.9 },
    { x: -5.8, y: 1.44, z: 14.1, rotY: 1.4, scale: 0.95 },
    { x: 6.2, y: 1.44, z: 14.1, rotY: 0.2, scale: 1.0 },
    // Waterline sedge tufts tucked into ghat corners & damp ledge joins
    { x: -10.35, y: 0.12, z: -11.4, rotY: 0.6, scale: 1.2 },
    { x: -6.35, y: 0.12, z: -10.7, rotY: 1.9, scale: 1.15 },
    { x: -10.6, y: 0.12, z: -4.3, rotY: 2.8, scale: 1.25 },
    { x: -10.6, y: 0.12, z: 4.3, rotY: 0.9, scale: 1.1 },
    { x: 10.6, y: 0.12, z: -4.3, rotY: 1.7, scale: 1.2 },
    { x: 10.6, y: 0.12, z: 4.3, rotY: 0.3, scale: 1.15 },
    { x: -3.35, y: 0.12, z: -10.6, rotY: 2.1, scale: 1.1 },
    { x: 3.35, y: 0.12, z: -10.6, rotY: 0.8, scale: 1.05 },
    { x: -5.3, y: 0.12, z: 5.3, rotY: 1.3, scale: 1.18 },
    { x: 5.3, y: 0.12, z: -5.3, rotY: 2.5, scale: 1.12 },
    { x: -12.0, y: 0.40, z: -1.9, rotY: 1.1, scale: 0.85 },
    { x: 12.0, y: 0.40, z: 1.9, rotY: 2.9, scale: 0.85 },
  ]
  const leafTransforms = Array.from({ length: 32 }, (_, idx) => {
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

  const contactShadow = mergeGeometries(shadowParts, false)
  for (const part of shadowParts) part.dispose()

  void courtyardObstacles

  return {
    sandstone: applyCourtyardLighting(sandstone.finish()),
    flagstone: applyCourtyardLighting(flagstone.finish()),
    ornament: applyCourtyardLighting(ornament.finish()),
    distant: applyCourtyardLighting(distant.finish()),
    concrete: concrete.finish(),
    hardware: hardware.finish(),
    glow: glow.finish(),
    foliage: foliage.finish(),
    contactShadow,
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
