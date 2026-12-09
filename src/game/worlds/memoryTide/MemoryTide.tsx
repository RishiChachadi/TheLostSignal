import { useFrame, useThree } from '@react-three/fiber'
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Matrix4 } from 'three'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
import type { Quality } from '../../state/settings'
import { buildCourtyard } from './buildCourtyard'
import { CourtyardDetails } from './Foliage'
import { BASIN_BOUNDS, WATER_Y } from './layout'
import { courtyardSurfaces } from './memoryTideMaterials'
import { PaperBoat } from './PaperBoat'
import { PastelSkyDome } from './SkyDome'
import { WaterBasin, type WaterRipple } from './WaterBasin'

export const MemoryTide = memo(function MemoryTide({
  quality,
  boatReleased = false,
  playerPoseRef,
}: {
  quality: Quality
  boatReleased?: boolean
  playerPoseRef?: { x: number; y: number; z: number }
}) {
  const high = quality === 'high'
  const detailed = quality !== 'low'
  const batch = useMemo(() => buildCourtyard(detailed), [detailed])
  const materials = useSurfaceMaterials(courtyardSurfaces, detailed)

  const pillarRef = useRef<InstancedMesh>(null)
  const balusterRef = useRef<InstancedMesh>(null)
  const kanguraRef = useRef<InstancedMesh>(null)

  const ripplesRef = useRef<WaterRipple[]>(
    Array.from({ length: 8 }, () => ({ x: 0, z: 0, t0: -99, strength: 0 })),
  )
  const nextRippleSlotRef = useRef(0)
  const timeRef = useRef(0)
  const lastFootRef = useRef({ x: 0, z: 0, y: 2, nextT: 0 })
  const { invalidate } = useThree()

  useLayoutEffect(() => {
    const m = new Matrix4()
    const rot = new Matrix4()
    const scl = new Matrix4()

    if (pillarRef.current) {
      batch.pillarMatrices.forEach((p, idx) => {
        const s = p.scale ?? 1
        const sy = p.height / 3.4
        m.makeTranslation(p.x, p.y, p.z)
        scl.makeScale(s, sy, s)
        m.multiply(scl)
        pillarRef.current!.setMatrixAt(idx, m)
      })
      pillarRef.current.instanceMatrix.needsUpdate = true
      pillarRef.current.computeBoundingSphere()
    }

    if (balusterRef.current) {
      batch.balusterPositions.forEach((b, idx) => {
        m.makeTranslation(b.x, b.y, b.z)
        balusterRef.current!.setMatrixAt(idx, m)
      })
      balusterRef.current.instanceMatrix.needsUpdate = true
      balusterRef.current.computeBoundingSphere()
    }

    if (kanguraRef.current) {
      batch.kanguraTransforms.forEach((k, idx) => {
        m.makeTranslation(k.x, k.y, k.z)
        rot.makeRotationY(k.rotY)
        m.multiply(rot)
        kanguraRef.current!.setMatrixAt(idx, m)
      })
      kanguraRef.current.instanceMatrix.needsUpdate = true
      kanguraRef.current.computeBoundingSphere()
    }
    invalidate()
  }, [batch, invalidate])

  useEffect(() => () => {
    batch.sandstone.dispose()
    batch.flagstone.dispose()
    batch.ornament.dispose()
    batch.distant.dispose()
    batch.concrete.dispose()
    batch.hardware.dispose()
    batch.glow.dispose()
    batch.foliage.dispose()
    batch.contactShadow.dispose()
    batch.pillarGeometry.dispose()
    batch.balusterGeometry.dispose()
    batch.kanguraGeometry.dispose()
  }, [batch])

  // Player-footstep dynamic water ripples when moving or landing in shallow water (y <= 0.08)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08)
    timeRef.current += dt
    if (!playerPoseRef) return
    const { x, y, z } = playerPoseRef
    const inBasin =
      x >= BASIN_BOUNDS.minX && x <= BASIN_BOUNDS.maxX &&
      z >= BASIN_BOUNDS.minZ && z <= BASIN_BOUNDS.maxZ &&
      y < WATER_Y - 0.02
    const prev = lastFootRef.current
    const moved = Math.hypot(x - prev.x, z - prev.z)
    const landedInWater = inBasin && prev.y >= WATER_Y - 0.02 && y < WATER_Y - 0.02
    if ((inBasin && moved >= 0.42 && timeRef.current >= prev.nextT) || landedInWater) {
      const slot = nextRippleSlotRef.current % 8
      nextRippleSlotRef.current += 1
      ripplesRef.current[slot] = {
        x,
        z,
        t0: timeRef.current,
        strength: landedInWater ? 1.1 : 0.72,
      }
      prev.x = x
      prev.z = z
      prev.nextT = timeRef.current + 0.28
    }
    prev.y = y
  })

  return (
    <>
      <fogExp2 attach="fog" args={['#c9a690', 0.0078]} />
      {/* Warm late-afternoon ambient hemisphere: pastel sky overhead, golden bounce off sandstone */}
      <hemisphereLight args={['#b5cbe0', '#cca67a', 1.06]} />
      {/* Golden late-afternoon raking directional sunlight from south-southwest (+Z, -X) */}
      <directionalLight
        color="#ffd29d"
        intensity={2.65}
        position={[-18, 16, 26]}
        castShadow={high}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={2}
        shadow-camera-far={72}
        shadow-normalBias={0.02}
      />
      {/* Gentle cool-slate fill from shaded north colonnade */}
      <directionalLight color="#8fa8c2" intensity={0.48} position={[14, 10, -20]} />
      {/* Soft warm lantern bounce inside East Memory Gathering Recess */}
      {quality !== 'low' && (
        <pointLight color="#ffbf73" intensity={3.2} distance={7.5} decay={2} position={[16.8, 2.2, 0]} />
      )}

      <PastelSkyDome />

      <mesh geometry={batch.sandstone} material={materials.sandstone} castShadow={high} receiveShadow={high} />
      <mesh geometry={batch.flagstone} material={materials.flagstone} receiveShadow={high} />
      <mesh geometry={batch.ornament} material={materials.ornament} castShadow={high} receiveShadow={high} />
      <mesh geometry={batch.distant} material={materials.distantSandstone} />
      <mesh geometry={batch.concrete} material={materials.concrete} />
      <mesh geometry={batch.hardware} material={materials.brass} />
      <mesh geometry={batch.foliage} material={materials.paper} />
      <mesh geometry={batch.contactShadow} renderOrder={1}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh geometry={batch.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>

      <instancedMesh
        ref={pillarRef}
        args={[batch.pillarGeometry, materials.sandstone, batch.pillarMatrices.length]}
        frustumCulled={false}
        castShadow={high}
        receiveShadow={high}
      />
      <instancedMesh
        ref={balusterRef}
        args={[batch.balusterGeometry, materials.sandstone, batch.balusterPositions.length]}
        frustumCulled={false}
        castShadow={high}
        receiveShadow={high}
      />
      <instancedMesh
        ref={kanguraRef}
        args={[batch.kanguraGeometry, materials.sandstone, batch.kanguraTransforms.length]}
        frustumCulled={false}
      />

      <CourtyardDetails tufts={batch.foliageTransforms} leaves={batch.leafTransforms} />

      <WaterBasin quality={quality} ripplesRef={ripplesRef} />
      <PaperBoat released={boatReleased} ripplesRef={ripplesRef} nextRippleSlotRef={nextRippleSlotRef} />
    </>
  )
})
