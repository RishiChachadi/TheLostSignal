import * as T from 'three'
import { lights } from './layout'
import type { Quality } from '../../state/settings'

export type P = [number, number, number]
export type Finish = 'stone' | 'wood' | 'metal' | 'glow' | 'shade'
export const iron = 0x343338,
  trim = 0x63584b,
  silver = 0xb0aaa0,
  dark = 0x19191e
const up = new T.Vector3(0, 1, 0)
const point = new T.Vector3(),
  normal = new T.Vector3(),
  tint = new T.Color()
const matrix = new T.Matrix4(),
  q = new T.Quaternion(),
  scale = new T.Vector3()
const basis = new T.Matrix3()

// Bake local illumination and metre-scale projection while appending indexed primitives.
class Batch {
  constructor(readonly lamps = lights) {}
  p: number[] = []
  uv: number[] = []
  c: number[] = []
  i: number[] = []
  add(g: T.BufferGeometry, pos: P, size: P, color: number, finish: Finish, rotation?: T.Quaternion, gain = 1) {
    matrix.compose(point.set(...pos), rotation ?? q.identity(), scale.set(...size))
    basis.getNormalMatrix(matrix)
    tint.setHex(color).multiplyScalar(gain)
    const offset = this.p.length / 3,
      { position, normal: n } = g.attributes
    for (let j = 0; j < position.count; j++) {
      point.fromBufferAttribute(position, j).applyMatrix4(matrix)
      normal.fromBufferAttribute(n, j).applyMatrix3(basis).normalize()
      const { x, y, z } = point
      this.p.push(x, y, z)
      this.uv.push((Math.abs(normal.x) > 0.66 ? z : x) * 0.55, (Math.abs(normal.y) > 0.66 ? z : y) * 0.55)
      let r = 1,
        b = 1,
        a = 1
      if (finish !== 'glow' && finish !== 'shade') {
        const ambient =
          (0.79 + 0.33 * normal.y + 0.13 * normal.z) * (0.36 + 0.64 * Math.min(1, Math.max(0, y * 1.42)))
        r = 0.127 * ambient
        a = 0.152 * ambient
        b = 0.186 * ambient
        for (const [lx, ly, lz, lr, lg, lb, power] of this.lamps) {
          const dx = lx - x,
            dy = ly - y,
            dz = lz - z
          const d = dx * dx + dy * dy + dz * dz
          if (d > 64) continue
          const f =
            power *
            (1 / (0.36 + d) - 1 / 64.36) *
            (0.11 + 0.89 * Math.max(0, (normal.x * dx + normal.y * dy + normal.z * dz) / Math.sqrt(0.001 + d)))
          r += lr * f
          a += lg * f
          b += lb * f
        }
      }
      // Contact falloff at the foundation, under the belt course and eaves.
      let ao = 1
      if (finish === 'stone' || finish === 'wood') {
        if (y < 0.095) ao = Math.min(1, 0.26 + Math.abs(3.4 - Math.abs(x)) * 0.9)
        if (Math.abs(normal.x) > 0.8) {
          ao *= 1 - 0.45 * Math.exp(-Math.abs(y - 2.83) * 3) - 0.34 * Math.exp(-Math.abs(y - 5.66) * 4)
          ao *= 1 - 0.54 * Math.exp(-Math.abs(y - 0.21) * 4)
        }
      }
      // Broad finish variation in metres, baked into the existing colour attribute.
      const runoff = .5 + .5 * Math.sin(x * 2.73 + z * 6.8 + .61 * Math.sin(z * 2.9))
      const mineral = .5 + .5 * Math.sin(.83 * x + 2.1 * y + 1.7 * z)
      const weather = finish === 'stone'
        ? 1 - .095 * runoff ** 3 * Math.abs(normal.x + normal.z) - .052 * mineral
        : finish === 'metal' ? 1 - .038 * mineral : 1
      this.c.push(tint.r * r * ao * weather, tint.g * a * ao * weather, tint.b * b * ao * weather)
    }
    for (const index of g.index!.array) this.i.push(offset + index)
  }
  finish() {
    const g = new T.BufferGeometry()
    for (const [key, list, width] of [
      ['position', this.p, 3],
      ['color', this.c, 3],
      ['uv', this.uv, 2],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(list, width))
    g.setIndex(this.i)
    return g
  }
}
export class Kit {
  batches: Record<Finish, Batch>
  shapes = new Map<string, T.BufferGeometry>()
  halos: { pos: P; size: number; color: number }[] = []
  quality: Quality
  constructor(quality: Quality, lamps = lights) {
    this.batches = {
      stone: new Batch(lamps),
      wood: new Batch(lamps),
      metal: new Batch(lamps),
      glow: new Batch(lamps),
      shade: new Batch(lamps),
    }
    this.quality = quality
  }
  get low() {
    return this.quality === 'low'
  }
  shape(id: string, make: () => T.BufferGeometry) {
    if (!this.shapes.has(id)) this.shapes.set(id, make())
    return this.shapes.get(id)!
  }
  box(pos: P, size: P, c: number, f: Finish = 'metal', rot?: P, gain = 1) {
    const dense = f === 'stone' && size[0] < 1 && size[1] > 0.3
    const step = dense ? (this.low ? 0.86 : 0.35) : 2
    const segments = size.map((v) => Math.min(15, Math.ceil(v / step))) as P
    const g = this.shape('box' + segments, () => new T.BoxGeometry(1, 1, 1, ...segments))
    this.batches[f].add(
      g,
      pos,
      size,
      c,
      f,
      rot ? new T.Quaternion().setFromEuler(new T.Euler(...rot)) : undefined,
      gain,
    )
  }
  rod(a: P, b: P, r: number, c = iron, n = 6, ratio = 1, f: Finish = 'metal') {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = this.shape('rod' + n + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n))
    this.batches[f].add(
      g,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [r, v.length(), r],
      c,
      f,
      q.setFromUnitVectors(up, v.normalize()),
    )
  }
  ring(pos: P, r: number, t: number, c: number, rot: P = [0, Math.PI / 2, 0]) {
    const g = this.shape('ring' + r + '/' + t, () => new T.TorusGeometry(r, t, 6, this.low ? 20 : 40))
    this.batches.metal.add(g, pos, [1, 1, 1], c, 'metal', q.setFromEuler(new T.Euler(...rot)))
  }
  cable(a: P, b: P, sag: number, r = 0.013, n = this.low ? 6 : 14, c = dark) {
    let p = a
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const next: P = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag,
        a[2] + (b[2] - a[2]) * t,
      ]
      this.rod(p, next, r, c, 4)
      p = next
    }
  }
  shadow(x: number, y: number, z: number, w: number, d: number) {
    this.rod([x, y, z], [x, y + 0.002, z], 0.5, 0x050504, 12, 1, 'shade')
    const p = this.batches.shade.p
    for (let i = p.length - 3 * this.shapes.get('rod12/1')!.attributes.position.count; i < p.length; i += 3) {
      p[i] = x + (p[i] - x) * w
      p[i + 2] = z + (p[i + 2] - z) * d
    }
  }
}
