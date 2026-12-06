import { useEffect, useMemo } from 'react'
import { MeshLambertMaterial, MeshPhongMaterial, Object3D, Vector2 } from 'three'
import { Vista } from '../../rendering/Vista'
import type { Quality } from '../../state/settings'
import { buildRoom } from './buildRoom'
import { CathodeScreen } from './CathodeScreen'
import { ContactShadows } from './ContactShadows'
import { buildExterior } from './exterior'
import { makeConcreteMaps, makePropMap } from './materialMaps'

export function Receiver({ quality }: { quality: Quality }) {
  const room = useMemo(buildRoom, [])
  const exterior = useMemo(buildExterior, [])
  const concrete = useMemo(makeConcreteMaps, [])
  const wood = useMemo(() => makePropMap('wood'), [])
  const enamel = useMemo(() => makePropMap('enamel'), [])
  const fabric = useMemo(() => makePropMap('fabric'), [])
  const paving = useMemo(() => makePropMap('paving'), [])
  const castConcrete = useMemo(() => new MeshLambertMaterial({ vertexColors: true, map: concrete.albedo }), [concrete])
  const detailedConcrete = useMemo(() => new MeshPhongMaterial({
    vertexColors: true, map: concrete.albedo, normalMap: concrete.normal, normalScale: new Vector2(0.61, 0.56),
    specularMap: concrete.specular, specular: '#383d42', shininess: 17,
  }), [concrete])
  const lampTarget = useMemo(() => {
    const target = new Object3D()
    target.position.set(-4.90, 0.77, -0.59)
    return target
  }, [])
  useEffect(() => () => {
    for (const texture of [...Object.values(concrete), wood, enamel, fabric, paving]) texture.dispose()
    castConcrete.dispose()
    detailedConcrete.dispose()
    for (const geometry of [...Object.values(room), exterior.concrete, exterior.distant, exterior.cables, ...exterior.staircase]) {
      geometry.dispose()
    }
  }, [room, exterior, concrete, castConcrete, detailedConcrete, wood, enamel, fabric, paving])
  return (
    <>
      <fog attach="fog" args={['#576c7b', 19, 128]} />
      <hemisphereLight args={['#d1dfe7', '#89969a', 1.44]} />
      <directionalLight color="#caddea" intensity={1.34} position={[11, 18, 7]} />
      <primitive object={lampTarget} />
      <spotLight color="#ffd09a" intensity={16.1} distance={3.5} decay={2} angle={0.88}
        penumbra={0.75} position={[-4.879, 1.475, -0.105]} target={lampTarget} />
      <Vista />
      <mesh geometry={room.masonry} material={quality === 'low' ? castConcrete : detailedConcrete} />
      <mesh geometry={room.paving}>
        <meshLambertMaterial vertexColors map={paving} />
      </mesh>
      {[exterior.concrete, exterior.distant, ...exterior.staircase].map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} material={castConcrete} />
      ))}
      <mesh geometry={room.wood}>
        <meshLambertMaterial vertexColors map={wood} />
      </mesh>
      <mesh geometry={room.fabric}>
        <meshLambertMaterial vertexColors map={fabric} />
      </mesh>
      <mesh geometry={room.props}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room.metal}>
        <meshPhongMaterial vertexColors map={enamel} shininess={24} specular="#403d36" />
      </mesh>
      <mesh geometry={room.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={exterior.cables}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <CathodeScreen />
      <ContactShadows refined={quality === 'high'} />
    </>
  )
}
