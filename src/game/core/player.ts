import {
  canStand3D, ceilingClearanceY, moveHorizontal3D, moveWithCollisions, supportFloorY, type CollisionWorld,
} from './collision'
import { DEFAULT_MOVEMENT_CONFIG } from '../worlds/registry'
import type { MovementConfig, SpawnPoint } from '../worlds/types'
import { getFloors, getObstacles, spawn } from '../worlds/receiver/layout'

export interface Player {
  x: number
  z: number
  yaw: number
  pitch: number
  y?: number
}

export interface PlayerMotion {
  y: number
  vy: number
  grounded: boolean
  safePose: {
    x: number
    y: number
    z: number
    yaw: number
    pitch: number
  }
}

export const createPlayer = (): Player => ({ ...spawn })

export const resetPlayer = (player: Player, target: SpawnPoint | typeof spawn = spawn) => {
  player.x = target.x
  player.z = target.z
  player.yaw = target.yaw
  player.pitch = target.pitch
  if ('y' in target && typeof target.y === 'number') player.y = target.y
  else delete player.y
}

export function createPlayerMotion(target: SpawnPoint | typeof spawn = spawn): PlayerMotion {
  const y = 'y' in target && typeof target.y === 'number' ? target.y : 0
  return {
    y,
    vy: 0,
    grounded: true,
    safePose: { x: target.x, y, z: target.z, yaw: target.yaw, pitch: target.pitch },
  }
}

export function resetPlayerMotion(motion: PlayerMotion, target: SpawnPoint | typeof spawn = spawn) {
  const y = 'y' in target && typeof target.y === 'number' ? target.y : 0
  motion.y = y
  motion.vy = 0
  motion.grounded = true
  motion.safePose = { x: target.x, y, z: target.z, yaw: target.yaw, pitch: target.pitch }
}

export function look(player: Player, dx: number, dy: number, sensitivity: number) {
  const scale = 0.0024 * sensitivity
  player.yaw = (player.yaw - dx * scale) % (Math.PI * 2)
  player.pitch = Math.max(-1.48, Math.min(1.48, player.pitch - dy * scale))
}

export function walk(player: Player, strafe: number, forward: number, seconds: number, doorOpen = false) {
  const length = Math.max(1, Math.hypot(strafe, forward))
  const distance = 2.6 * Math.min(0.08, Math.max(0, seconds)) / length
  if (!distance || (!strafe && !forward)) return
  const sin = Math.sin(player.yaw)
  const cos = Math.cos(player.yaw)
  moveWithCollisions(player, (strafe * cos - forward * sin) * distance,
    (-strafe * sin - forward * cos) * distance, getFloors(doorOpen), getObstacles(doorOpen))
}

function gravityDownAcceleration(config: MovementConfig) {
  const { magnitude, direction } = config.gravity
  if (!Number.isFinite(magnitude) || magnitude <= 0) return 9.81
  // M08 handles vertical gravity aligned with world -Y; directional gravity is reserved for M11.
  const downComponent = -direction[1]
  return magnitude * (downComponent > 0.01 ? downComponent : 1)
}

export function stepPlayer(
  player: Player,
  motion: PlayerMotion,
  strafe: number,
  forward: number,
  jumpRequested: boolean,
  seconds: number,
  world: CollisionWorld,
  config: MovementConfig = DEFAULT_MOVEMENT_CONFIG,
  fallbackSpawn: SpawnPoint = { id: 'entry', x: spawn.x, y: 0, z: spawn.z, yaw: spawn.yaw, pitch: spawn.pitch },
) {
  if (
    !Number.isFinite(player.x) || !Number.isFinite(player.z) ||
    !Number.isFinite(motion.y) || !Number.isFinite(motion.vy)
  ) {
    recoverSafePose(player, motion, world, config, fallbackSpawn)
    return
  }

  const dt = Math.min(0.12, Math.max(0, seconds))
  if (jumpRequested && motion.grounded) {
    motion.vy = config.jumpVelocity
    motion.grounded = false
  }
  if (dt === 0) return

  const length = Math.max(1, Math.hypot(strafe, forward))
  const hasMove = strafe !== 0 || forward !== 0
  const sin = Math.sin(player.yaw)
  const cos = Math.cos(player.yaw)
  const totalDx = hasMove ? ((strafe * cos - forward * sin) * config.walkSpeed * dt) / length : 0
  const totalDz = hasMove ? ((-strafe * sin - forward * cos) * config.walkSpeed * dt) / length : 0

  const gravity = gravityDownAcceleration(config)
  const subSteps = Math.max(1, Math.ceil(dt / (1 / 60)))
  const subDt = dt / subSteps

  for (let step = 0; step < subSteps; step++) {
    if (totalDx !== 0 || totalDz !== 0) {
      moveHorizontal3D(
        player, motion.y, totalDx / subSteps, totalDz / subSteps,
        world, config.playerHeight, config.stepHeight, motion.grounded,
      )
    }

    const prevY = motion.y
    let nextVy = motion.vy - gravity * subDt
    let nextY = prevY + 0.5 * (motion.vy + nextVy) * subDt

    if (nextVy > 0 || nextY > prevY) {
      const ceilingY = ceilingClearanceY(
        player.x, player.z, prevY, config.playerHeight, world.ceilings ?? [], world.floors,
      )
      if (ceilingY !== null && nextY + config.playerHeight > ceilingY) {
        nextY = Math.max(prevY, ceilingY - config.playerHeight)
        nextVy = Math.min(0, nextVy)
      }
    }

    const groundY = supportFloorY(
      player.x, player.z, Math.max(prevY, nextY), world.floors, config.stepHeight, motion.grounded,
    )

    if (groundY !== null && nextVy <= 0) {
      if (motion.grounded && prevY - groundY <= 0.05) {
        // Walking flat or stepping cleanly up/down a small bevel without leaving ground.
        nextY = groundY
        nextVy = 0
        motion.grounded = true
      } else if (nextY <= groundY + 0.002 && prevY >= groundY - 0.05) {
        // Land on the floor crossed during descent.
        nextY = groundY
        nextVy = 0
        motion.grounded = true
      } else if (nextY > groundY) {
        motion.grounded = false
      }
    } else {
      motion.grounded = false
    }

    motion.y = nextY
    motion.vy = nextVy
  }

  if (
    motion.y < config.minSafeY ||
    !canStand3D(player.x, motion.y, player.z, world, config.playerHeight, config.stepHeight, motion.grounded)
  ) {
    recoverSafePose(player, motion, world, config, fallbackSpawn)
    return
  }

  if (motion.grounded) {
    motion.safePose = {
      x: player.x,
      y: motion.y,
      z: player.z,
      yaw: player.yaw,
      pitch: player.pitch,
    }
  }
}

function recoverSafePose(
  player: Player,
  motion: PlayerMotion,
  world: CollisionWorld,
  config: MovementConfig,
  fallbackSpawn: SpawnPoint,
) {
  const candidates = [motion.safePose, fallbackSpawn]
  for (const candidate of candidates) {
    if (canStand3D(candidate.x, candidate.y, candidate.z, world, config.playerHeight, config.stepHeight, true)) {
      player.x = candidate.x
      player.z = candidate.z
      player.yaw = candidate.yaw
      player.pitch = candidate.pitch
      motion.y = candidate.y
      motion.vy = 0
      motion.grounded = true
      motion.safePose = { ...candidate }
      return
    }
  }
  resetPlayer(player, fallbackSpawn)
  resetPlayerMotion(motion, fallbackSpawn)
}
