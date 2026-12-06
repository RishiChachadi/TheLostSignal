import { Box3, Camera, Frustum, Matrix4, Ray, Vector3 } from 'three'

export const TRANSFORMED_STAIR_POSE = {
  position: [8.5, 4.2, -21.0] as const,
  rotation: [0, -0.06, Math.PI / 2] as const,
  pivot: [11.2, 0, -8.9] as const,
}

// Conservative bounding boxes for frustum-based transformation gating.
export const ORIGINAL_STAIR_BOUNDS = new Box3(
  new Vector3(6.2, -23.5, -14.0),
  new Vector3(16.2, 23.5, -3.9),
)

export const TRANSFORMED_STAIR_BOUNDS = new Box3(
  new Vector3(-15.0, -0.8, -27.2),
  new Vector3(32.0, 9.2, -14.8),
)

// Anchor points along the transformed horizontal helix for line-of-sight discovery.
export const TRANSFORMED_ANCHORS: readonly Vector3[] = [
  new Vector3(-4.0, 4.2, -21.75),
  new Vector3(8.5, 4.2, -21.0),
  new Vector3(20.0, 4.2, -20.3),
]

export class VisibilityMonitor {
  private readonly frustum = new Frustum()
  private readonly viewProj = new Matrix4()
  private readonly projected = new Vector3()
  private readonly ray = new Ray()
  private readonly direction = new Vector3()
  private readonly hit = new Vector3()

  evaluate(camera: Camera, blockers: readonly Box3[]) {
    camera.updateMatrixWorld()
    this.viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.viewProj)

    const anyPoseObserved =
      this.frustum.intersectsBox(ORIGINAL_STAIR_BOUNDS) ||
      this.frustum.intersectsBox(TRANSFORMED_STAIR_BOUNDS)

    let transformedObserved = false
    if (this.frustum.intersectsBox(TRANSFORMED_STAIR_BOUNDS)) {
      for (const anchor of TRANSFORMED_ANCHORS) {
        this.projected.copy(anchor).project(camera)
        if (
          Math.abs(this.projected.x) > 0.85 ||
          Math.abs(this.projected.y) > 0.85 ||
          this.projected.z < -1 ||
          this.projected.z > 1
        ) {
          continue
        }
        const distanceToAnchor = camera.position.distanceTo(anchor)
        this.direction.copy(anchor).sub(camera.position).normalize()
        this.ray.set(camera.position, this.direction)
        let blocked = false
        for (const blocker of blockers) {
          if (this.ray.intersectBox(blocker, this.hit) && camera.position.distanceTo(this.hit) < distanceToAnchor) {
            blocked = true
            break
          }
        }
        if (!blocked) {
          transformedObserved = true
          break
        }
      }
    }

    return { anyPoseObserved, transformedObserved }
  }
}
