import { Float32BufferAttribute, type BufferGeometry } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import { surfaceProjection } from '../receiver/receiverMaterials'
import { centralPlinthMarker, courtyardFloors, courtyardWalls } from './layout'

function tintSandstoneGradient(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color') as Float32BufferAttribute | undefined
  if (!colors) return geometry
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const warmth = Math.min(1.06, Math.max(0.76, 0.84 + y * 0.065))
    colors.setXYZ(
      i,
      Math.min(1, colors.getX(i) * warmth),
      Math.min(1, colors.getY(i) * (warmth * 0.99)),
      Math.min(1, colors.getZ(i) * (0.94 + y * 0.03)),
    )
  }
  colors.needsUpdate = true
  return geometry
}

export function buildCourtyard() {
  const sandstone = new StaticGeometry(surfaceProjection.cast)
  const paving = new StaticGeometry(surfaceProjection.paving)
  const accents = new StaticGeometry()
  const glow = new StaticGeometry()

  // Lower courtyard floor and shallow water rim.
  const base = courtyardFloors[0]
  paving.box(
    [(base.minX + base.maxX) / 2, -0.2, (base.minZ + base.maxZ) / 2],
    [base.maxX - base.minX, 0.4, base.maxZ - base.minZ],
    '#8e7d67',
  )

  // Stepped terraces, stairs, central plinth, and east meditation deck.
  courtyardFloors.slice(1).forEach((slab, index) => {
    const topY = slab.topY ?? 0
    const minY = slab.minY ?? 0
    const height = Math.max(0.06, topY - minY)
    const tint = index % 2 === 0 ? '#c7ab88' : '#ba9c77'
    sandstone.chamferBox(
      [(slab.minX + slab.maxX) / 2, minY + height / 2, (slab.minZ + slab.maxZ) / 2],
      [slab.maxX - slab.minX, height, slab.maxZ - slab.minZ],
      0.025,
      tint,
    )
  })

  // Outer enclosure walls and carved columns.
  courtyardWalls.forEach(([center, size], index) => {
    const tint = index >= 6 ? '#cfB38d' : index === 5 ? '#354852' : '#bda07b'
    sandstone.chamferBox(center, size, 0.03, tint)
  })

  // West colonnade low lintel beam (visual match for courtyardCeilings[0]).
  sandstone.chamferBox([-6.45, 2.37, 0], [4.1, 0.58, 2.2], 0.03, '#b59772')
  // Support pilaster integrated into west perimeter wall under the lintel beam.
  sandstone.chamferBox([-8.65, 1.04, 0], [0.3, 2.08, 2.2], 0.025, '#a88a67')

  // Return portal frame header and illuminated teal seam echoing World 00's passage slot.
  sandstone.chamferBox([0, 2.975, -10.12], [2.6, 0.85, 0.55], 0.03, '#4c5e66')
  accents.chamferBox([0, 1.28, -10.22], [2.16, 2.54, 0.14], 0.02, '#283942')
  glow.box([0, 1.38, -10.14], [1.92, 0.04, 0.04], '#63b8b2')
  glow.box([-0.96, 1.38, -10.14], [0.04, 2.15, 0.04], '#63b8b2')
  glow.box([0.96, 1.38, -10.14], [0.04, 2.15, 0.04], '#63b8b2')

  // Carved sundial plinth centerpiece on central island.
  const [markerAt, markerSize] = centralPlinthMarker
  sandstone.chamferBox(markerAt, markerSize, 0.024, '#cfb592')
  accents.chamferBox([markerAt[0], markerAt[1] + 0.24, markerAt[2]], [0.46, 0.06, 0.46], 0.014, '#4e6f70')

  return {
    sandstone: tintSandstoneGradient(sandstone.finish()),
    paving: tintSandstoneGradient(paving.finish()),
    accents: accents.finish(),
    glow: glow.finish(),
  }
}
