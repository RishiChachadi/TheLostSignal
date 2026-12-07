import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import { Object3D, SpotLight } from 'three'
import { isAnomalyTransformed, type AnomalyState } from '../../anomalies/anomaly'
import { TRANSFORMED_STAIR_POSE } from '../../anomalies/visibility'
import { Vista } from '../../rendering/Vista'
import type { Quality } from '../../state/settings'
import { buildRoom } from './buildRoom'
import { CanyonHaze } from './CanyonHaze'
import { ExitDoor } from './ExitDoor'
import { Headphones } from './Headphones'
import { InstrumentFace } from './InstrumentFace'
import type { Instrument } from '../../../ui/useInstrument'
import { ContactShadows } from './ContactShadows'
import { buildExterior } from './exterior'
import { useSurfaceMaterials, type SurfaceMaterial } from '../../rendering/materials/surfaceLibrary'
import { lampBulb } from './practicalLamp'
import { receiverSurfaces } from './receiverMaterials'

const lampIntensity = 21
const DIRECTIONAL_LIGHT_POS: [number, number, number] = [16, 18, 3]
const ORIGIN: [number, number, number] = [0, 0, 0]
const TRANSFORMED_POSITION: [number, number, number] = [...TRANSFORMED_STAIR_POSE.position]
const TRANSFORMED_ROTATION: [number, number, number] = [...TRANSFORMED_STAIR_POSE.rotation]
const TRANSFORMED_OFFSET: [number, number, number] = [
  -TRANSFORMED_STAIR_POSE.pivot[0],
  -TRANSFORMED_STAIR_POSE.pivot[1],
  -TRANSFORMED_STAIR_POSE.pivot[2],
]

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

interface StaticStationProps {
  quality: Quality
  high: boolean
  materials: Record<keyof typeof receiverSurfaces, SurfaceMaterial>
  room: ReturnType<typeof buildRoom>
  exterior: ReturnType<typeof buildExterior>
  anomalyState: AnomalyState
  doorOpen: boolean
}

const StationArchitecture = memo(function StationArchitecture({
  quality,
  high,
  materials,
  room,
  exterior,
  anomalyState,
  doorOpen,
}: StaticStationProps) {
  const transformed = isAnomalyTransformed(anomalyState)
  return (
    <>
      <Vista />
      {quality !== 'low' && <CanyonHaze />}
      <mesh geometry={room.masonry} material={materials.cast} />
      <mesh geometry={room.paving} material={materials.paving} receiveShadow={high} />
      <mesh geometry={room.ceiling} material={materials.timber} />
      <mesh geometry={exterior.concrete} material={materials.distantCast} />
      <mesh geometry={exterior.distant} material={materials.distantCast} />
      <group
        position={transformed ? TRANSFORMED_POSITION : ORIGIN}
        rotation={transformed ? TRANSFORMED_ROTATION : ORIGIN}
      >
        <group position={transformed ? TRANSFORMED_OFFSET : ORIGIN}>
          {exterior.staircase.map((geometry) => (
            <mesh key={geometry.uuid} geometry={geometry} material={materials.distantCast} />
          ))}
        </group>
      </group>
      <mesh geometry={room.wood} material={materials.timber} castShadow={high} receiveShadow={high} />
      <mesh geometry={room.fabric} material={materials.textile} castShadow={high} receiveShadow={high} />
      <mesh geometry={room.props} castShadow={high} receiveShadow={high}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room.metal} material={materials.enamel} castShadow={high} receiveShadow={high} />
      <mesh geometry={room.hardware} material={materials.hardware} castShadow={high} receiveShadow={high} />
      <mesh geometry={room.bakelite} material={materials.bakelite} castShadow={high} receiveShadow={high} />
      <mesh geometry={room.rubber} material={materials.rubber} receiveShadow={high} />
      <mesh geometry={room.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={exterior.cables} material={materials.rubber} />
      <ExitDoor anomalyState={anomalyState} doorOpen={doorOpen} doorMaterial={materials.enamel} />
      <Headphones materials={materials} shadows={high} />
      <ContactShadows refined={high} />
    </>
  )
})

export const Receiver = memo(function Receiver({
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
  const materials = useSurfaceMaterials(receiverSurfaces, quality !== 'low')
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
    for (const geometry of [...Object.values(room), exterior.concrete, exterior.distant, exterior.cables, ...exterior.staircase]) {
      geometry.dispose()
    }
  }, [room, exterior])
  return (
    <>
      <fogExp2 attach="fog" args={['#243d4d', 0.0112]} />
      <hemisphereLight args={['#afc9dc', '#aaa094', 0.98]} />
      <directionalLight color="#b8e1ec" intensity={2.7} position={DIRECTIONAL_LIGHT_POS} />
      <primitive object={lampTarget} />
      <spotLight ref={lampLight} color="#ffbf79" intensity={lampIntensity} distance={3.5} decay={2} angle={0.83}
        penumbra={0.80} position={lampBulb} target={lampTarget}
        castShadow={high} shadow-mapSize-width={512} shadow-mapSize-height={512}
        shadow-camera-near={0.12} shadow-camera-far={3.4} shadow-normalBias={0.012} />
      <StationArchitecture
        quality={quality}
        high={high}
        materials={materials}
        room={room}
        exterior={exterior}
        anomalyState={anomalyState}
        doorOpen={doorOpen}
      />
      <InstrumentFace active={active} instrument={instrument} onFocusControl={onFocusControl} />
    </>
  )
})
