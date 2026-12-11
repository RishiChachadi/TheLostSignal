import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function paintGeometry(geom: BufferGeometry, hex: string) {
  const count = geom.attributes.position.count
  const c = new Color(hex)
  const cols = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    cols[i * 3] = c.r
    cols[i * 3 + 1] = c.g
    cols[i * 3 + 2] = c.b
  }
  geom.setAttribute('color', new BufferAttribute(cols, 3))
}

export class Collector {
  readonly list: BufferGeometry[] = []

  push(geom: BufferGeometry, color?: string) {
    if (color) paintGeometry(geom, color)
    if (!geom.index) geom.setIndex(Array.from({ length: geom.attributes.position.count }, (_, i) => i))
    this.list.push(geom)
  }

  box(pos: readonly [number, number, number], size: readonly [number, number, number], color?: string) {
    const g = new BoxGeometry(size[0], size[1], size[2])
    g.translate(pos[0], pos[1], pos[2])
    this.push(g, color)
  }

  cyl(
    pos: readonly [number, number, number],
    rt: number,
    rb: number,
    h: number,
    segs: number,
    rot?: readonly [number, number, number],
    color?: string,
  ) {
    const g = new CylinderGeometry(rt, rb, h, segs)
    if (rot) {
      g.rotateX(rot[0])
      g.rotateY(rot[1])
      g.rotateZ(rot[2])
    }
    g.translate(pos[0], pos[1], pos[2])
    this.push(g, color)
  }

  merge(): BufferGeometry | null {
    if (!this.list.length) return null
    const merged = mergeGeometries(this.list)
    for (const geometry of this.list) geometry.dispose()
    return merged
  }
}
