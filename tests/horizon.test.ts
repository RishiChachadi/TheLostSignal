import { expect, it } from 'vitest'
import { canStand3D } from '../src/game/core/collision'
import { createPlayerMotion, stepPlayer } from '../src/game/core/player'
import { arrival, collision } from '../src/game/worlds/singularity/layout'
import { dialX, eastDoor, endX, hallZ, length, walk, width } from '../src/game/worlds/singularity/horizon'

it('walks from the observatory to the aperture and back on foot at 10 Hz', () => {
  const p = { ...arrival, x: 8, z: eastDoor }
  const motion = createPlayerMotion(p)
  const path = Array.from({ length: 55 }, (_, i) => walk(i * length / 54))
  path.push([dialX+4,0,hallZ], [dialX,0,hallZ+3.5], [endX+1,0,hallZ])
  for (const [x,,z] of [...path, ...path.reverse(), [8,0,eastDoor]]) {
    p.yaw = Math.atan2(p.x-x,p.z-z)
    for (let t = Math.hypot(x-p.x,z-p.z)/2.6; t>0; t-=.1)
      stepPlayer(p,motion,0,1,false,Math.min(.1,t),collision)
    expect(p.x).toBeCloseTo(x,5)
    expect(p.z).toBeCloseTo(z,5)
    expect(motion.grounded).toBe(true)
  }
})

it('guards both rails and the widening bays even during a jump', () => {
  for (let s=0;s<length;s+=.15) for (const side of [-1,1]) {
    const [x,,z] = walk(s,side*width(s))
    expect(canStand3D(x,.8,z,collision)).toBe(false)
  }
})
