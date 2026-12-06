export interface Position {
  x: number
  z: number
}

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const PLAYER_RADIUS = 0.27

/** Cover the whole player footprint, including joins between adjacent floor slabs. */
function coveredByFloor(footprint: Bounds, floor: readonly Bounds[]) {
  let uncovered = [footprint]
  for (const slab of floor) {
    uncovered = uncovered.flatMap((area) => {
      const minX = Math.max(area.minX, slab.minX)
      const maxX = Math.min(area.maxX, slab.maxX)
      const minZ = Math.max(area.minZ, slab.minZ)
      const maxZ = Math.min(area.maxZ, slab.maxZ)
      if (minX >= maxX || minZ >= maxZ) return [area]
      return [
        { ...area, maxX: minX },
        { ...area, minX: maxX },
        { minX, maxX, minZ: area.minZ, maxZ: minZ },
        { minX, maxX, minZ: maxZ, maxZ: area.maxZ },
      ].filter((part) => part.minX < part.maxX && part.minZ < part.maxZ)
    })
    if (!uncovered.length) return true
  }
  return false
}

export function canStand(position: Position, floor: readonly Bounds[], obstacles: readonly Bounds[]) {
  const footprint = {
    minX: position.x - PLAYER_RADIUS, maxX: position.x + PLAYER_RADIUS,
    minZ: position.z - PLAYER_RADIUS, maxZ: position.z + PLAYER_RADIUS,
  }
  return !obstacles.some((box) =>
    footprint.maxX > box.minX && footprint.minX < box.maxX &&
    footprint.maxZ > box.minZ && footprint.minZ < box.maxZ,
  ) && coveredByFloor(footprint, floor)
}

export function moveWithCollisions(
  position: Position, dx: number, dz: number,
  floor: readonly Bounds[], obstacles: readonly Bounds[],
) {
  // Substeps keep stalled frames from skipping thin walls. Solve each axis to slide along surfaces.
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.12))
  for (let step = 0; step < steps; step++) {
    const x = position.x + dx / steps
    const z = position.z + dz / steps
    if (canStand({ x, z: position.z }, floor, obstacles)) position.x = x
    if (canStand({ x: position.x, z }, floor, obstacles)) position.z = z
  }
}
