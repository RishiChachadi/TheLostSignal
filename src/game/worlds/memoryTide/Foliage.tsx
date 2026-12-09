import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function buildTuftGeometry(): BufferGeometry {
  const blades: BufferGeometry[] = []
  const configs = [
    { x: -0.03, z: 0.01, h: 0.19, tiltX: 0.22, rotY: 0.4 },
    { x: 0.02, z: -0.02, h: 0.24, tiltX: -0.18, rotY: 1.5 },
    { x: 0.04, z: 0.03, h: 0.16, tiltX: 0.26, rotY: 2.7 },
    { x: -0.01, z: -0.03, h: 0.21, tiltX: 0.15, rotY: 4.1 },
  ]
  for (const cfg of configs) {
    const g = new PlaneGeometry(0.032, cfg.h, 1, 2).toNonIndexed()
    g.translate(0, cfg.h / 2, 0)
    g.rotateX(cfg.tiltX)
    g.rotateY(cfg.rotY)
    g.translate(cfg.x, 0, cfg.z)
    const pos = g.getAttribute('position')
    const col = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const tip = Math.min(1, pos.getY(i) / cfg.h)
      col[i * 3] = 0.34 + tip * 0.22
      col[i * 3 + 1] = 0.42 + tip * 0.20
      col[i * 3 + 2] = 0.23 + tip * 0.11
    }
    g.setAttribute('color', new Float32BufferAttribute(col, 3))
    blades.push(g)
  }
  const merged = mergeGeometries(blades, false)
  for (const b of blades) b.dispose()
  return merged
}

function buildLeafGeometry(): BufferGeometry {
  const leaf = new BoxGeometry(0.095, 0.008, 0.052).toNonIndexed()
  const pos = leaf.getAttribute('position')
  const col = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = 0.62
    col[i * 3 + 1] = 0.46
    col[i * 3 + 2] = 0.26
  }
  leaf.setAttribute('color', new Float32BufferAttribute(col, 3))
  return leaf
}

export const CourtyardDetails = memo(function CourtyardDetails({
  tufts,
  leaves,
}: {
  tufts: readonly { x: number; y: number; z: number; rotY: number; scale: number }[]
  leaves: readonly { x: number; y: number; z: number; rotY: number; scale: number }[]
}) {
  const tuftRef = useRef<InstancedMesh>(null)
  const leafRef = useRef<InstancedMesh>(null)
  const tuftGeo = useMemo(buildTuftGeometry, [])
  const leafGeo = useMemo(buildLeafGeometry, [])

  useEffect(() => () => {
    tuftGeo.dispose()
    leafGeo.dispose()
  }, [tuftGeo, leafGeo])

  useLayoutEffect(() => {
    const dummy = new Matrix4()
    const rot = new Matrix4()
    const scale = new Matrix4()
    if (tuftRef.current) {
      tufts.forEach((t, i) => {
        dummy.makeTranslation(t.x, t.y, t.z)
        rot.makeRotationY(t.rotY)
        scale.makeScale(t.scale, t.scale, t.scale)
        dummy.multiply(rot).multiply(scale)
        tuftRef.current!.setMatrixAt(i, dummy)
      })
      tuftRef.current.instanceMatrix.needsUpdate = true
      tuftRef.current.computeBoundingSphere()
    }
    if (leafRef.current) {
      leaves.forEach((l, i) => {
        dummy.makeTranslation(l.x, l.y, l.z)
        rot.makeRotationY(l.rotY)
        scale.makeScale(l.scale, l.scale, l.scale)
        dummy.multiply(rot).multiply(scale)
        leafRef.current!.setMatrixAt(i, dummy)
      })
      leafRef.current.instanceMatrix.needsUpdate = true
      leafRef.current.computeBoundingSphere()
    }
  }, [tufts, leaves])

  return (
    <>
      <instancedMesh ref={tuftRef} args={[tuftGeo, undefined, tufts.length]} frustumCulled={false}>
        <meshLambertMaterial vertexColors side={2} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[leafGeo, undefined, leaves.length]} frustumCulled={false}>
        <meshLambertMaterial vertexColors />
      </instancedMesh>
    </>
  )
})
