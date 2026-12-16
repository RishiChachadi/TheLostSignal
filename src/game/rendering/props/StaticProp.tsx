import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { LoadingManager, Material, Mesh, Object3D, Texture, type BufferGeometry } from 'three'

interface Asset {
  scene: Object3D
  scenes: Object3D[]
}

export function localAssetUrl(path: string, base = location.href) {
  const url = new URL(path, base)
  if (url.protocol !== 'data:' && url.protocol !== 'blob:' && url.origin !== new URL(base).origin) {
    throw new Error('Prop resources must be served with the game')
  }
  return url.href
}

async function loadAsset(path: string) {
  const url = localAssetUrl(path)
  const [{ GLTFLoader }, response] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'), fetch(url),
  ])
  if (!response.ok) throw new Error(`Prop response returned ${response.status}`)
  const data = await response.arrayBuffer()
  const manager = new LoadingManager().setURLModifier((resource) => localAssetUrl(resource))
  const start = performance.now()
  const asset = await new GLTFLoader(manager).parseAsync(data, new URL('.', url).href)
  performance.measure('static-prop-decode', { start, end: performance.now(), detail: { url } })
  return asset
}

export function disposeStaticAsset({ scene, scenes }: Asset) {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  const images = new Set<ImageBitmap>()
  for (const root of new Set([scene, ...scenes])) {
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return
      geometries.add(node.geometry)
      for (const material of [node.material].flat() as Material[]) materials.add(material)
    })
  }
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
    material.dispose()
  }
  for (const geometry of geometries) geometry.dispose()
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.source.data instanceof ImageBitmap) {
      images.add(texture.source.data)
    }
    texture.dispose()
  }
  for (const image of images) image.close()
}

export function createPropCache(loader: (path: string) => Promise<Asset> = loadAsset) {
  const cache = new Map<string, { promise: Promise<Asset>; users: number }>()
  return {
    get size() {
      return cache.size
    },
    acquire(path: string) {
      let entry = cache.get(path)
      if (!entry) {
        entry = { promise: loader(path), users: 0 }
        cache.set(path, entry)
      }
      const active = entry
      active.users++
      return {
        promise: active.promise,
        release() {
          if (--active.users !== 0) return
          cache.delete(path)
          void active.promise.then(disposeStaticAsset, () => {})
        },
      }
    },
  }
}

export const sharedLocalAssetCache = createPropCache()

type Transform = [number, number, number]

export function StaticProp({ url, position, rotation, scale, finishes, shadows, fallback }: {
  url: string
  position: Transform
  rotation?: Transform
  scale?: number | Transform
  finishes: Readonly<Record<string, Material>>
  shadows: boolean
  fallback: ReactNode
}) {
  const [loaded, setLoaded] = useState<{ url: string; scene: Object3D } | null>(null)
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const source = loaded?.url === url ? loaded.scene : null
  useEffect(() => {
    let mounted = true
    const asset = sharedLocalAssetCache.acquire(url)
    void asset.promise.then(({ scene }) => {
      if (mounted) setLoaded({ url, scene })
    }, () => { /* Keep the procedural prop after transport or parse failure. */ })
    return () => {
      mounted = false
      asset.release()
    }
  }, [url])

  const instance = useMemo(() => {
    const clone = source?.clone(true)
    clone?.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const finish = (material: Material) => finishes[material.name] ?? material
      node.material = Array.isArray(node.material) ? node.material.map(finish) : finish(node.material)
      node.castShadow = node.receiveShadow = shadows
    })
    return clone
  }, [source, finishes, shadows])

  useLayoutEffect(() => {
    if (shadows) gl.shadowMap.needsUpdate = true
    invalidate()
  }, [instance, shadows, gl, invalidate])

  return <group position={position} rotation={rotation} scale={scale}>
    {instance ? <primitive object={instance} dispose={null} /> : fallback}
  </group>
}
