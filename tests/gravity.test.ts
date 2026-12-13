import { expect, it } from 'vitest'
import { Camera, Vector3 } from 'three'
import { lab, labSpawn, labWorld } from '../src/game/worlds/anomaly/GravityLab'
import { ViewFrame } from '../src/game/worlds/anomaly/gravity'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { canStand3D } from '../src/game/core/collision'
import { DEFAULT_MOVEMENT_CONFIG as config } from '../src/game/worlds/registry'

it('constructs unit normal, gravity and tangent matching the surface derivative', () => {
  for (const z of [0, lab.start, -4, -8, lab.end, -16]) {
    const { up, right, forward, gravity } = lab.frame(z)
    const tangent = lab
      .point(0, 0, z - 0.0001)
      .sub(lab.point(0, 0, z + 0.0001))
      .normalize()
    expect(tangent.distanceTo(forward)).toBeLessThan(0.00001)
    expect(up.clone().cross(right).distanceTo(forward)).toBeLessThan(1e-8)
    expect(gravity.length()).toBeCloseTo(1)
    expect(gravity.dot(up)).toBeCloseTo(-1)
    expect(lab.velocity(z, 1, 3, 2).lengthSq()).toBeCloseTo(14)
    expect(
      lab
        .point(0, 1, z)
        .sub(lab.point(0, 0, z))
        .distanceTo(up),
    ).toBeLessThan(1e-8)
  }
  expect(lab.velocity(-15, 0, 3.2, 0).z).toBeCloseTo(3.2)
  expect(lab.velocity(-15, 0, 0, 2.6).y).toBeCloseTo(2.6)
})
it.each([10, 15, 30, 60, 120])('traverses repeatedly with oblique analog input and jumps at %i Hz', (hz) => {
  const p = { ...labSpawn },
    m = createPlayerMotion(p),
    camera = new Camera(),
    view = new ViewFrame()
  for (const speed of [1, 0.53])
    for (const sign of [1, -1]) {
      p.yaw = sign * 0.32
      for (let i = 0; i < Math.ceil((16 * hz) / (speed * 2.6)); i++) {
        const old = camera.quaternion.clone()
        stepPlayer(
          p,
          m,
          sign * speed * Math.sin(p.yaw),
          sign * speed * Math.cos(p.yaw),
          i % hz === 0,
          1 / hz,
          labWorld,
          config,
          labSpawn,
        )
        if (!canStand3D(p.x, m.y, p.z, labWorld, 1.8, 0.24, m.grounded)) throw Error('embedded')
        view.place(camera, lab, p, m.y + 1.7, 1 / hz, false)
        if (i > 0 && old.angleTo(camera.quaternion) > 0.08) throw Error('discontinuous view')
      }
      expect(p.z).toBeCloseTo(sign === 1 ? -16 : 0, 0)
      expect(p.x).toBeCloseTo(0)
    }
  view.place(camera, lab, labSpawn, 1.7, 0.016, true)
  expect(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).x).toBeCloseTo(1)
})
it('clamps the crown, blocks both edges and recovers an invalid pose', () => {
  const p = { ...labSpawn, z: -16 },
    m = createPlayerMotion(p)
  let peak = 0
  for (let i = 0; i < 12; i++) {
    stepPlayer(p, m, 0, 0, i === 0, 1 / 60, labWorld, config, labSpawn)
    peak = Math.max(peak, m.y)
  }
  expect(peak).toBeCloseTo(0.25)
  for (const dir of [1, -1]) {
    for (let i = 0; i < 60; i++) stepPlayer(p, m, dir, 0, false, 0.1, labWorld, config, labSpawn)
    expect(dir * p.x).toBeCloseTo(1.68, 1)
  }
  p.z = NaN
  stepPlayer(p, m, 0, 0, false, 0.1, labWorld, config, labSpawn)
  expect(p.z).toBe(-16)
  expect(m.grounded).toBe(true)
})
