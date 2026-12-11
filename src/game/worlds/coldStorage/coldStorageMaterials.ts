import castAlbedo from '../../../assets/materials/cast-albedo.webp?no-inline'
import castNormal from '../../../assets/materials/cast-normal.webp?no-inline'
import castRoughness from '../../../assets/materials/cast-roughness.webp?no-inline'
import enamelAlbedo from '../../../assets/materials/enamel-albedo.webp?no-inline'
import enamelNormal from '../../../assets/materials/enamel-normal.webp?no-inline'
import enamelRoughness from '../../../assets/materials/enamel-roughness.webp?no-inline'
import pavingAlbedo from '../../../assets/materials/paving-albedo.webp?no-inline'
import pavingNormal from '../../../assets/materials/paving-normal.webp?no-inline'
import pavingRoughness from '../../../assets/materials/paving-roughness.webp?no-inline'
import timberAlbedo from '../../../assets/materials/timber-albedo.webp?no-inline'
import timberNormal from '../../../assets/materials/timber-normal.webp?no-inline'
import timberRoughness from '../../../assets/materials/timber-roughness.webp?no-inline'
import {
  CanvasTexture, ClampToEdgeWrapping, LinearFilter, MeshLambertMaterial, MeshStandardMaterial,
} from 'three'
import { preloadSurfaceLibrary, type SurfaceDefinition } from '../../rendering/materials/surfaceLibrary'

export const coldStorageSurfaces = {
  cast: {
    maps: { map: castAlbedo, normalMap: castNormal, roughnessMap: castRoughness },
    roughness: 1,
    normalStrength: 0.28,
  },
  paving: {
    maps: { map: pavingAlbedo, normalMap: pavingNormal, roughnessMap: pavingRoughness },
    roughness: 1,
    normalStrength: 0.22,
  },
  timber: {
    maps: { map: timberAlbedo, normalMap: timberNormal, roughnessMap: timberRoughness },
    roughness: 0.85,
    normalStrength: 0.45,
  },
  enamel: {
    maps: { map: enamelAlbedo, normalMap: enamelNormal, roughnessMap: enamelRoughness },
    roughness: 0.55,
    normalStrength: 0.25,
  },
} satisfies Record<string, SurfaceDefinition>

/** Deterministic 128x128 frost border map: icy crystalline perimeter around clearer center glass. */
export function createFrostWindowTexture(): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#080e19'
    ctx.fillRect(0, 0, size, size)
    let seed = 4189
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const edgeX = Math.min(x, size - 1 - x) / (size * 0.5)
        const edgeY = Math.min(y, size - 1 - y) / (size * 0.5)
        const edge = Math.min(edgeX, edgeY)
        const feather = 0.11 * Math.sin(x * 0.16 + Math.sin(y * 0.18)) + 0.07 * Math.cos(y * 0.27 - x * 0.13)
        const frost = Math.max(0, Math.min(1, (0.32 - edge + feather) * 2.7 + (next() - 0.5) * 0.29))
        if (frost > 0.08) {
          const v = Math.round(70 + frost * 175)
          ctx.fillStyle = `rgba(${v}, ${Math.min(255, v + 12)}, 255, ${(0.25 + frost * 0.68).toFixed(2)})`
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

export function createColdStorageMaterialSet(frostTex: CanvasTexture, high: boolean) {
  return {
    snow: new MeshLambertMaterial({ vertexColors: true }),
    brass: new MeshStandardMaterial({ color: '#c49a52', roughness: 0.38, metalness: 0.55 }),
    cardboard: new MeshLambertMaterial({ vertexColors: true }),
    paper: new MeshLambertMaterial({ vertexColors: true }),
    amberGlow: new MeshStandardMaterial({ color: '#ffd89a', emissive: '#ff9d3b', emissiveIntensity: 1.8, roughness: 0.4 }),
    coldGlow: new MeshStandardMaterial({ color: '#b8dcff', emissive: '#5fa4e6', emissiveIntensity: 0.85, roughness: 0.4 }),
    frostGlass: new MeshStandardMaterial({
      color: high ? '#d1c4b4' : '#b4cce4',
      emissive: '#ffaa54',
      emissiveIntensity: high ? 0.54 : 0.14,
      alphaMap: frostTex,
      transparent: true,
      opacity: 0.46,
      roughness: 0.42,
      metalness: 0.08,
    }),
  }
}

export async function preloadColdStorageSurfaces(detailed: boolean): Promise<void> {
  await preloadSurfaceLibrary(coldStorageSurfaces, detailed)
}
