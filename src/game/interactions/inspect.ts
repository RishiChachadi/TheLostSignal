import { artifacts, type Artifact } from '../../content/artifacts'
import { Box3, Ray, Vector3 } from 'three'
import type { AnomalyState } from '../anomalies/anomaly'
import { receiverTransmission } from '../signal/transmissions'
import { artifactPlacements, cabinet, exitInspection, radio, sightBlockers, type Box } from '../worlds/receiver/layout'

export const INTERACTION_RANGE = 2

export interface Inspectable {
  id: string
  name: string
  message: string
  bounds: Box3
  artifact?: Artifact
}

export function boxBounds([center, size]: Box) {
  return new Box3().setFromCenterAndSize(new Vector3(...center), new Vector3(...size))
}

export const inspectables: readonly Inspectable[] = [
  { id: 'receiver', name: 'Receiver', message: 'Carrier detected. Source unresolved.', bounds: boxBounds(radio) },
  { id: 'archive', name: 'Archive Cabinet', message: 'The cabinet holds empty folders and a blank transmission log.', bounds: boxBounds(cabinet) },
  { id: 'exit', name: 'Exit', message: 'The next transmission has not yet been recovered.', bounds: boxBounds(exitInspection) },
  ...artifacts.flatMap((artifact) => {
    const placement = artifactPlacements[artifact.id]
    return placement ? [{ id: `artifact-${artifact.id}`, name: artifact.name, message: '',
      bounds: boxBounds(placement), artifact }] : []
  }),
]

export function inspectionMessage(
  id: string,
  recoveredIds: readonly string[],
  anomalyState: AnomalyState = 'dormant',
  doorOpen = false,
  hasPersonalRecords = false,
) {
  const recovered = recoveredIds.includes(receiverTransmission.id)
  if (id === 'receiver') {
    if (!recovered) return 'Carrier detected. Source unresolved.'
    if (anomalyState === 'transformed') {
      return 'Transmission 001 locked. A low resonance echoes beyond the observation bay.'
    }
    return 'Transmission 001 locked. Origin: Earth, 2026. Record incomplete.'
  }
  if (id === 'archive') {
    if (!recovered) {
      return hasPersonalRecords
        ? 'Personal artifact records are available in the archive. The transmission log is blank.'
        : 'The cabinet holds empty folders and a blank transmission log.'
    }
    if (anomalyState === 'discovered' || anomalyState === 'resolved') {
      return 'Transmission 001 and Anomaly 001 are logged in the archive. Reference geometry: invalid.'
    }
    if (anomalyState === 'transformed') {
      return 'Transmission 001 is logged. External reference mismatch outside the observation bay.'
    }
    return hasPersonalRecords
      ? 'Transmission 001 and personal artifact records are available in the archive.'
      : 'Transmission 001 is logged in the archive. The remaining folders are empty.'
  }
  if (doorOpen) return 'The passage lies open.'
  if (anomalyState === 'discovered' || anomalyState === 'resolved') return 'Bulkhead unlocked.'
  if (anomalyState === 'transformed') {
    return 'The bulkhead remains sealed. Something beyond the observation bay has shifted.'
  }
  return 'The next transmission has not yet been recovered.'
}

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
