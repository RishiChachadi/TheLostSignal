import { useEffect, useMemo } from 'react'
import { DoubleSide, MeshLambertMaterial } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import { band } from './kit'
import { arches, bearing, eastDoor, hallZ, length, shell, vestibule, walk, width } from './horizon'

function blockout() {
  const stone = new StaticGeometry()
  for (const [p, size] of [...shell, ...vestibule]) stone.box(p, size, '#c2bdb3')
  stone.box([13.7, -.2, eastDoor], [4.6, .4, 3.45], '#ddd7c8')
  stone.box([13.7, 3.29, eastDoor], [4.6, .3, 3.62], '#ddd7c8')
  stone.box([-3, -.25, hallZ], [40, .5, 24], '#dbd9cf')
  band(stone, (u,v,w) => walk(length*u, width(length*u)*(v*2-1), -.5*w), 162, '#d2d2c4')
  for (const side of [-1,1]) band(stone, (u,v,w) =>
    walk(length*u, side*(width(length*u)-v*.09), 1+w*.07),162,'#b19a69')
  for (const s of arches) band(stone,(u,v,w) => {
    const a = u * 2 * Math.PI
    const [x,,z] = walk(s, (6+v*.46)*Math.cos(a))
    return [x+w*.5*Math.cos(bearing(s)),5+(6+v*.46)*Math.sin(a),z-w*.5*Math.sin(bearing(s))]
  }, 48, '#efebe1')
  return { geometry: stone.finish(), material: new MeshLambertMaterial({vertexColors:true,side:DoubleSide}) }
}

export function Horizon() {
  const {geometry,material} = useMemo(blockout, [])
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry,material])
  return <mesh geometry={geometry} material={material} dispose={null}/>
}
