import { Quaternion, Vector3, type Camera } from 'three'
import type { Player } from '../../core/player'

// The collision chart stores lateral X, normal height and negative distance north.
// Its images in world space are slabs swept along the same arc as the player's hull.
const axis = new Vector3(1, 0, 0)
const quarter = Math.PI / 2
export class Bend {
  readonly end: number
  constructor(
    readonly start: number,
    readonly radius: number,
  ) {
    if (!Number.isFinite(start) || !Number.isFinite(radius) || radius <= 3) throw new RangeError('Invalid bend')
    this.end = start - quarter * radius
  }
  angle(z: number) {
    return Math.max(0, Math.min(quarter, (this.start - z) / this.radius))
  }
  rotation(z: number, out = new Quaternion()) {
    return out.setFromAxisAngle(axis, this.angle(z))
  }
  point(x: number, h: number, z: number, out = new Vector3()) {
    if (z >= this.start) return out.set(x, h, z)
    const a = this.angle(z),
      r = this.radius - h
    return out.set(x, this.radius - r * Math.cos(a) + Math.max(0, this.end - z), this.start - r * Math.sin(a))
  }
  frame(z: number) {
    const rotation = this.rotation(z)
    const up = new Vector3(0, 1, 0).applyQuaternion(rotation)
    return {
      rotation,
      up,
      gravity: up.clone().negate(),
      forward: new Vector3(0, 0, -1).applyQuaternion(rotation),
      right: axis.clone(),
    }
  }
  // Tangential and normal components are carried unchanged in the moving frame.
  velocity(z: number, lateral: number, normal: number, north: number) {
    return new Vector3(lateral, normal, -north).applyQuaternion(this.rotation(z))
  }
}
export class ViewFrame {
  private visual = new Quaternion()
  private physical = new Quaternion()
  private previous = Infinity
  place(camera: Camera, route: Bend, p: Player, height: number, dt: number, reduced: boolean) {
    route.point(p.x, height, p.z, camera.position)
    route.rotation(p.z, this.physical)
    if (reduced || Math.abs(p.z - this.previous) > 1 || p.z >= route.start || p.z <= route.end)
      this.visual.copy(this.physical)
    else this.visual.slerp(this.physical, 1 - Math.exp(-22 * dt))
    this.previous = p.z
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    camera.quaternion.premultiply(this.visual)
    // A peripheral mask reduces optic flow without hiding footing or changing the controls.
    return reduced ? Math.sin(2 * route.angle(p.z)) : 0
  }
}
