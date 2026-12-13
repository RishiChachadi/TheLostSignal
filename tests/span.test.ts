import { it, expect } from 'vitest'
import { Camera, Vector3 } from 'three'
import { railway } from '../src/game/worlds/anomaly/stationLayout'
import { crossingSpawn, endZ, terraces } from '../src/game/worlds/anomaly/span'
import { ViewFrame } from '../src/game/worlds/anomaly/gravity'
import { collision, street } from '../src/game/worlds/anomaly/layout'
import { stepPlayer, createPlayerMotion } from '../src/game/core/player'
import { canStand3D } from '../src/game/core/collision'

it('carries the station normal through both convex bends without seam jumps', () => {
  for (let z = -200; z > endZ; z -= 0.13) {
    const { up, forward, gravity } = railway.frame(z)
    const diff = railway
      .point(0, 0, z - 0.001)
      .sub(railway.point(0, 0, z + 0.001))
      .normalize()
    if (
      diff.distanceTo(forward) > 0.0001 ||
      Math.abs(gravity.dot(up) + 1) > 1e-6 ||
      railway
        .point(0, 1, z)
        .sub(railway.point(0, 0, z))
        .distanceTo(up) > 0.0001
    )
      throw Error(String(z))
  }
  for (const [z, dir] of [
    [-243, new Vector3(0, 0, 1)],
    [-360, new Vector3(0, 1, 0)],
    [-477, new Vector3(0, 0, -1)],
  ] as const)
    expect(railway.velocity(z, 0, 3.2, 0).distanceTo(dir.clone().multiplyScalar(3.2))).toBeLessThan(0.00001)
})
it.each([10, 60])(
  'walks, jumps and returns at %i Hz',
  (hz) => {
    const p = { ...crossingSpawn },
      m = createPlayerMotion(p),
      view = new ViewFrame(),
      camera = new Camera()
    for (const sign of [1, -1]) {
      for (let i = 0; i < 115 * hz; i++) {
        const prev = camera.quaternion.clone()
        stepPlayer(p, m, 0, sign, i % hz === 0, 1 / hz, collision, street.movement, crossingSpawn)
        view.place(camera, railway, p, m.y + 1.7, 1 / hz, false)
        if ((i && camera.quaternion.angleTo(prev) > 0.03) || m.y < 0 || m.y > 0.523)
          throw Error('discontinuity ' + p.z)
      }
      if (sign === 1) expect(p.z).toBeCloseTo(-502.05, 1)
      else expect(p.z).toBeGreaterThan(-205)
    }
  },
  15000,
)
it('guards overlooks and supports the through lane', () => {
  for (const [a, b, l, r] of terraces)
    for (let i = a + 0.5; i < Math.min(b, -endZ - 1); i += 0.5) {
      const valid = (x: number) => canStand3D(x, 0.5, -i, collision, 1.8, 0.24, false)
      if (!valid(0) || valid(l + 0.1) || valid(r - 0.1)) throw Error(String(i))
    }
})
