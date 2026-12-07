import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshLambertMaterial, MeshPhongMaterial, Object3D, SpotLight, Vector2 } from 'three'
import { isAnomalyTransformed, type AnomalyState } from '../../anomalies/anomaly'
import { TRANSFORMED_STAIR_POSE } from '../../anomalies/visibility'
import { Vista } from '../../rendering/Vista'
import type { Quality } from '../../state/settings'
import { buildRoom } from './buildRoom'
import { CanyonHaze } from './CanyonHaze'
import { ExitDoor } from './ExitDoor'
import { InstrumentFace } from './InstrumentFace'
import type { Instrument } from '../../../ui/useInstrument'
import { ContactShadows } from './ContactShadows'
import { buildExterior } from './exterior'
import { makeConcreteMaps, makePropMap } from './materialMaps'

const lampIntensity = 21

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

export function Receiver({
  quality,
  active,
  instrument,
  onFocusControl,
  anomalyState = 'dormant',
  doorOpen = false,
  lampFluctuateId = 0,
}: {
  quality: Quality
  active?: boolean
  instrument?: Instrument
  onFocusControl?: (control: 'frequency' | 'gain') => void
  anomalyState?: AnomalyState
  doorOpen?: boolean
  lampFluctuateId?: number
}) {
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
    target.position.set(-4.98, 0.79, -0.63)
    return target
  }, [])
  const lampLight = useRef<SpotLight>(null)
  const lampEvent = useRef({ id: 0, elapsed: 99 })

  useEffect(() => {
    if (lampFluctuateId > 0 && lampFluctuateId !== lampEvent.current.id) {
      lampEvent.current = { id: lampFluctuateId, elapsed: 0 }
    }
  }, [lampFluctuateId])

  useFrame((_, delta) => {
    const light = lampLight.current
    if (!light) return
    if (lampEvent.current.elapsed < 2.6) {
      lampEvent.current.elapsed += Math.min(delta, 0.08)
      const t = lampEvent.current.elapsed
      if (reducedMotionQuery.matches) {
        // Non-flashing steady dim dip and smooth restore for reduced-motion preference.
        const dip = Math.sin(Math.min(1, t / 2.6) * Math.PI)
        light.intensity = lampIntensity - 3.6 * dip
      } else {
        const envelope = Math.sin(Math.min(1, t / 2.6) * Math.PI)
        const dip = 0.5 + 0.35 * Math.sin(t * 9.5) + 0.15 * Math.cos(t * 17.0)
        light.intensity = lampIntensity - 5.2 * envelope * dip
      }
    } else if (light.intensity !== lampIntensity) {
      light.intensity = lampIntensity
    }
  })

  useEffect(() => () => {
    for (const texture of [...Object.values(concrete), wood, enamel, fabric, paving]) texture.dispose()
    castConcrete.dispose()
    detailedConcrete.dispose()
    for (const geometry of [...Object.values(room), exterior.concrete, exterior.distant, exterior.cables, ...exterior.staircase]) {
      geometry.dispose()
    }
  }, [room, exterior, concrete, castConcrete, detailedConcrete, wood, enamel, fabric, paving])
  const transformed = isAnomalyTransformed(anomalyState)
  const [px, py, pz] = TRANSFORMED_STAIR_POSE.pivot
  return (
    <>
      <fogExp2 attach="fog" args={['#395867', 0.018]} />
      <hemisphereLight args={['#afc9dc', '#aaa094', 0.98]} />
      <directionalLight color="#b8e1ec" intensity={2.7} position={[16, 18, 3]} />
      <primitive object={lampTarget} />
      <spotLight ref={lampLight} color="#ffbf79" intensity={lampIntensity} distance={3.5} decay={2} angle={0.83}
        penumbra={0.80} position={[-4.879, 1.475, -0.105]} target={lampTarget}
        castShadow={high} shadow-mapSize-width={512} shadow-mapSize-height={512}
        shadow-camera-near={0.12} shadow-camera-far={3.4} shadow-normalBias={0.012} />
      <Vista />
      {quality !== 'low' && <CanyonHaze />}
      <mesh geometry={room.masonry} material={quality === 'low' ? castConcrete : detailedConcrete} />
      <mesh geometry={room.paving} receiveShadow={high}>
        <meshLambertMaterial vertexColors map={paving} />
      </mesh>
      <mesh geometry={exterior.concrete} material={castConcrete} />
      <mesh geometry={exterior.distant} material={castConcrete} />
      <group
        position={transformed ? TRANSFORMED_STAIR_POSE.position : [0, 0, 0]}
        rotation={transformed ? TRANSFORMED_STAIR_POSE.rotation : [0, 0, 0]}
      >
        <group position={transformed ? [-px, -py, -pz] : [0, 0, 0]}>
          {exterior.staircase.map((geometry) => (
            <mesh key={geometry.uuid} geometry={geometry} material={castConcrete} />
          ))}
        </group>
      </group>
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
      <ExitDoor anomalyState={anomalyState} doorOpen={doorOpen} enamelMap={enamel} />
      <InstrumentFace active={active} instrument={instrument} onFocusControl={onFocusControl} />
      <ContactShadows refined={high} />
    </>
  )
}
