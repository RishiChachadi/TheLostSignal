import { memo, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import type { Quality } from '../../state/settings'
import { eastDoor, hallX, hallZ } from './horizon'
import { exterior, sanctuaryShell } from './exterior'
import { masonry } from './masonry'
import { promenade } from './promenade'

const ramp = new Box3(new Vector3(hallX-.9,0,hallZ-3),new Vector3(hallX+.3,6,hallZ+3))

function build(quality:Quality) {
  const shop=masonry(quality)
  const bridge=promenade(shop)
  const envelope=exterior(shop)
  const shell=sanctuaryShell(shop)
  const frustum=new Frustum(), matrix=new Matrix4()
  const door=new Box3(new Vector3(10.5,0,eastDoor-1.62),new Vector3(16,3.3,eastDoor+1.62))
  return { bridge,envelope,shell,frustum,matrix,door,dispose:shop.dispose }
}
export const Horizon = memo(function Horizon({ quality }: {quality:Quality}) {
  const scene=useMemo(()=>build(quality),[quality])
  useEffect(()=>()=>scene.dispose(),[scene])
  const {bridge,envelope,shell,frustum,matrix,door}=scene
  useFrame(({camera})=>{
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const {x,z}=camera.position
    const inside=x<hallX-.7 && Math.abs(z-hallZ)<12
    const outside=x>11 || z < -24
    bridge.visible=inside ? frustum.intersectsBox(ramp) : outside || (z<14.4 && x>-14 &&
      (frustum.intersectsBox(door) || z<8))
    shell.visible=inside || bridge.visible
    envelope.visible=outside && !inside
  })
  return <>
    <primitive object={bridge}/>
    <primitive object={envelope}/>
    <primitive object={shell}/>
  </>
})
