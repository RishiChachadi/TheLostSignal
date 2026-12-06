import { useEffect, useMemo } from 'react'
import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, RGBAFormat } from 'three'
import { cabinet, chair, desk, floors, horizontalBounds, parapets, walls } from './layout'

type Shadow = [x: number, y: number, z: number, width: number, depth: number, strength: number]

function buildShadows(refined: boolean) {
  const floor = 0.0035
  const top = 0.847
  const shadows: Shadow[] = [
    [desk[0][0], floor, desk[0][2], 1.78, 2.67, 0.53],
    [-5.01, floor, -1.57, 1.31, 0.78, 0.65],
    [-5.01, floor, 0.01, 1.31, 0.76, 0.65],
    [chair[0][0], floor, chair[0][2], 0.98, 0.90, 0.54],
    [cabinet[0][0], floor, cabinet[0][2], 2.66, 0.88, 0.58],
    [3.25, floor, 4.14, 2.48, 0.52, 0.38],
    [5.52, floor, 1.65, 0.54, 0.54, 0.49],
    [-5.44, floor, -0.57, 0.55, 0.48, 0.56],
    [-5.10, top, -1.33, 0.80, 1.23, 0.65],
    [-5.27, top, 0.15, 0.39, 0.39, 0.53],
    [-4.67, top, -0.64, 0.41, 0.48, 0.46],
    [-5.12, top, -0.61, 0.17, 0.17, 0.53],
    [-4.71, top, -0.22, 0.19, 0.17, 0.47],
    [-4.71, top, 0.047, 0.19, 0.17, 0.47],
    [-4.75, top, 0.24, 0.28, 0.29, 0.47],
  ]
  for (const [[x, y, z], [width, height, depth]] of [...walls, ...parapets]) {
    if (y - height / 2 > 0.02) continue
    const alongX = width > depth
    // Overlap about half the decal into the solid for a fade away from the junction.
    const spread = alongX ? 0.76 : 0.65
    const length = alongX ? width : depth
    const sections = Math.max(1, Math.ceil(length / 2.6))
    for (let step = 0; step < sections; step++) {
      const along = length * ((step + 0.5) / sections - 0.5)
      const overlap = length / sections + 0.44
      shadows.push([x + (alongX ? along : 0), floor, z + (alongX ? 0 : along),
        alongX ? overlap : spread, alongX ? spread : overlap, 0.39])
    }
  }
  if (refined) {
    for (let foot = 0; foot < 5; foot++) {
      const angle = foot * Math.PI * 2 / 5
      shadows.push([chair[0][0] + Math.cos(angle) * 0.268, floor, chair[0][2] + Math.sin(angle) * 0.268,
        0.21, 0.18, 0.57])
    }
    shadows.push([-4.92, top, -1.18, 0.67, 1.16, 0.25], [-4.65, top, -0.60, 0.36, 0.42, 0.24])
  }
  const positions: number[] = []
  const colors: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const desktop = horizontalBounds(desk)
  for (const [x, y, z, width, depth, opacity] of shadows) {
    // Clipping preserves the falloff coordinates and prevents decals floating beyond the parapets.
    for (const bounds of y === floor ? floors : [desktop]) {
      const left = Math.max(x - width / 2, bounds.minX)
      const right = Math.min(x + width / 2, bounds.maxX)
      const north = Math.max(z - depth / 2, bounds.minZ)
      const south = Math.min(z + depth / 2, bounds.maxZ)
      if (right <= left || south <= north) continue
      const i = positions.length / 3
      for (const [px, pz] of [[left, north], [left, south], [right, south], [right, north]]) {
        positions.push(px, y, pz)
        uv.push((px - x) / width + 0.5, (pz - z) / depth + 0.5)
        colors.push(1, 1, 1, opacity)
      }
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return geometry
}

function shadowTexture() {
  const size = 64
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = Math.abs(2 * x / (size - 1) - 1)
      const v = Math.abs(2 * y / (size - 1) - 1)
      const distance = Math.pow(u ** 4 + v ** 4, 0.25)
      const alpha = Math.max(0, 1 - distance * distance)
      pixels.set([255, 255, 255, Math.round(255 * alpha * alpha)], (y * size + x) * 4)
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function ContactShadows({ refined = false }: { refined?: boolean }) {
  const geometry = useMemo(() => buildShadows(refined), [refined])
  const texture = useMemo(shadowTexture, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh geometry={geometry} renderOrder={1}>
    <meshBasicMaterial map={texture} color="#100e0d" vertexColors transparent depthWrite={false}
      polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
  </mesh>
}
