import { restorationDiscovery } from './records'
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
  id: 'inspect-frozen-reel',
  name: 'Inspect Frozen Reel',
  message: 'Frost binds the leader to the reel. The deck has a low-heat setting for fragile tape.',
  bounds: boxBounds(restorationBenchBox),
  restorationAction: 'prepare',
}

const restorationArmed: WorldInspectable = {
  ...restorationBefore,
  id: 'activate-restoration',
  name: 'Start Restoration Deck',
  message: 'Warming the tape. The take-up reel starts when the leader loosens.',
  restorationAction: 'start',
}

const restorationRunning: WorldInspectable = {
  ...restorationBefore,
  id: 'restoration-running',
  name: 'Restoration in Progress',
  message: 'The deck is finding the surviving section.',
  restorationAction: undefined,
}

const restorationAfter: WorldInspectable = {
  ...restorationRunning,
  id: 'restoration-complete',
  name: 'Restoration Workstation',
  message: 'The deck stopped at the damaged splice. The surviving part of take 04 is in the Archive.',
}

const tapeRecorderTarget: WorldInspectable = {
  id: 'discovery-tape-recorder',
  name: 'Vintage Tape Recorder',
  message: 'A quarter-inch reel-to-reel deck paused mid-phrase—an unfinished guitar chord progression and quiet room hiss.',
  bounds: boxBounds(tapeRecorderBox),
  discoveryId: 'cold-tape-fragment',
  cue: 'tape-stop',
}

const guitarTarget: WorldInspectable = {
  id: 'discovery-acoustic-guitar',
  name: 'Acoustic Guitar',
  message: 'Six nylon and steel strings gone flat in the cold. A capo still rests on the fourth fret.',
  bounds: boxBounds(acousticGuitarBox),
  discoveryId: 'cold-guitar-fragment',
  cue: 'guitar',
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
  message: 'A thin wash of rain echoes beyond the timber frame.',
  connection: worldMetadataRegistry['cold-storage'].connections[1],
  bounds: boxBounds(anomalyDepartureBox),
}

const occluders = coldStorageWallBoxes.map(boxBounds)

function ColdStorageScene({ quality, worldDiscoveries, restorationPhase }: WorldSceneProps) {
  const restored = Boolean(worldDiscoveries?.includes(restorationDiscovery))
  return createElement(ColdStorage, { quality, restored, restorationPhase })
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
  getInspectables({ worldDiscoveries = [], restorationPhase = 'idle' }: WorldRuntimeState) {
    const restored = worldDiscoveries.includes(restorationDiscovery)
    const exploredEnough =
      restored &&
      (worldDiscoveries.includes('cold-tape-fragment') ||
        worldDiscoveries.includes('cold-blueprint-fragment') ||
        worldDiscoveries.includes('cold-mountain-overlook'))

    return [
      returnPortal,
      restored ? restorationAfter : ({ idle: restorationBefore, armed: restorationArmed, running: restorationRunning })[restorationPhase],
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
      pose.z <= (pose.x < -11.2 ? 1.4 : -0.2) &&
      pose.x >= -16.0 &&
      pose.x <= 12.8
    if (pose.x > 18 && Math.abs(pose.z - 12.7) < 1.65) return Math.max(.08, .72 - (pose.x - 18) * .1)
    return insideUpper ? 0.12 : 0.72
  },
  preload: preloadColdStorageSurfaces,
}
