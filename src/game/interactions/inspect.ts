import { Box3, Ray, Vector3 } from 'three'
import { cabinet, exitInspection, radio, sightBlockers, type Box } from '../worlds/receiver/layout'

export const INTERACTION_RANGE = 2

export interface Inspectable {
  id: string
  name: string
  message: string
  bounds: Box3
}

export function boxBounds([center, size]: Box) {
  return new Box3().setFromCenterAndSize(new Vector3(...center), new Vector3(...size))
}

export const inspectables: readonly Inspectable[] = [
  { id: 'receiver', name: 'Receiver', message: 'Carrier detected. Source unresolved.', bounds: boxBounds(radio) },
  { id: 'archive', name: 'Archive Cabinet', message: 'The cabinet holds empty folders and a blank transmission log.', bounds: boxBounds(cabinet) },
  { id: 'exit', name: 'Exit', message: 'The next transmission has not yet been recovered.', bounds: boxBounds(exitInspection) },
]

export const occluders = sightBlockers.map(boxBounds)
const hit = new Vector3()

export function findInspectable(ray: Ray, targets: readonly Inspectable[], blockers: readonly Box3[],
  maxDistance = INTERACTION_RANGE,
): Inspectable | null {
  let closest = maxDistance
  for (const blocker of blockers) {
    if (ray.intersectBox(blocker, hit)) closest = Math.min(closest, ray.origin.distanceTo(hit))
  }
  let target: Inspectable | null = null
  for (const candidate of targets) {
    if (!ray.intersectBox(candidate.bounds, hit)) continue
    const distance = ray.origin.distanceTo(hit)
    if (distance <= maxDistance && distance <= closest && (!target || distance < closest)) {
      target = candidate
      closest = distance
    }
  }
  return target
}
