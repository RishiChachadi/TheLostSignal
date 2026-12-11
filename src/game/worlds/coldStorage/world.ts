import { createElement } from 'react'
import { boxBounds } from '../../interactions/inspect'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldInspectable, WorldRuntimeState, WorldSceneProps } from '../types'
import { ColdStorage } from './ColdStorage'
import { preloadColdStorageSurfaces } from './coldStorageMaterials'
import {
  anomalyDepartureBox, archiveDeskBox, acousticGuitarBox, coldStorageCeilings, coldStorageFloors,
  coldStorageObstacles, coldStorageWallBoxes, frozenVaultBox, observationBenchBox,
  restorationBenchBox, returnMemoryTideBox, tapeRecorderBox,
} from './layout'

const returnConnection = worldMetadataRegistry['cold-storage'].connections[0]

const returnPortal: WorldInspectable = {
  id: 'portal-memory-tide',
  name: returnConnection.label,
  message: returnConnection.transitionMessage,
  bounds: boxBounds(returnMemoryTideBox),
  connection: returnConnection,
}

const restorationBefore: WorldInspectable = {
  id: 'interact-restoration',
  name: 'Restore Frozen Records',
  message: 'A frost-rimmed reel and waterlogged notebook rest beside the warm lamp. You turn up the heat and steady the tape.',
  bounds: boxBounds(restorationBenchBox),
  discoveryId: 'cold-restoration-bench',
  cue: 'restoration',
}

const restorationAfter: WorldInspectable = {
  ...restorationBefore,
  name: 'Restoration Workstation',
  message: 'The thaw lamp glows steadily. Handwritten margins on the restored tape sleeve read: "Kept in case we ever came back."',
  cue: undefined,
}

const tapeRecorderTarget: WorldInspectable = {
  id: 'discovery-tape-recorder',
  name: 'Vintage Tape Recorder',
  message: 'A quarter-inch reel-to-reel deck paused mid-phrase—an unfinished guitar chord progression and quiet room hiss.',
  bounds: boxBounds(tapeRecorderBox),
  discoveryId: 'cold-tape-fragment',
  cue: 'restoration',
}

const guitarTarget: WorldInspectable = {
  id: 'discovery-acoustic-guitar',
  name: 'Acoustic Guitar',
  message: 'Six nylon and steel strings gone flat in the cold. A capo still rests on the fourth fret.',
  bounds: boxBounds(acousticGuitarBox),
  discoveryId: 'cold-guitar-fragment',
  cue: 'memory',
}

const archiveDeskTarget: WorldInspectable = {
  id: 'discovery-unfinished-blueprints',
  name: 'Archive Work Desk',
  message: 'Sketches for half-built receivers, crossed-out equations, and a cold ceramic mug left beside an open notebook.',
  bounds: boxBounds(archiveDeskBox),
  discoveryId: 'cold-blueprint-fragment',
  cue: 'paper',
}

const frozenVaultTarget: WorldInspectable = {
  id: 'discovery-frozen-vault',
  name: 'Frozen Records Vault',
  message: 'Steel racks lined with labelled cardboard boxes—projects paused not from failure, only from choosing another road.',
  bounds: boxBounds(frozenVaultBox),
  discoveryId: 'cold-vault-records',
  cue: 'shuffle',
}

const observationBenchTarget: WorldInspectable = {
  id: 'interact-observation-bench',
  name: 'Sit on Observation Bench',
  message: 'Cold timber overlooking the valley. Snow drifts quietly across the ridges while nothing demands an answer.',
  bounds: boxBounds(observationBenchBox),
  discoveryId: 'cold-mountain-overlook',
  seat: {
    position: [5.9, 1.18, 16.52],
    target: [18.0, 2.8, 56.0],
    label: 'Watching snowfall over the alpine valley',
  },
}

const anomalyLocked: WorldInspectable = {
  id: 'portal-anomaly',
  name: 'East Rock Tunnel',
  message: 'Cold mist drifts from the timbered tunnel. Take time inside the archive and at the overlook before moving on.',
  bounds: boxBounds(anomalyDepartureBox),
}

const anomalyReady: WorldInspectable = {
  id: 'portal-anomaly',
  name: 'The Anomaly Threshold',
  message: 'Beyond this timbered tunnel, gravity and architecture begin to bend. The Anomaly opens in the next chapter.',
  bounds: boxBounds(anomalyDepartureBox),
}

const occluders = coldStorageWallBoxes.map(boxBounds)

function ColdStorageScene({ quality, worldDiscoveries }: WorldSceneProps) {
  const restored = Boolean(worldDiscoveries?.includes('cold-restoration-bench'))
  return createElement(ColdStorage, { quality, restored })
}

export const coldStorageWorld: WorldDefinition = {
  metadata: worldMetadataRegistry['cold-storage'],
  Scene: ColdStorageScene,
  getCollision() {
    return {
      floors: coldStorageFloors,
      obstacles: coldStorageObstacles,
      ceilings: coldStorageCeilings,
      occluders,
    }
  },
  getInspectables({ worldDiscoveries = [] }: WorldRuntimeState) {
    const restored = worldDiscoveries.includes('cold-restoration-bench')
    const exploredEnough =
      restored &&
      (worldDiscoveries.includes('cold-tape-fragment') ||
        worldDiscoveries.includes('cold-blueprint-fragment') ||
        worldDiscoveries.includes('cold-mountain-overlook'))

    return [
      returnPortal,
      restored ? restorationAfter : restorationBefore,
      tapeRecorderTarget,
      guitarTarget,
      archiveDeskTarget,
      frozenVaultTarget,
      observationBenchTarget,
      exploredEnough ? anomalyReady : anomalyLocked,
    ]
  },
  getAmbientMix(pose) {
    // Quieter wind & warmer indoor tone inside Archive Room, Restoration Room, or Frozen Vault
    const insideUpper =
      pose.y > 2.5 &&
      pose.z <= -0.2 &&
      pose.x >= -16.0 &&
      pose.x <= 12.8
    return insideUpper ? 0.12 : 0.72
  },
  preload: preloadColdStorageSurfaces,
}
