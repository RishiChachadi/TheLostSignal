import { useEffect, useMemo } from 'react'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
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
}: {
  quality: Quality
  restored: boolean
}) {
  const detailed = quality !== 'low'
  const surfaces = useSurfaceMaterials(coldStorageSurfaces, detailed)

  const { batches, frostTex, extras } = useMemo(() => {
    const batches = buildColdStorageFacility(detailed)
    const frostTex = createFrostWindowTexture()
    const extras = createColdStorageMaterialSet(frostTex)
    return { batches, frostTex, extras }
  }, [detailed])

  useEffect(() => () => {
    for (const geo of Object.values(batches)) geo?.dispose()
    for (const mat of Object.values(extras)) mat.dispose()
    frostTex.dispose()
  }, [batches, extras, frostTex])

  const shadows = quality !== 'low'

  return (
    <group>
      <color attach="background" args={['#1d2b44']} />
      <fogExp2 attach="fog" args={['#3a4b68', 0.0052]} />

      <hemisphereLight args={['#6282b2', '#263042', 0.95]} />
      <directionalLight
        position={[26, 32, 44]}
        color="#acc4e8"
        intensity={0.95}
        castShadow={shadows}
        shadow-mapSize={[512, 512]}
        shadow-camera-near={4}
        shadow-camera-far={95}
        shadow-camera-left={-26}
        shadow-camera-right={28}
        shadow-camera-top={26}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0005}
      />

      {/* Warm archive interior & practical caged lamps contrasting the freezing blue-hour valley */}
      <pointLight position={[-3.6, 5.4, -2.8]} color="#ffba6b" intensity={2.7} distance={11} decay={1.6} />
      <pointLight position={[-9.2, 5.4, -3.4]} color="#ffad54" intensity={1.9} distance={9} decay={1.6} />
      <pointLight
        position={[-13.6, 5.3, -1.3]}
        color="#ffba6b"
        intensity={restored ? 2.5 : 1.35}
        distance={8.5}
        decay={1.6}
      />
      <pointLight position={[-3.2, 5.15, 0.7]} color="#ffae57" intensity={1.45} distance={7.5} decay={1.7} />
      <pointLight position={[8.4, 5.35, -3.5]} color="#90c4f8" intensity={1.45} distance={10} decay={1.6} />
      <pointLight position={[4.5, 1.25, 14.2]} color="#ffae57" intensity={1.25} distance={7} decay={1.7} />

      <BlueHourSky />
      <MountainTerrain quality={quality} />
      <SnowSystem quality={quality} />

      {batches.concrete && (
        <mesh geometry={batches.concrete} material={surfaces.cast} castShadow={shadows} receiveShadow={shadows} />
      )}
      {batches.paving && (
        <mesh geometry={batches.paving} material={surfaces.paving} receiveShadow={shadows} />
      )}
      {batches.timber && (
        <mesh geometry={batches.timber} material={surfaces.timber} castShadow={shadows} receiveShadow={shadows} />
      )}
      {batches.steel && (
        <mesh geometry={batches.steel} material={surfaces.enamel} castShadow={shadows} />
      )}
      {batches.snow && <mesh geometry={batches.snow} material={extras.snow} receiveShadow={shadows} />}
      {batches.brass && <mesh geometry={batches.brass} material={extras.brass} />}
      {batches.cardboard && <mesh geometry={batches.cardboard} material={extras.cardboard} />}
      {batches.paper && <mesh geometry={batches.paper} material={extras.paper} />}
      {batches.amberGlow && <mesh geometry={batches.amberGlow} material={extras.amberGlow} />}
      {batches.coldGlow && <mesh geometry={batches.coldGlow} material={extras.coldGlow} />}
      {batches.frostGlass && <mesh geometry={batches.frostGlass} material={extras.frostGlass} />}
    </group>
  )
}
