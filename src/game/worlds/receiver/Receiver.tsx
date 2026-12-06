import { useEffect, useMemo } from 'react'
import { MeshLambertMaterial, MeshPhongMaterial, Object3D, Vector2 } from 'three'
import { Vista } from '../../rendering/Vista'
import type { Quality } from '../../state/settings'
import { buildRoom } from './buildRoom'
import { CanyonHaze } from './CanyonHaze'
import { InstrumentFace } from './InstrumentFace'
import type { Instrument } from '../../../ui/useInstrument'
import { ContactShadows } from './ContactShadows'
import { buildExterior } from './exterior'
import { makeConcreteMaps, makePropMap } from './materialMaps'

export function Receiver({ quality, active, instrument }: { quality: Quality; active?: boolean; instrument?: Instrument }) {
  const high = quality === 'high'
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
    target.position.set(-4.79, 0.79, -0.62)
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
      <fogExp2 attach="fog" args={['#698496', quality === 'low' ? 0.0149 : 0.0163]} />
      <hemisphereLight args={['#c8d3dc', '#9a9186', 1.28]} />
      <directionalLight color="#c6dfef" intensity={2.07} position={[9, 21, 2]} />
      <primitive object={lampTarget} />
      <spotLight color="#ffd5a1" intensity={15.8} distance={3.5} decay={2} angle={0.80}
        penumbra={0.80} position={[-4.879, 1.475, -0.105]} target={lampTarget}
        castShadow={high} shadow-mapSize-width={512} shadow-mapSize-height={512}
        shadow-camera-near={0.12} shadow-camera-far={3.4} shadow-normalBias={0.012} />
      <Vista />
      {quality !== 'low' && <CanyonHaze />}
      <mesh geometry={room.masonry} material={quality === 'low' ? castConcrete : detailedConcrete} />
      <mesh geometry={room.paving} receiveShadow={high}>
        <meshLambertMaterial vertexColors map={paving} />
      </mesh>
      {[exterior.concrete, exterior.distant, ...exterior.staircase].map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} material={castConcrete} />
      ))}
      <mesh geometry={room.wood} castShadow={high} receiveShadow={high}>
        <meshLambertMaterial vertexColors map={wood} />
      </mesh>
      <mesh geometry={room.fabric} castShadow={high} receiveShadow={high}>
        <meshLambertMaterial vertexColors map={fabric} />
      </mesh>
      <mesh geometry={room.props} castShadow={high} receiveShadow={high}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room.metal} castShadow={high} receiveShadow={high}>
        <meshPhongMaterial vertexColors map={enamel} shininess={24} specular="#403d36" />
      </mesh>
      <mesh geometry={room.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={exterior.cables}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <InstrumentFace active={active} instrument={instrument} />
      <ContactShadows refined={high} />
    </>
  )
}
