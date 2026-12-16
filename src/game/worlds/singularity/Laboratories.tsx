import type { FinalExperiment } from './finalExperiment'
import { hallX, hallZ } from './horizon'
import { Horizon } from './Horizon'
import { suspension } from './suspension'
import { opticalBench } from './bench'
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box3, Frustum, Matrix4, Vector3, type Group } from 'three'
import type { Quality } from '../../state/settings'
import { inside, openRooms, type Instruments, type Room } from './labs'
import { chamber } from './chamber'
import { orrery } from './orrery'
import { Observatory, Lighting } from './Observatory'

function aperture(x: number, z: number) {
  return new Box3(new Vector3(x - .35, 0, z - 1.63), new Vector3(x + .35, 3.3, z + 1.63))
}

// The return bend can see the north window and side wall even when the east door is out of frame.
const observatory = new Box3(new Vector3(-12, -1, -19), new Vector3(12, 16, 24))

function build(r: Room, quality: Quality, instruments: Instruments) {
  const shop = chamber(r, quality)
  if (r.id === 'relativity') orrery(shop, instruments.relativity)
  if (r.id === 'quantum') opticalBench(shop, instruments.quantum)
  if (r.id === 'chaos') suspension(shop, instruments.chaos)
  shop.finish()
  shop.updates.forEach(update => update(1))
  return { ...shop, r, door: aperture(-10.9, r.door), inner: aperture(-14.35, r.door) }
}

export const Laboratories = memo(function Laboratories({ quality, instruments, running, final, reduced }: {
  quality: Quality, instruments: Instruments, running: boolean, final: FinalExperiment, reduced: boolean
}) {
  const hall = useRef<Group>(null)
  const labs = useMemo(() => openRooms.map(r => build(r, quality, instruments)), [quality, instruments])
  const view = useMemo(() => ({ frustum: new Frustum(), matrix: new Matrix4() }), [])
  useEffect(() => () => labs.forEach(l => l.dispose()), [labs])
  const skip = useRef(true)
  useFrame(({ camera }, dt) => {
    camera.updateMatrixWorld()
    const { frustum, matrix } = view
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const { x, z } = camera.position
    const inSanctuary = x < hallX - .7 && Math.abs(z - hallZ) < 12
    hall.current!.visible = !inSanctuary && x > -14.6 && (x < 16 || frustum.intersectsBox(observatory))
    for (const { root, r, door, inner, updates } of labs) {
      const here = inside(r, x, z)
      if (here && frustum.intersectsBox(inner)) hall.current!.visible = true
      root.visible = here || (x < 16 && x >= -10.65 && frustum.intersectsBox(door) && frustum.intersectsBox(inner)
        && Math.abs(z - r.door) < 2 + (x + 10.65) * 1.12)
      if (running && here && !skip.current) {
        instruments[r.id].advance(dt)
        updates.forEach(update => update(dt))
      }
    }
    skip.current = !running
  })
  return <>
    <Lighting />
    <Horizon quality={quality} final={final} reduced={reduced} />
    <group ref={hall}><Observatory quality={quality} /></group>
    {labs.map(({ root, r }) => <primitive key={r.id} object={root} />)}
  </>
})
