import type { BufferGeometry } from 'three'

// The stationary lightwell is evaluated once on the structural vertices.
export function bakeLightwell(geometry: BufferGeometry, surface: 'paving' | 'pier' | 'stair') {
  const positions = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const pool = Math.exp(-(((x - 0.65) / 3.7) ** 2 + ((z + 3.45) / 2.2) ** 2))
    const upper = Math.max(0, Math.min(1, (y + 6) / 31))
    const aperture = Math.exp(-(((x - 12) / 12) ** 2 + ((z + 13.4) / 9.5) ** 2))
    const exposure = surface === 'paving'
      ? 0.96 + pool * 0.45
      : 0.86 + aperture * (0.20 + upper * (surface === 'stair' ? 0.36 : 0.62))
    colors.setXYZ(i, colors.getX(i) * exposure, colors.getY(i) * exposure,
      colors.getZ(i) * (exposure + (surface === 'paving' ? pool : aperture * upper) * 0.065))
  }
  return geometry
}
