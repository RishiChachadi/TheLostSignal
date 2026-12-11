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
      <color attach="background" args={['#243554']} />
      <fogExp2 attach="fog" args={['#465b7e', 0.0044]} />

      <hemisphereLight args={['#85aadc', '#42526d', 1.38]} />
      <directionalLight
        position={[26, 32, 44]}
        color="#cce0fa"
        intensity={1.22}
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
      <directionalLight position={[48, 16, 62]} color="#e2b0ae" intensity={0.44} />
      <directionalLight position={[-38, 24, -22]} color="#7e9ecc" intensity={0.55} />

      {/* Warm archive interior & practical caged lamps contrasting the freezing blue-hour valley */}
      <pointLight position={[-3.6, 5.4, -2.8]} color="#ffba6b" intensity={3.6} distance={12.5} decay={1.55} />
      <pointLight position={[-9.2, 5.4, -3.4]} color="#ffad54" intensity={2.7} distance={10.5} decay={1.55} />
      <pointLight
        position={[-13.6, 5.3, -1.3]}
        color="#ffba6b"
        intensity={restored ? 2.8 : 1.55}
        distance={9}
        decay={1.55}
      />
      <pointLight position={[-3.2, 5.15, 0.7]} color="#ffae57" intensity={1.85} distance={8.5} decay={1.65} />
      <pointLight position={[5.2, 4.75, 4.2]} color="#ffbe70" intensity={1.25} distance={7.5} decay={1.65} />
      <pointLight position={[8.4, 5.35, -3.5]} color="#90c4f8" intensity={1.65} distance={10} decay={1.6} />
      <pointLight position={[4.5, 1.35, 13.8]} color="#ffae57" intensity={1.65} distance={8} decay={1.65} />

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
