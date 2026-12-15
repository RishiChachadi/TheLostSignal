import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Quality } from '../../state/settings'
import { createBlackHoleRenderer } from './blackHoleAssets'

export const BlackHole = memo(function BlackHole({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const resource = useMemo(() => createBlackHoleRenderer(quality), [quality])
  const drift = useRef(0)
  useEffect(() => () => resource.dispose(), [resource])
  useFrame((_, delta) => {
    if (!reduced) drift.current += Math.min(delta, 0.08) * 0.0065
    resource.material.uniforms.drift.value = drift.current
  })
  return <mesh geometry={resource.geometry} material={resource.material} renderOrder={90} dispose={null} />
})
