import { createElement } from 'react'
import { Box3, Vector3 } from 'three'
import { boxBounds } from '../../interactions/inspect'
import { preloadSurfaceLibrary } from '../../rendering/materials/surfaceLibrary'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldInspectable, WorldRuntimeState, WorldSceneProps } from '../types'
import { MemoryTide } from './MemoryTide'
import {
  BASIN_BOUNDS, courtyardCeilings, courtyardFloors, courtyardObstacles, departureGateBox,
  gatheringInspectBox, paperBoatBox, perimeterWalls, returnPortalBox, WATER_Y,
} from './layout'
import { courtyardSurfaces } from './memoryTideMaterials'

const returnConnection = worldMetadataRegistry['memory-tide'].connections[0]
const coldStorageConnection = worldMetadataRegistry['memory-tide'].connections[1]

const basePortal: WorldInspectable = {
  id: 'portal-receiver',
  name: returnConnection.label,
  message: returnConnection.transitionMessage,
  bounds: boxBounds(returnPortalBox),
  connection: returnConnection,
}

const gatheringTarget: WorldInspectable = {
  id: 'discovery-gathering-bench',
  name: 'Gathering Bench',
  message: 'Warm stone after afternoon rain. Two earthenware cups cool beside a torn note—talking about nothing important until dusk.',
  bounds: boxBounds(gatheringInspectBox),
  discoveryId: 'memory-courtyard-fragment',
  cue: 'memory',
}

const boatTargetUnreleased: WorldInspectable = {
  id: 'interact-paper-boat',
  name: 'Release Paper Boat',
  message: 'A folded paper boat beside the water step. You set it gently onto the shallow current.',
  bounds: boxBounds(paperBoatBox),
  discoveryId: 'boat-released',
  cue: 'memory',
}

const boatTargetReleased: WorldInspectable = {
  ...boatTargetUnreleased,
  name: 'Paper Boat',
  message: 'The folded boat floats peacefully across the sunlit basin.',
  cue: undefined,
}

const departureLocked: WorldInspectable = {
  id: 'portal-cold-storage',
  name: 'Cold Storage Threshold',
  message: 'Cool air stirs beyond the southern arch. Take time to explore the basin and colonnade first.',
  bounds: boxBounds(departureGateBox),
}

const departureReady: WorldInspectable = {
  id: 'portal-cold-storage',
  name: coldStorageConnection.label,
  message: coldStorageConnection.transitionMessage,
  bounds: boxBounds(departureGateBox),
  connection: coldStorageConnection,
}

const pavilionOverlook: WorldInspectable = {
  id: 'discovery-pavilion-overlook',
  name: 'Upper Pavilion Gallery',
  message: 'Two storeys above the water, footsteps, ripples, and sunlight settle into quiet symmetry.',
  bounds: new Box3().setFromCenterAndSize(new Vector3(0, 4.7, 0), new Vector3(1.8, 1.4, 1.8)),
  discoveryId: 'pavilion-overlook',
}

const occluders = perimeterWalls.map(boxBounds)

function MemoryTideScene({ quality, worldDiscoveries, playerPoseRef }: WorldSceneProps) {
  const boatReleased = Boolean(worldDiscoveries?.includes('boat-released'))
  return createElement(MemoryTide, { quality, boatReleased, playerPoseRef })
}

export const memoryTideWorld: WorldDefinition = {
  metadata: worldMetadataRegistry['memory-tide'],
  Scene: MemoryTideScene,
  getCollision() {
    return {
      floors: courtyardFloors,
      obstacles: courtyardObstacles,
      ceilings: courtyardCeilings,
      occluders,
    }
  },
  getInspectables({ worldDiscoveries = [] }: WorldRuntimeState) {
    const boatReleased = worldDiscoveries.includes('boat-released')
    const memoryFound = worldDiscoveries.includes('memory-courtyard-fragment')
    return [
      basePortal,
      boatReleased ? boatTargetReleased : boatTargetUnreleased,
      gatheringTarget,
      pavilionOverlook,
      boatReleased && memoryFound ? departureReady : departureLocked,
    ]
  },
  getAmbientMix(pose) {
    const insideBasin =
      pose.x >= BASIN_BOUNDS.minX && pose.x <= BASIN_BOUNDS.maxX &&
      pose.z >= BASIN_BOUNDS.minZ && pose.z <= BASIN_BOUNDS.maxZ
    if (insideBasin && pose.y < WATER_Y) return 0.72
    const dist = Math.hypot(pose.x, pose.z)
    return Math.max(0.28, Math.min(0.68, 1 - dist / 24))
  },
  preload(detailed) {
    return preloadSurfaceLibrary(courtyardSurfaces, detailed)
  },
}
