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

export class StaticGeometry {
  private pieces: BufferGeometry[] = []

  constructor(private readonly defaultTile = false) {}

  add(geometry: BufferGeometry, position: Triplet, color: string | number, rotation: Triplet = [0, 0, 0],
    scale: Triplet = [1, 1, 1], tile = this.defaultTile,
  ) {
    geometry.applyMatrix4(new Matrix4().compose(
      new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale),
    ))
    const positions = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    const uv = geometry.getAttribute('uv')
    const tint = new Color(color)
    const colors = new Float32Array(positions.count * 3)
    for (let i = 0; i < positions.count; i++) {
      tint.toArray(colors, i * 3)
      if (tile) {
        const x = positions.getX(i)
        const y = positions.getY(i)
        const z = positions.getZ(i)
        const horizontal = Math.abs(normals.getY(i)) > 0.65
        uv.setXY(i, (Math.abs(normals.getX(i)) > 0.65 ? z : x) / 2.6, (horizontal ? z : y) / 2.6)
      }
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    this.pieces.push(geometry)
  }

  box(position: Triplet, size: Triplet, color: string | number, rotation?: Triplet, tile = this.defaultTile) {
    this.add(new BoxGeometry(1, 1, 1), position, color, rotation, size, tile)
  }

  chamferBox(position: Triplet, [width, height, depth]: Triplet, bevel: number, color: string,
    rotation?: Triplet, tile = this.defaultTile,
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
    this.add(geometry, position, color, rotation, undefined, tile)
  }

  finish() {
    const merged = mergeGeometries(this.pieces)
    for (const piece of this.pieces) piece.dispose()
    this.pieces = []
    if (!merged) throw new Error('Receiver geometry could not be merged.')
    return merged
  }
}
