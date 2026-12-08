import type { BufferGeometry } from 'three'

// The stationary lightwell is evaluated once on the structural vertices.
export function bakeLightwell(geometry: BufferGeometry, surface: 'paving' | 'pier' | 'stair' | 'distant') {
  const positions = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const pool = Math.exp(-(((x - 0.65) / 3.7) ** 2 + ((z + 3.45) / 2.2) ** 2))
    const upper = Math.max(0, Math.min(1, (y + 6) / 31))
    const aperture = Math.exp(-(((x - 12) / 12) ** 2 + ((z + 13.4) / 9.5) ** 2))
    if (surface === 'distant') {
      // Deep chasm monoliths fade darker below and catch cool high-altitude planetary scatter above.
      const elevation = Math.max(0, Math.min(1, (y + 38) / 76))
      const depthShade = 0.66 + elevation * 0.44
      const coolShift = 0.08 + (1 - elevation) * 0.06
      colors.setXYZ(i, colors.getX(i) * depthShade, colors.getY(i) * (depthShade + 0.02),
        colors.getZ(i) * (depthShade + coolShift))
      continue
    }
    const exposure = surface === 'paving'
      ? 0.96 + pool * 0.45
      : surface === 'stair'
        ? 1.10 + aperture * (0.22 + upper * 0.49)
        : 0.86 + aperture * (0.20 + upper * 0.62)
    colors.setXYZ(i, colors.getX(i) * exposure, colors.getY(i) * exposure,
      colors.getZ(i) * (exposure + (surface === 'paving' ? pool : aperture * upper) * 0.065))
  }
  return geometry
}

// Evaluate stationary bounce and occlusion on the room batches. Inward-facing
// normals keep each light pool on its visible receiver surfaces.
export function bakeRoomLighting(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const colors = geometry.getAttribute('color')
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const nx = normals.getX(i)
    const ny = normals.getY(i)
    const nz = normals.getZ(i)
    const mottling = 0.042 * Math.sin(x * 1.08 + z * 0.62) * Math.cos(y * 1.17 - z * 0.8)
    let shade = 1 + mottling
    let warm = 0
    let teal = 0
    let ceilingBounce = 0
    if (z < 4.12) {
      const underCanopy = Math.min(1, Math.max(0, (0.6 - x) / 3.6))
      shade -= underCanopy * (0.13 + Math.max(0, -ny) * 0.19)
      // Subtle lower-slab dampness and parapet coping patina matching weathered brutalist concrete.
      const baseSeam = Math.max(0, 1 - y / 0.42) * (1 - Math.abs(ny))
      const parapetWear = y > 0.55 && y < 0.96 && (z < -4.0 || x > 5.5)
        ? 0.065 * Math.max(0, Math.sin(x * 2.1 + z * 1.9)) : 0
      shade -= baseSeam * 0.065 + parapetWear
      warm = 0.96 * Math.exp(-(((x + 5.2) / 1.58) ** 2 + ((y - 1.12) / 1.43) ** 2 + ((z + 0.78) / 1.62) ** 2))
        * Math.max(0, nx + ny * 0.55)
      const soffit = Math.max(0, -ny) * Math.max(0, 1 - Math.abs(y - 3.75) * 2.7)
      ceilingBounce = 2.4 * soffit * Math.exp(-(((x + 4.66) / 2.2) ** 2 + ((z + 0.5) / 2.95) ** 2))
      teal = 0.19 * Math.exp(-(((x - 0.8) / 4.0) ** 2 + ((z + 4.2) / 2.6) ** 2))
        * Math.max(0, ny - nz * 0.5)
    }
    if (z > 3.8 && z < 4.56 && nz < -0.3) {
      const nearLeftJamb = Math.exp(-(((x - 2.13) / 0.67) ** 2))
      const nearRightJamb = Math.exp(-(((x - 4.36) / 0.67) ** 2))
      warm += 0.58 * (nearLeftJamb + nearRightJamb) * Math.max(0, -nz)
    }
    if (z > 4.62) {
      shade *= 0.72
      const inward = Math.max(0, nx * Math.sign(3.25 - x), ny * 0.75, -ny * 0.22, -nz * 0.45)
      teal = 1.06 * Math.exp(-(((z - 9.35) / 2.0) ** 2 + ((y - 1.47) / 1.92) ** 2)) * inward
    }
    colors.setXYZ(i, colors.getX(i) * (shade + warm * 1.22 + teal * 0.13 + ceilingBounce * 2.05),
      colors.getY(i) * (shade + warm * 0.31 + teal * 1.07 + ceilingBounce * 0.64),
      colors.getZ(i) * (shade - warm * 0.14 + teal * 0.91 + ceilingBounce * 0.19))
  }
  return geometry
}
