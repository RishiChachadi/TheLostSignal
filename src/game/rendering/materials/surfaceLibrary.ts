import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  ImageLoader, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, MeshStandardMaterial,
  NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, Vector2,
} from 'three'

type MapSlot = 'map' | 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'aoMap'
export type SurfaceMaterial = MeshLambertMaterial | MeshStandardMaterial

export interface SurfaceDefinition {
  maps?: Partial<Record<MapSlot, string>>
  roughness: number
  metalness?: number
  normalStrength?: number
  shading?: 'diffuse' | 'pbr'
}

const decodedImageCache = new Map<string, Promise<HTMLImageElement | null>>()

function loadDecodedImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null)
  const existing = decodedImageCache.get(url)
  if (existing) return existing
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const finalize = () => resolve(img)
      if (typeof img.decode === 'function') {
        void img.decode().then(finalize, finalize)
      } else {
        finalize()
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
  decodedImageCache.set(url, promise)
  return promise
}

const readyImages = new Map<string, HTMLImageElement>()

export async function preloadSurfaceLibrary<K extends string>(
  definitions: Readonly<Record<K, SurfaceDefinition>>,
  detailed: boolean,
) {
  const urls = new Set<string>()
  for (const def of Object.values<SurfaceDefinition>(definitions)) {
    const pbr = def.shading === 'pbr' || (detailed && def.shading !== 'diffuse')
    for (const [slot, url] of Object.entries(def.maps ?? {}) as [MapSlot, string][]) {
      if (slot !== 'map' && !pbr) continue
      if (url) urls.add(url)
    }
  }
  await Promise.all(
    Array.from(urls).map(async (url) => {
      const img = await loadDecodedImage(url)
      if (img) readyImages.set(url, img)
    }),
  )
}

function makeTexture(slot: MapSlot, cached?: HTMLImageElement) {
  const pixel = slot === 'map' ? [224, 224, 224, 255]
    : slot === 'normalMap' ? [128, 128, 255, 255] : [255, 255, 0, 255]
  // Bind decoded image immediately if preloaded, or keep stable 1x1 placeholder until arrival.
  const texture = cached
    ? new Texture(cached)
    : new Texture(new ImageData(new Uint8ClampedArray(pixel), 1, 1))
  texture.colorSpace = slot === 'map' ? SRGBColorSpace : NoColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

interface TextureEntry {
  url: string
  texture: Texture
  state: 'idle' | 'loading' | 'ready' | 'failed'
}

export function createSurfaceLibrary<K extends string>(definitions: Readonly<Record<K, SurfaceDefinition>>) {
  const textures = new Map<string, TextureEntry>()
  const required = { low: new Set<TextureEntry>(), detailed: new Set<TextureEntry>() }
  let generation = 0

  function mapsFor(definition: SurfaceDefinition, profile: keyof typeof required, pbr: boolean) {
    const maps: Partial<Record<MapSlot, Texture>> = {}
    for (const [slot, url] of Object.entries(definition.maps ?? {}) as [MapSlot, string][]) {
      if (slot !== 'map' && !pbr) continue
      const encoding = slot === 'map' ? 'srgb' : slot === 'normalMap' ? 'normal' : 'scalar'
      const key = `${encoding}:${url}`
      let entry = textures.get(key)
      if (!entry) {
        const cached = readyImages.get(url)
        entry = {
          url,
          texture: makeTexture(slot, cached),
          state: cached ? 'ready' : 'idle',
        }
        textures.set(key, entry)
      }
      required[profile].add(entry)
      maps[slot] = entry.texture
    }
    return maps
  }

  function makeMaterials(profile: keyof typeof required) {
    return Object.fromEntries((Object.entries(definitions) as [K, SurfaceDefinition][]).map(([id, definition]) => {
      const pbr = definition.shading === 'pbr' || (profile === 'detailed' && definition.shading !== 'diffuse')
      const maps = mapsFor(definition, profile, pbr)
      const material = pbr
        ? new MeshStandardMaterial({
          vertexColors: true, ...maps, roughness: definition.roughness,
          metalness: definition.metalness ?? (maps.metalnessMap ? 1 : 0),
          normalScale: new Vector2().setScalar(definition.normalStrength ?? 1),
        })
        : new MeshLambertMaterial({ vertexColors: true, map: maps.map ?? null })
      return [id, material]
    })) as Record<K, SurfaceMaterial>
  }

  const materials = { low: makeMaterials('low'), detailed: makeMaterials('detailed') }

  return {
    materials,
    load(profile: keyof typeof required, invalidate: () => void) {
      const current = generation
      const loader = new ImageLoader()
      for (const entry of required[profile]) {
        if (entry.state !== 'idle') continue
        entry.state = 'loading'
        loader.load(entry.url, (image) => {
          readyImages.set(entry.url, image)
          if (current !== generation) return
          entry.state = 'ready'
          // Reallocate immutable 1×1 WebGL storage cleanly onto decoded image.
          entry.texture.dispose()
          entry.texture.image = image
          entry.texture.needsUpdate = true
          invalidate()
        }, undefined, () => {
          if (current === generation) entry.state = 'failed'
        })
      }
    },
    dispose() {
      generation++
      for (const material of [...Object.values<SurfaceMaterial>(materials.low), ...Object.values<SurfaceMaterial>(materials.detailed)]) {
        material.dispose()
      }
      for (const entry of textures.values()) {
        if (entry.state === 'loading') entry.state = 'idle'
        entry.texture.dispose()
      }
    },
  }
}

export function useSurfaceMaterials<K extends string>(
  definitions: Readonly<Record<K, SurfaceDefinition>>, detailed: boolean,
) {
  const profile = detailed ? 'detailed' : 'low'
  const invalidate = useThree((state) => state.invalidate)
  const library = useMemo(() => createSurfaceLibrary(definitions), [definitions])
  useEffect(() => () => library.dispose(), [library])
  useEffect(() => library.load(profile, invalidate), [library, profile, invalidate])
  return library.materials[profile]
}
