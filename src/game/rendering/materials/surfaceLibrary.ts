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

function makeTexture(slot: MapSlot) {
  const pixel = slot === 'map' ? [224, 224, 224, 255]
    : slot === 'normalMap' ? [128, 128, 255, 255] : [255, 255, 0, 255]
  // Keep the map bindings and shader variant stable before an image arrives or if it fails.
  const texture = new Texture(new ImageData(new Uint8ClampedArray(pixel), 1, 1))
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
      // Packed scalar data may share the same image and GPU upload across slots.
      const encoding = slot === 'map' ? 'srgb' : slot === 'normalMap' ? 'normal' : 'scalar'
      const key = `${encoding}:${url}`
      let entry = textures.get(key)
      if (!entry) {
        entry = { url, texture: makeTexture(slot), state: 'idle' }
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
          if (current !== generation) return
          entry.state = 'ready'
          // The placeholder has immutable 1×1 WebGL storage. Reallocate it at the decoded size.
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
