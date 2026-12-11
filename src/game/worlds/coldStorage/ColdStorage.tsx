import { useEffect, useMemo } from 'react'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
import { makeArchiveLabels } from './archiveModels'
import { RestorationHardware } from './RestorationHardware'
import type { RestorationPhase } from './records'
import type { Quality } from '../../state/settings'
import { BlueHourSky } from './BlueHourSky'
import { buildColdStorageFacility } from './buildFacility'
import {
  coldStorageSurfaces, createColdStorageMaterialSet, createFrostWindowTexture,
} from './coldStorageMaterials'
import { MountainTerrain } from './MountainTerrain'
import { SnowSystem } from './SnowSystem'

export function ColdStorage({
  quality,
  restored,
  restorationPhase = 'idle',
}: {
  quality: Quality
  restored: boolean
  restorationPhase?: RestorationPhase
}) {
  const detailed = quality !== 'low'
  const high = quality === 'high'
  const surfaces = useSurfaceMaterials(coldStorageSurfaces, detailed)

  const { batches, frostTex, extras } = useMemo(() => {
    const batches = buildColdStorageFacility(detailed, high)
    const frostTex = createFrostWindowTexture()
    const extras = createColdStorageMaterialSet(frostTex, high)
    return { batches, frostTex, extras }

  }, [detailed, high])

  useEffect(() => () => {
    for (const geo of Object.values(batches)) geo?.dispose()
    for (const mat of Object.values(extras)) mat.dispose()
    frostTex.dispose()
  }, [batches, extras, frostTex])

  const labels = useMemo(makeArchiveLabels, [])
  useEffect(() => () => labels.dispose(), [labels])

  const shadowSize = high ? 1024 : 512

  return (
    <>
      <color attach="background" args={['#243554']} />
      <fogExp2 attach="fog" args={high ? ['#687690', 0.00265] : ['#535f7b', 0.0029]} />

      <hemisphereLight args={high ? ['#b0c4df', '#72647b', 1.65] : ['#85aadc', '#42526d', 1.38]} />
      <directionalLight
        position={[26, 32, 44]}
        color={high ? "#e2e5f4" : "#cce0fa"}
        intensity={high ? 1.45 : 1.22}
        castShadow={high}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-near={4}
        shadow-camera-far={95}
        shadow-camera-left={-26}
        shadow-camera-right={28}
        shadow-camera-top={26}
        shadow-camera-bottom={-22}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[48, 16, 62]} color="#e2b0ae" intensity={high ? 0.65 : 0.44} />
      <directionalLight position={[-38, 24, -22]} color="#7e9ecc" intensity={high ? 0.49 : 0.55} />

      {/* Warm archive interior & practical caged lamps contrasting the freezing blue-hour valley */}
      <pointLight position={[-3.6, 5.4, -2.8]} color="#ffba6b" intensity={high ? 20 : 14} distance={12.5} decay={1.55} />
      <pointLight position={[-9.2, 5.4, -3.4]} color="#ffad54" intensity={high ? 21 : 15} distance={10.5} decay={1.55} />
      <pointLight
        position={[-13.6, 5.48, -1.67]}
        color="#ffba6b"
        intensity={4.4}
        distance={9}
        decay={1.55}
      />
      <pointLight position={[-3.2, 5.15, 0.7]} color="#ffae57" intensity={high ? 6.8 : 1.85} distance={8.5} decay={1.65} />
      <pointLight position={[5.2, 4.75, 4.2]} color="#ffbe70" intensity={1.25} distance={7.5} decay={1.65} />
      <pointLight position={[8.4, 5.35, -3.5]} color="#90c4f8" intensity={restored ? 6.0 : 4.8} distance={10} decay={1.6} />
      <pointLight position={[4.5, 1.35, 13.8]} color="#ffae57" intensity={high ? 4.1 : 1.65} distance={8} decay={1.65} />

      <RestorationHardware detailed={detailed} phase={restorationPhase} restored={restored} />
      <BlueHourSky />
      <MountainTerrain quality={quality} />
      <SnowSystem quality={quality} />

      {batches.concrete && (
        <mesh geometry={batches.concrete} material={surfaces.cast} castShadow={high} receiveShadow={high} />
      )}
      {batches.paving && (
        <mesh geometry={batches.paving} material={surfaces.paving} receiveShadow={high} />
      )}
      {batches.timber && (
        <mesh geometry={batches.timber} material={surfaces.timber} castShadow={high} receiveShadow={high} />
      )}
      {batches.steel && (
        <mesh geometry={batches.steel} material={surfaces.enamel} castShadow={high} />
      )}
      {batches.snow && <mesh geometry={batches.snow} material={extras.snow} receiveShadow={high} />}
      {batches.brass && <mesh geometry={batches.brass} material={extras.brass} />}
      {batches.cardboard && <mesh geometry={batches.cardboard} material={extras.cardboard} />}
      {batches.paper && <mesh geometry={batches.paper} material={extras.paper} />}
      {batches.amberGlow && <mesh geometry={batches.amberGlow} material={extras.amberGlow} />}
      {batches.coldGlow && <mesh geometry={batches.coldGlow} material={extras.coldGlow} />}
      {batches.labels && <mesh geometry={batches.labels}>
        <meshLambertMaterial map={labels} />
      </mesh>}
      {batches.contact && <mesh geometry={batches.contact}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>}
      {batches.frostGlass && <mesh geometry={batches.frostGlass} material={extras.frostGlass} />}
    </>
  )
}
