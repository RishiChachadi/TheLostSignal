import { Group, InstancedMesh, Matrix4, Mesh, Vector3, type BufferGeometry, type Material } from 'three'
import { sharedLocalAssetCache } from '../../rendering/props/StaticProp'
import type { Quality } from '../../state/settings'
import { arches, bearing, walk } from './horizon'

const scales = [1, 1.09, 1.09, .97, 1.07, 1.13, 1.04, .99, 1.08, 1.04, 1, .96]

export const ringPlacements = arches.map((station, index) => {
  const scale = scales[index]
  const rotation = bearing(station) - Math.PI / 2
  const matrix = new Matrix4().makeRotationY(rotation)
    .scale(new Vector3(scale, scale, 1)).setPosition(...walk(station))
  return { station, scale, rotation, matrix }
})

// Populate with reviewed local URLs when the corresponding models are available.
const ringModels: Readonly<Partial<Record<Quality, string>>> = {}
const requiredMeshes = ['RingBody', 'PierLeft', 'PierRight']

export function installRingAsset(
  quality: Quality,
  fallback: Group,
  models = ringModels,
  finishes: Readonly<Record<string, Material>> = {},
) {
  const url = models[quality]
  if (!url || !fallback.parent) return
  const parent = fallback.parent
  const lease = sharedLocalAssetCache.acquire(url)
  const replacement = new Group()
  replacement.name = 'EventHorizonRingsGLB'
  let cancelled = false
  void lease.promise.then(({ scene }) => {
    if (cancelled || !requiredMeshes.every(name => scene.getObjectByName(name) instanceof Mesh)) return
    scene.updateMatrixWorld(true)
    scene.traverse(node => {
      if (!(node instanceof Mesh)) return
      const finish = (material: Material) => finishes[material.name] ?? material
      const materials = Array.isArray(node.material) ? node.material.map(finish) : finish(node.material)
      const mesh = new InstancedMesh<BufferGeometry, Material | Material[]>(node.geometry, materials, ringPlacements.length)
      const transform = new Matrix4()
      ringPlacements.forEach(({ matrix }, i) => mesh.setMatrixAt(i, transform.multiplyMatrices(matrix, node.matrixWorld)))
      replacement.add(mesh)
    })
    parent.add(replacement)
    fallback.visible = false
  }, () => { /* The procedural rings remain visible after transport or parse failure. */ })
  return () => {
    cancelled = true
    replacement.removeFromParent()
    replacement.children.forEach(node => { if (node instanceof InstancedMesh) node.dispose() })
    fallback.visible = true
    lease.release()
  }
}
