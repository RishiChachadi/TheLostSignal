import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Path, Quaternion, Shape, TubeGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from './layout'

const up = new Vector3(0, 1, 0)

export function rod(batch: StaticGeometry, from: Triplet, to: Triplet, radius: number, color: string, sides = 8, endRadius = radius) {
  const start = new Vector3(...from)
  const end = new Vector3(...to)
  const axis = end.clone().sub(start)
  const geometry = new CylinderGeometry(endRadius, radius, axis.length(), sides)
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()))
  batch.add(geometry, start.lerp(end, 0.5).toArray(), color)
}

export function pipe(batch: StaticGeometry, points: Triplet[], radius: number, color: string, segments = 13) {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
  batch.add(new TubeGeometry(path, segments, radius, 5), [0, 0, 0], color)
}

export function axial(batch: StaticGeometry, at: Triplet, radius: number, depth: number, color: string, sides = 12) {
  batch.add(new CylinderGeometry(radius, radius, depth, sides), at, color, [0, 0, Math.PI / 2])
}

export function rounded(batch: StaticGeometry, at: Triplet, size: Triplet, radius: number, color: string,
  rotation?: Triplet, segments = 2,
) {
  const geometry = new RoundedBoxGeometry(...size, segments, radius)
  // StaticGeometry merges indexed sources into each existing finish batch.
  geometry.setIndex(Array.from({ length: geometry.getAttribute('position').count }, (_, index) => index))
  batch.add(geometry, at, color, rotation)
}

function outline(path: Shape | Path, width: number, height: number, radius: number) {
  const x = width / 2
  const y = height / 2
  path.moveTo(-x + radius, -y)
  path.lineTo(x - radius, -y)
  path.quadraticCurveTo(x, -y, x, -y + radius)
  path.lineTo(x, y - radius)
  path.quadraticCurveTo(x, y, x - radius, y)
  path.lineTo(-x + radius, y)
  path.quadraticCurveTo(-x, y, -x, y - radius)
  path.lineTo(-x, -y + radius)
  path.quadraticCurveTo(-x, -y, -x + radius, -y)
  path.closePath()
}

export function roundedFrame(batch: StaticGeometry, at: Triplet, width: number, height: number,
  opening: [number, number], depth: number, radius: number, color: string,
) {
  const face = new Shape()
  const hole = new Path()
  outline(face, width, height, radius)
  outline(hole, opening[0], opening[1], radius * 0.58)
  face.holes.push(hole)
  const geometry = new ExtrudeGeometry(face, {
    depth, curveSegments: 4, bevelEnabled: true, bevelSegments: 1, bevelThickness: 0.0025, bevelSize: 0.0025,
  })
  geometry.translate(0, 0, -depth / 2)
  geometry.setIndex(Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i))
  batch.add(geometry, at, color, [0, Math.PI / 2, 0])
}
