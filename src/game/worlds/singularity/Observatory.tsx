import { memo, useEffect, useMemo } from 'react'
import {
  CanvasTexture, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2,
  type BufferGeometry,
} from 'three'
import { randomGenerator } from '../../rendering/staticGeometry'
import type { Quality } from '../../state/settings'
import { openDoor, baffleZ, entrances, galleryElevation, hallHalfWidth, rear, ribs, windowFront } from './layout'
import { buildFurnishings, buildSigns } from './furnishings'
import { buildStructure, createKit } from './structure'
import { createFloorFinish } from './floorFinish'

function stoneMaps(detailed: boolean) {
  const width = 128
  const colour = new Uint8Array(width ** 2 * 4)
  const normal = new Uint8Array(width ** 2 * 4)
  const random = randomGenerator(948)
  const height = new Float32Array(width ** 2)
  const pores = Float32Array.from({ length: width ** 2 }, () => random() - .5)
  const index = (x: number, y: number) => (y + width) % width * width + (x + width) % width
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const grain = pores[index(x, y)]
      const neighbourhood = pores[index(x - 1, y)] + pores[index(x + 1, y)]
        + pores[index(x, y - 1)] + pores[index(x, y + 1)]
      const texture = .38 * grain + .14 * neighbourhood
      const value = Math.round(245 + 12 * texture)
      height[index(x, y)] = texture
      colour.set([value, value, value - 1, 255], index(x, y) * 4)
    }
  }
  if (detailed) {
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width; x++) {
        const dx = height[index(x - 1, y)] - height[index(x + 1, y)]
        const dy = height[index(x, y - 1)] - height[index(x, y + 1)]
        const length = Math.hypot(dx, dy, 1)
        normal.set([128 + 127 * dx / length, 128 + 127 * dy / length, 128 + 127 / length, 255], index(x, y) * 4)
      }
    }
  }
  function texture(pixels: Uint8Array) {
    const map = new DataTexture(pixels, width, width)
    map.wrapS = map.wrapT = RepeatWrapping
    map.generateMipmaps = true
    map.minFilter = LinearMipmapLinearFilter
    map.magFilter = LinearFilter
    map.needsUpdate = true
    return map
  }
  const map = texture(colour)
  map.colorSpace = SRGBColorSpace
  return { map, normalMap: detailed ? texture(normal) : null }
}

function bakeOcclusion(geometry: BufferGeometry) {
  const p = geometry.getAttribute('position')
  const colour = geometry.getAttribute('color')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const wall = Math.abs(x) / hallHalfWidth
    const side = Math.max(0, (wall - .61) / .39)
    const below = Math.min(1, Math.max(0, (galleryElevation + .14 - y) / 1.0))
    const alcove = z < rear && z > -15 && y > .08 ? side ** 1.7 * below : 0
    let rib = Infinity
    for (const axis of ribs) rib = Math.min(rib, Math.abs(z - axis))
    const vault = y > 5 ? Math.exp(-rib * rib * 1.7) * .12 : 0
    const aperture = Math.exp(-((z - windowFront(x) - .9) ** 2 / 32 + (x - 3.1) ** 2 / 105))
    const corridor = z > rear && y < 3.3 ? Math.min(1, Math.max(0, (z - rear) / 5)) : 0
    const reveal = (z <= rear && z > baffleZ - .1) ? .055 : 0
    const shade = 1 - .47 * alcove - vault - .22 * corridor - reveal
    colour.setXYZ(i, colour.getX(i) * (shade + .22 * aperture + .11 * corridor),
      colour.getY(i) * (shade + .13 * aperture + .07 * corridor),
      colour.getZ(i) * (shade + .055 * aperture))
  }
  return geometry
}

function createSignAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 512
  const c = canvas.getContext('2d')!
  entrances.forEach(({ title, accent, index }, slot) => {
    const y = slot * 128
    c.fillStyle = '#231f20'
    c.fillRect(0, y, 768, 128)
    c.fillStyle = accent
    c.fillRect(20, y + 28, 5, 71)
    c.font = '28px monospace'
    c.fillText(index, 42, y + 78)
    c.fillStyle = '#f1e5d1'
    c.font = '36px Georgia, serif'
    c.fillText(title, 121, y + 67)
    c.fillStyle = '#c3b8a9'
    c.font = '20px monospace'
    c.fillText(openDoor(entrances[slot].z) ? 'EXPERIMENT' : 'SEALED', 123, y + 99)
  })
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function buildObservatory(quality: Quality) {
  const kit = createKit()
  buildStructure(kit, quality)
  buildFurnishings(kit, quality)
  const low = quality === 'low'
  const { map, normalMap } = stoneMaps(!low)
  const floor = createFloorFinish(quality)
  const signs = createSignAtlas()
  const vertex = { vertexColors: true }
  const lit = { ...vertex, side: DoubleSide }
  const meshes = [
    { geometry: bakeOcclusion(kit.stone.finish()), material: low ? new MeshLambertMaterial({ ...lit, map })
      : new MeshStandardMaterial({ ...lit, map, roughness: .73, normalMap, normalScale: new Vector2(.13, .13) }) },
    { geometry: kit.floor.finish(), material: new MeshLambertMaterial({ ...vertex, map: floor }) },
    { geometry: bakeOcclusion(kit.trim.finish()), material: new MeshStandardMaterial({ ...lit, roughness: .36, metalness: .38 }) },
    { geometry: bakeOcclusion(kit.metal.finish()), material: new MeshStandardMaterial({ ...lit, roughness: .46, metalness: .33 }) },
    { geometry: bakeOcclusion(kit.panel.finish()), material: new MeshLambertMaterial(lit) },
    { geometry: kit.glow.finish(), material: new MeshBasicMaterial({ ...lit, color: '#fff0d7' }) },
    { geometry: buildSigns(), material: new MeshBasicMaterial({ map: signs, side: DoubleSide }) },
    { geometry: kit.glass.finish(), material: new MeshBasicMaterial({ ...lit, transparent: true,
      forceSinglePass: true, opacity: .043, depthWrite: false }), order: 100 },
  ]
  return {
    meshes,
    dispose() {
      meshes.forEach(({ geometry, material }) => { geometry.dispose(); material.dispose() })
      map.dispose()
      normalMap?.dispose()
      floor.dispose()
      signs.dispose()
    },
  }
}

export const Observatory = memo(function Observatory({ quality }: { quality: Quality }) {
  const scene = useMemo(() => buildObservatory(quality), [quality])
  useEffect(() => () => scene.dispose(), [scene])
  return <>
    {scene.meshes.map(({ geometry, material, order }, index) =>
      <mesh key={index} geometry={geometry} material={material} renderOrder={order} dispose={null} />)}
  </>
})

export function Lighting() {
  return <>
    <hemisphereLight args={['#edf0f1', '#8d8c88', 1.08]} />
    <directionalLight color="#ffe1bf" intensity={1.43} position={[8, 7, -22]} />
    <directionalLight color="#e3edfa" intensity={1.15} position={[-9, 13, 7]} />
    <pointLight color="#ffe5ca" intensity={10} distance={8} position={[-5.7, 2.73, 19.4]} />
  </>
}
