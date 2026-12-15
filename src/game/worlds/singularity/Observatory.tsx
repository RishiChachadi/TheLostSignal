import { memo, useEffect, useMemo } from 'react'
import {
  CanvasTexture, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'
import { randomGenerator, StaticGeometry } from '../../rendering/staticGeometry'
import type { Quality } from '../../state/settings'
import { armillary, bench, benchPoint, consoles, entrances, ribs, ribBaseX, telescope } from './layout'
import { buildFurnishings, buildSigns } from './furnishings'
import { buildStructure, createKit } from './structure'
import { panel } from './kit'

function stoneGrain() {
  const width = 128
  const data = new Uint8Array(width ** 2 * 4)
  const random = randomGenerator(948)
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const coarse = Math.sin(x * Math.PI / 16 + Math.cos(y * Math.PI / 8))
      const mineral = Math.sin((x + y) * Math.PI / 8) * Math.cos(y * Math.PI / 32)
      const base = Math.round(240 + 4 * coarse + 3 * mineral + 7 * random())
      data.set([base, base, base - 1, 255], (y * width + x) * 4)
    }
  }
  const texture = new DataTexture(data, width, width)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function createContactMap() {
  const size = 64
  const data = new Uint8Array(size ** 2 * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot((x + .5) * 2 / size - 1, (y + .5) * 2 / size - 1)
      data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - radius ** 2) ** 2.6)], (y * size + x) * 4)
    }
  }
  const t = new DataTexture(data, size, size)
  t.magFilter = LinearFilter
  t.minFilter = LinearFilter
  t.needsUpdate = true
  return t
}

function createContacts() {
  const shadows = new StaticGeometry()
  const place = (x: number, z: number, w: number, d: number, shade: string) => {
    shadows.add(panel((u, v) => [x + (u - .5) * w, .012, z - (v - .5) * d], 1, 1),
      [0, 0, 0], shade)
  }
  for (const z of ribs) {
    for (const side of [-1, 1]) place(side * ribBaseX, z + .27, 2.3, 2.0, '#302722')
  }
  const [x, , z] = benchPoint(0)
  place(x, z, bench.r * .91, 1.48, '#261e1a')
  place(armillary.x, armillary.z + .14, 2.83, 2.56, '#302520')
  place(telescope.x, telescope.z + .20, 2.25, 2.25, '#352922')
  consoles.forEach(({ x, z }) => place(x, z + .16, 2.62, 1.8, '#332922'))
  return shadows.finish()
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
    c.fillText('SEALED', 123, y + 99)
  })
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function buildObservatory(quality: Quality) {
  const kit = createKit()
  buildStructure(kit, quality)
  buildFurnishings(kit, quality)
  const grain = stoneGrain()
  const contact = createContactMap()
  const signs = createSignAtlas()
  const low = quality === 'low'
  const vertex = { vertexColors: true }
  const lit = { ...vertex, side: DoubleSide }
  const meshes = [
    { geometry: kit.stone.finish(), material: low ? new MeshLambertMaterial({ ...lit, map: grain })
      : new MeshStandardMaterial({ ...lit, map: grain, roughnessMap: grain, roughness: .77 }) },
    { geometry: kit.trim.finish(), material: new MeshStandardMaterial({ ...lit, roughness: .41, metalness: .28 }) },
    { geometry: kit.metal.finish(), material: new MeshStandardMaterial({ ...lit, roughness: .43, metalness: .36 }) },
    { geometry: kit.panel.finish(), material: new MeshLambertMaterial(lit) },
    { geometry: kit.glow.finish(), material: new MeshBasicMaterial({ ...lit, color: '#fff0d7' }) },
    { geometry: buildSigns(), material: new MeshBasicMaterial({ map: signs, side: DoubleSide }) },
    { geometry: kit.glass.finish(), material: new MeshBasicMaterial({ ...lit, transparent: true,
      forceSinglePass: true, opacity: .067, depthWrite: false }), order: 100 },
    { geometry: createContacts(), material: new MeshBasicMaterial({ ...vertex, map: contact, transparent: true,
      opacity: .39, depthWrite: false }), order: 101 },
  ]
  return {
    meshes,
    dispose() {
      meshes.forEach(({ geometry, material }) => { geometry.dispose(); material.dispose() })
      grain.dispose()
      contact.dispose()
      signs.dispose()
    },
  }
}

export const Observatory = memo(function Observatory({ quality }: { quality: Quality }) {
  const scene = useMemo(() => buildObservatory(quality), [quality])
  useEffect(() => () => scene.dispose(), [scene])
  return <>
    <hemisphereLight args={['#f5ecdb', '#5d4f4c', 1.15]} />
    <directionalLight color="#ffd4ad" intensity={1.72} position={[8, 9, -19]} />
    <directionalLight color="#c4cce1" intensity={.91} position={[-9, 13, 5]} />
    <pointLight color="#ffc58e" intensity={17} distance={12} position={[-5.7, 2.73, 19.4]} />
    <pointLight color="#ffdab0" intensity={15} distance={10} position={[-5.5, 2.64, 13]} />
    <pointLight color="#ffdcbb" intensity={35} distance={12} position={[-7.1, 3.78, -2.2]} />
    {scene.meshes.map(({ geometry, material, order }, index) =>
      <mesh key={index} geometry={geometry} material={material} renderOrder={order} dispose={null} />)}
  </>
})
