import { createElement } from 'react'
import { isExitUnlocked } from '../../anomalies/anomaly'
import { boxBounds, inspectables, occluders } from '../../interactions/inspect'
import { preloadSurfaceLibrary } from '../../rendering/materials/surfaceLibrary'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldInspectable, WorldRuntimeState, WorldSceneProps } from '../types'
import { Receiver } from './Receiver'
import { ceilings, getFloors, getObstacles, portalMemoryTide } from './layout'
import { receiverSurfaces } from './receiverMaterials'

const receiverConnection = worldMetadataRegistry.receiver.connections[0]
const activeInspectables: readonly WorldInspectable[] = inspectables.filter((item) => item.id !== 'exit')
const unlockedExitTarget: WorldInspectable = {
  ...inspectables.find((item) => item.id === 'exit')!,
  name: 'Open Exit',
}
const unlockedInspectables: readonly WorldInspectable[] = inspectables.map((item) =>
  item.id === 'exit' ? unlockedExitTarget : item,
)
const portalTarget: WorldInspectable = {
  id: 'portal-memory-tide',
  name: receiverConnection.label,
  message: receiverConnection.transitionMessage,
  bounds: boxBounds(portalMemoryTide),
  connection: receiverConnection,
}
const openInspectables: readonly WorldInspectable[] = [...activeInspectables, portalTarget]

function ReceiverWorldScene({
  quality,
  operating,
  instrument,
  anomalyState,
  doorOpen,
  lampFluctuateId,
  onFocusControl,
}: WorldSceneProps) {
  return createElement(Receiver, {
    quality,
    active: operating,
    instrument,
    anomalyState,
    doorOpen,
    lampFluctuateId,
    onFocusControl,
  })
}

export const receiverWorld: WorldDefinition = {
  metadata: worldMetadataRegistry.receiver,
  Scene: ReceiverWorldScene,
  getCollision({ doorOpen }: WorldRuntimeState) {
    return {
      floors: getFloors(doorOpen),
      obstacles: getObstacles(doorOpen),
      ceilings,
      occluders,
    }
  },
  getInspectables({ doorOpen, anomalyState }: WorldRuntimeState) {
    if (doorOpen) return openInspectables
    return isExitUnlocked(anomalyState) ? unlockedInspectables : inspectables
  },
  getAmbientMix(pose, { doorOpen }) {
    return doorOpen ? Math.max(0, Math.min(1, (pose.z - 3.6) / 4.8)) : 0
  },
  preload(detailed) {
    return preloadSurfaceLibrary(receiverSurfaces, detailed)
  },
}
