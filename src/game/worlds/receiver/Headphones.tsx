import { useEffect, useMemo } from 'react'
import headphoneUrl from '../../../assets/props/receiver-headphones.glb?url&no-inline'
import { StaticProp } from '../../rendering/props/StaticProp'
import type { SurfaceMaterial } from '../../rendering/materials/surfaceLibrary'
import { buildHeadphones, headphoneAnchor } from './headphoneGeometry'

type Finishes = Record<keyof ReturnType<typeof buildHeadphones>, SurfaceMaterial>

function HeadphoneFallback({ materials, shadows }: { materials: Finishes; shadows: boolean }) {
  const geometry = useMemo(() => buildHeadphones(false), [])
  useEffect(() => () => {
    for (const part of Object.values(geometry)) part.dispose()
  }, [geometry])

  return <>
    <mesh geometry={geometry.rubber} material={materials.rubber} receiveShadow={shadows} />
    <mesh geometry={geometry.bakelite} material={materials.bakelite} castShadow={shadows} receiveShadow={shadows} />
    <mesh geometry={geometry.hardware} material={materials.hardware} castShadow={shadows} receiveShadow={shadows} />
  </>
}

export function Headphones({ materials, shadows }: { materials: Finishes; shadows: boolean }) {
  return <StaticProp url={headphoneUrl} position={headphoneAnchor} finishes={materials}
    shadows={shadows} fallback={<HeadphoneFallback materials={materials} shadows={shadows} />} />
}
