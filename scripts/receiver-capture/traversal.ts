import { createPlayer, walk } from '../../src/game/core/player'
import { EYE_HEIGHT, type Triplet } from '../../src/game/worlds/receiver/layout'

const route: { x: number; z: number; lookAt: Triplet }[] = [
  { x: -3.5, z: 3.47, lookAt: [-3.7, 1.58, 2.95] },
  { x: -2.57, z: 3.47, lookAt: [-2.57, 1.58, -2] },
  { x: -2.57, z: -1.91, lookAt: [-4.9, 1.22, -1.28] },
  { x: 3.73, z: -2.43, lookAt: [9.1, 4.1, -16.3] },
  { x: 3.80, z: 2.73, lookAt: [3.25, 1.28, 4.3] },
  { x: 0.04, z: 2.73, lookAt: [-0.22, 1.23, 3.88] },
  { x: 3.82, z: 2.73, lookAt: [4.4, 1.5, -2.0] },
  { x: 3.82, z: -2.62, lookAt: [10.0, 4.6, -9.0] },
  { x: 0.20, z: -3.80, lookAt: [-10, 24, -227] },
  { x: -2.66, z: -2.60, lookAt: [-4.88, 1.1, -1.39] },
  { x: -2.66, z: 3.45, lookAt: [-5.5, 1.5, 3.44] },
  { x: -7.36, z: 3.45, lookAt: [-8.6, 1.51, 3.47] },
]

export function createTraversal() {
  const player = createPlayer()
  let index = 0
  let laps = 0
  let metres = 0

  return {
    player,
    step(delta: number) {
      const waypoint = route[index]
      const dx = waypoint.x - player.x
      const dz = waypoint.z - player.z
      const distance = Math.hypot(dx, dz)
      if (distance < 0.13) {
        index = (index + 1) % route.length
        if (!index) laps++
        return
      }
      const [x, y, z] = waypoint.lookAt
      const yaw = Math.atan2(player.x - x, player.z - z)
      const pitch = Math.atan2(y - EYE_HEIGHT, Math.hypot(x - player.x, z - player.z))
      const change = 1 - Math.exp(-2.1 * delta)
      const angle = yaw - player.yaw
      player.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * change
      player.pitch += (pitch - player.pitch) * change

      const cos = Math.cos(player.yaw)
      const sin = Math.sin(player.yaw)
      const oldX = player.x
      const oldZ = player.z
      walk(player, (dx * cos - dz * sin) / distance, (-dx * sin - dz * cos) / distance, delta)
      metres += Math.hypot(player.x - oldX, player.z - oldZ)
    },
    result() { return { metres, laps, waypoint: index } },
  }
}
