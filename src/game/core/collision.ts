export interface Position {
  x: number
  z: number
  y?: number
}

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface FloorBounds extends Bounds {
  topY?: number
  minY?: number
}

export interface ObstacleBounds extends Bounds {
  minY?: number
  maxY?: number
}

export interface CeilingBounds extends Bounds {
  bottomY: number
  topY?: number
}

export interface CollisionWorld {
  floors: readonly FloorBounds[]
  obstacles: readonly ObstacleBounds[]
  ceilings?: readonly CeilingBounds[]
}

export const PLAYER_RADIUS = 0.27
export const DEFAULT_PLAYER_HEIGHT = 1.8
export const DEFAULT_STEP_HEIGHT = 0.24

function footprintAt(x: number, z: number): Bounds {
  return {
    minX: x - PLAYER_RADIUS,
    maxX: x + PLAYER_RADIUS,
    minZ: z - PLAYER_RADIUS,
    maxZ: z + PLAYER_RADIUS,
  }
}

function overlapsXZ(a: Bounds, b: Bounds) {
  return a.maxX > b.minX && a.minX < b.maxX && a.maxZ > b.minZ && a.minZ < b.maxZ
}

function overlapsVertical(aMin: number, aMax: number, bMin: number, bMax: number) {
  return aMax > bMin && aMin < bMax
}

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
  const footprint = footprintAt(position.x, position.z)
  return !obstacles.some((box) => overlapsXZ(footprint, box)) && coveredByFloor(footprint, floor)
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

export function supportFloorY(
  x: number,
  z: number,
  y: number,
  floors: readonly FloorBounds[],
  stepHeight = DEFAULT_STEP_HEIGHT,
  grounded = true,
): number | null {
  const footprint = footprintAt(x, z)
  const maxStep = grounded ? y + stepHeight : y + 0.02
  let best: number | null = null
  for (const slab of floors) {
    if (!overlapsXZ(footprint, slab)) continue
    const topY = slab.topY ?? 0
    if (topY <= maxStep && (best === null || topY > best)) {
      best = topY
    }
  }
  return best
}

export function ceilingClearanceY(
  x: number,
  z: number,
  y: number,
  playerHeight: number,
  ceilings: readonly CeilingBounds[],
  floors: readonly FloorBounds[] = [],
): number | null {
  const footprint = footprintAt(x, z)
  let lowest: number | null = null
  const headThreshold = y + playerHeight - 0.12
  for (const ceiling of ceilings) {
    if (!overlapsXZ(footprint, ceiling)) continue
    // Only stop upward jumps under ceilings whose soffit starts near or above current chest/head height.
    if (ceiling.bottomY >= headThreshold && (lowest === null || ceiling.bottomY < lowest)) {
      lowest = ceiling.bottomY
    }
  }
  for (const slab of floors) {
    if (typeof slab.minY !== 'number' || !Number.isFinite(slab.minY)) continue
    if (!overlapsXZ(footprint, slab)) continue
    if (slab.minY >= headThreshold && (lowest === null || slab.minY < lowest)) {
      lowest = slab.minY
    }
  }
  return lowest
}

export function canStand3D(
  x: number,
  y: number,
  z: number,
  world: CollisionWorld,
  playerHeight = DEFAULT_PLAYER_HEIGHT,
  stepHeight = DEFAULT_STEP_HEIGHT,
  grounded = true,
) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return false
  const footprint = footprintAt(x, z)
  const climbCap = y + (grounded ? stepHeight : 0.02)
  const bodyMinY = y + 0.01
  const bodyMaxY = y + playerHeight - 0.01

  for (const obstacle of world.obstacles) {
    if (!overlapsXZ(footprint, obstacle)) continue
    const minY = obstacle.minY ?? -Infinity
    const maxY = obstacle.maxY ?? Infinity
    if (overlapsVertical(bodyMinY, bodyMaxY, minY, maxY)) return false
  }

  for (const ceiling of world.ceilings ?? []) {
    if (!overlapsXZ(footprint, ceiling)) continue
    const topY = ceiling.topY ?? Infinity
    if (overlapsVertical(bodyMinY, bodyMaxY, ceiling.bottomY, topY)) return false
  }

  for (const slab of world.floors) {
    const topY = slab.topY ?? 0
    const minY = slab.minY ?? -Infinity
    if (topY > climbCap && overlapsVertical(bodyMinY, bodyMaxY, minY, topY) && overlapsXZ(footprint, slab)) {
      return false
    }
  }

  const walkable = world.floors.filter((slab) => (slab.topY ?? 0) <= climbCap)
  return coveredByFloor(footprint, walkable)
}

export function moveHorizontal3D(
  position: { x: number; z: number },
  y: number,
  dx: number,
  dz: number,
  world: CollisionWorld,
  playerHeight = DEFAULT_PLAYER_HEIGHT,
  stepHeight = DEFAULT_STEP_HEIGHT,
  grounded = true,
) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.12))
  for (let step = 0; step < steps; step++) {
    const nx = position.x + dx / steps
    const nz = position.z + dz / steps
    if (canStand3D(nx, y, position.z, world, playerHeight, stepHeight, grounded)) {
      position.x = nx
    }
    if (canStand3D(position.x, y, nz, world, playerHeight, stepHeight, grounded)) {
      position.z = nz
    }
  }
}
