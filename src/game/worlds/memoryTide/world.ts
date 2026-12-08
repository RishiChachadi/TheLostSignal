import { createElement } from 'react'
import { boxBounds } from '../../interactions/inspect'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldInspectable } from '../types'
import { MemoryTide } from './MemoryTide'
import { centralPlinthMarker, courtyardCeilings, courtyardFloors, courtyardObstacles, returnPortalBox } from './layout'
import { courtyardWalls } from './layout'

const returnConnection = worldMetadataRegistry['memory-tide'].connections[0]

const inspectables: readonly WorldInspectable[] = [
  {
    id: 'portal-receiver',
    name: returnConnection.label,
    message: returnConnection.transitionMessage,
    bounds: boxBounds(returnPortalBox),
    connection: returnConnection,
  },
  {
    id: 'discovery-stepwell-plinth',
    name: 'Carved Stepwell Plinth',
    message: 'Warm sandstone steps descending into shallow water.',
    bounds: boxBounds(centralPlinthMarker),
    discoveryId: 'stepwell-plinth',
  },
]

const occluders = courtyardWalls.map(boxBounds)

export const memoryTideWorld: WorldDefinition = {
  metadata: worldMetadataRegistry['memory-tide'],
  Scene: ({ quality }) => createElement(MemoryTide, { quality }),
  getCollision() {
    return {
      floors: courtyardFloors,
      obstacles: courtyardObstacles,
      ceilings: courtyardCeilings,
      occluders,
    }
  },
  getInspectables() {
    return inspectables
  },
  getAmbientMix(pose) {
    // Soft water resonance peaks gently near the central stepwell basin.
    const dist = Math.hypot(pose.x, pose.z - 0.5)
    return Math.max(0.25, Math.min(0.85, 1 - dist / 14))
  },
}
