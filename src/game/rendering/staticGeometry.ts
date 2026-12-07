import {
  BoxGeometry, BufferGeometry, Color, Euler, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Quaternion, Shape, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Triplet } from '../worlds/receiver/layout'

export function randomGenerator(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export interface SurfaceProjection {
  metres: readonly [number, number]
  alongZ?: boolean
  stagger?: boolean
}

function tileSurface(geometry: BufferGeometry, anchor: Triplet, projection: SurfaceProjection) {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  const [width, height] = projection.metres
  // Offsets are per piece, so joined slab faces can reuse a map without a visible grid of repeats.
  const offset = projection.stagger ? randomGenerator((anchor[0] * 1987 + anchor[1] * 527 + anchor[2] * 7919) | 0) : () => 0
  const offsetU = offset()
  const offsetV = offset()
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i)
    const nx = normals.getX(i), ny = normals.getY(i), nz = normals.getZ(i)
    let u = x * Math.sign(nz)
    let v = y
    if (Math.abs(ny) >= Math.max(Math.abs(nx), Math.abs(nz))) {
      u = projection.alongZ ? z : x
      v = projection.alongZ ? x * Math.sign(ny) : -z * Math.sign(ny)
    } else if (Math.abs(nx) >= Math.abs(nz)) {
      u = projection.alongZ ? z : -z * Math.sign(nx)
      v = projection.alongZ ? -y * Math.sign(nx) : y
    }
    uv.setXY(i, u / width + offsetU, v / height + offsetV)
  }
}

export class StaticGeometry {
  private pieces: BufferGeometry[] = []

  constructor(private readonly projection?: SurfaceProjection) {}

  add(geometry: BufferGeometry, position: Triplet, color: string | number, rotation: Triplet = [0, 0, 0],
    scale: Triplet = [1, 1, 1],
  ) {
    geometry.applyMatrix4(new Matrix4().compose(
      new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale),
    ))
    const positions = geometry.getAttribute('position')
    const tint = new Color(color)
    const colors = new Float32Array(positions.count * 3)
    for (let i = 0; i < positions.count; i++) tint.toArray(colors, i * 3)
    if (this.projection) tileSurface(geometry, position, this.projection)
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    this.pieces.push(geometry)
  }

  box(position: Triplet, size: Triplet, color: string | number, rotation?: Triplet) {
    this.add(new BoxGeometry(1, 1, 1), position, color, rotation, size)
  }

  chamferBox(position: Triplet, [width, height, depth]: Triplet, bevel: number, color: string,
    rotation?: Triplet,
  ) {
    const x = width / 2 - bevel
    const y = height / 2 - bevel
    const coreDepth = depth - 2 * bevel
    const section = new Shape()
    section.moveTo(-x, -y)
    section.lineTo(x, -y)
    section.lineTo(x, y)
    section.lineTo(-x, y)
    section.closePath()
    const geometry = new ExtrudeGeometry(section, {
      depth: coreDepth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1,
    })
    geometry.translate(0, 0, -coreDepth / 2)
    geometry.setIndex(Array.from({ length: geometry.getAttribute('position').count }, (_, index) => index))
    this.add(geometry, position, color, rotation)
  }

  get triangleCount() {
    return this.pieces.reduce((count, geometry) => count
      + (geometry.index?.count ?? geometry.getAttribute('position').count) / 3, 0)
  }

  finish() {
    const merged = mergeGeometries(this.pieces)
    for (const piece of this.pieces) piece.dispose()
    this.pieces = []
    if (!merged) throw new Error('Receiver geometry could not be merged.')
    return merged
  }
}
