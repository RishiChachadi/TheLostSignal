import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from '../receiver/layout'

export function panel(point: (u: number, v: number) => Triplet, columns: number, rows: number,
  uvScale: readonly [number, number] = [1, 1]) {
  const xyz: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      xyz.push(...point(col / columns, row / rows))
      uv.push(col / columns * uvScale[0], row / rows * uvScale[1])
      if (row && col) {
        const d = row * (columns + 1) + col
        const c = d - 1
        const b = d - columns - 1
        const a = b - 1
        index.push(a, b, c, b, d, c)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

/** Sweep a rectangular frame along four matching curved faces. */
export function band(batch: StaticGeometry, point: (t: number, width: number, thickness: number) => Triplet,
  segments: number, color: string) {
  const edges = [[0, 0], [1, 0], [1, 1], [0, 1]] as const
  edges.forEach(([a, b], i) => {
    const [c, d] = edges[(i + 1) % edges.length]
    batch.add(panel((t, v) => point(t, a + (c - a) * v, b + (d - b) * v), segments, 1),
      [0, 0, 0], color)
  })
  batch.add(panel((u, v) => point(0, u, v), 1, 1), [0, 0, 0], color)
  batch.add(panel((u, v) => point(1, v, u), 1, 1), [0, 0, 0], color)
}

export function annulus(batch: StaticGeometry, center: Triplet, radius: number, width: number, depth: number,
  start: number, end: number, segments: number, color: string) {
  band(batch, (t, w, d) => {
    const a = start + (end - start) * t
    const r = radius + width * w
    return [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a), center[2] + depth * (d - 0.5)]
  }, segments, color)
}

export function connector(batch: StaticGeometry, start: Triplet, end: Triplet, width: number, depth: number, color: string) {
  const a = new Vector3(...start)
  const b = new Vector3(...end)
  const delta = b.clone().sub(a)
  const direction = delta.clone().normalize()
  const tangent = new Vector3(0, 0, 1).cross(direction)
  if (tangent.lengthSq() < 0.001) tangent.set(1, 0, 0)
  tangent.normalize()
  const normal = tangent.clone().cross(direction)
  band(batch, (u, w, d) => a.clone().addScaledVector(delta, u)
    .addScaledVector(tangent, width * (w - 0.5))
    .addScaledVector(normal, depth * (d - 0.5)).toArray(), 1, color)
}
