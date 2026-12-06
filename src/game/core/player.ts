import { moveWithCollisions } from './collision'
import { getFloors, getObstacles, spawn } from '../worlds/receiver/layout'

export type Player = typeof spawn
export const createPlayer = (): Player => ({ ...spawn })
export const resetPlayer = (player: Player) => Object.assign(player, spawn)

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
