import { dialReturn } from './anomaly/span'
import { arrival as singularityArrival } from './singularity/arrival'
import { anomalyArrival, coldDepartureZone, streetReturnZone } from './anomaly/arrivalLayout'
import type { SpawnPoint, WorldDefinition, WorldId, WorldMetadata } from './types'

export const DEFAULT_MOVEMENT_CONFIG = {
  walkSpeed: 2.6,
  jumpVelocity: 3.2,
  eyeHeight: 1.7,
  playerHeight: 1.8,
  stepHeight: 0.24,
  minSafeY: -4,
  gravity: {
    magnitude: 9.81,
    direction: [0, -1, 0] as const,
  },
}

const receiverMetadata: WorldMetadata = {
  id: 'receiver',
  code: 'WORLD 00',
  name: 'The Receiver',
  subtitle: 'Concrete monitoring station and celestial vista',
  defaultSpawnId: 'entry',
  spawns: {
    entry: {
      id: 'entry',
      x: -7.35,
      y: 0,
      z: 3.47,
      yaw: -Math.PI / 2,
      pitch: 0,
    },
    'passage-return': {
      id: 'passage-return',
      x: 3.25,
      y: 0,
      z: 8.6,
      yaw: 0,
      pitch: 0,
    },
  },
  connections: [
    {
      id: 'receiver-to-memory-tide',
      targetWorldId: 'memory-tide',
      targetSpawnId: 'arrival',
      returnSpawnId: 'passage-return',
      label: 'Enter Memory Tide',
      transitionMessage: 'Stepping into warm courtyard air…',
      walkZone: [[3.25, 1.35, 9.9], [2.4, 2.6, 0.5]],
      atmosphereTone: 'warm-emergence',
    },
  ],
  movement: DEFAULT_MOVEMENT_CONFIG,
  environment: {
    skyColor: '#101820',
    fogColor: '#243d4d',
    fogDensity: 0.0112,
    near: 0.07,
    far: 390,
    fov: 58,
  },
  preview: {
    position: [-3.88, 1.74, 1.6],
    target: [-1.03, 1.92, -11],
    fov: 68,
  },
  load: async () => (await import('./receiver/world')).receiverWorld,
}

const memoryTideMetadata: WorldMetadata = {
  id: 'memory-tide',
  code: 'WORLD 01',
  name: 'Memory Tide',
  subtitle: 'Sunlit sandstone stepwell and shallow reflective basin',
  defaultSpawnId: 'arrival',
  spawns: {
    arrival: {
      id: 'arrival',
      x: 0,
      y: 1.44,
      z: -19.2,
      yaw: Math.PI,
      pitch: -0.05,
    },
    terrace: {
      id: 'terrace',
      x: 15.8,
      y: 1.08,
      z: 0,
      yaw: Math.PI / 2,
      pitch: 0,
    },
    'departure-return': {
      id: 'departure-return',
      x: 0,
      y: 1.44,
      z: 19.2,
      yaw: 0,
      pitch: 0,
    },
  },
  connections: [
    {
      id: 'memory-tide-to-receiver',
      targetWorldId: 'receiver',
      targetSpawnId: 'passage-return',
      returnSpawnId: 'arrival',
      label: 'Return to The Receiver',
      transitionMessage: 'Descending into the concrete station passage…',
      walkZone: [[0, 2.75, -22.25], [2.4, 2.6, 1.1]],
      atmosphereTone: 'cool-descent',
    },
    {
      id: 'memory-tide-to-cold-storage',
      targetWorldId: 'cold-storage',
      targetSpawnId: 'arrival',
      returnSpawnId: 'departure-return',
      label: 'Enter Cold Storage',
      transitionMessage: 'Ascending into thin, frozen mountain air…',
      walkZone: [[0, 2.75, 21.95], [2.4, 2.6, 1.0]],
      atmosphereTone: 'cool-descent',
    },
  ],
  movement: DEFAULT_MOVEMENT_CONFIG,
  environment: {
    skyColor: '#d9b59d',
    fogColor: '#c9a690',
    fogDensity: 0.0078,
    near: 0.07,
    far: 290,
    fov: 58,
  },
  preview: {
    position: [-8.6, 3.05, -14.8],
    target: [0.4, 2.2, 2.5],
    fov: 56,
  },
  load: async () => (await import('./memoryTide/world')).memoryTideWorld,
}

const coldStorageMetadata: WorldMetadata = {
  id: 'cold-storage',
  code: 'WORLD 02',
  name: 'Cold Storage',
  subtitle: 'Mountainside concrete archive and snow-bound overlook',
  defaultSpawnId: 'arrival',
  spawns: {
    arrival: {
      id: 'arrival',
      x: -18.4,
      y: 3.24,
      z: -1.1,
      yaw: -Math.PI / 2,
      pitch: 0,
    },
    terrace: {
      id: 'terrace',
      x: -5.5,
      y: 3.24,
      z: 2.0,
      yaw: -Math.PI / 2,
      pitch: 0.02,
    },
    'departure-return': {
      id: 'departure-return',
      x: 21.8,
      y: 0,
      z: 12.7,
      yaw: Math.PI / 2,
      pitch: 0,
    },
  },
  connections: [
    {
      id: 'cold-storage-to-memory-tide',
      targetWorldId: 'memory-tide',
      targetSpawnId: 'departure-return',
      returnSpawnId: 'arrival',
      label: 'Return to Memory Tide',
      transitionMessage: 'Descending through frosted stone toward warm water…',
      walkZone: [[-20.1, 4.3, -1.1], [1.1, 2.4, 2.2]],
      atmosphereTone: 'warm-emergence',
    },
    {
      id: 'cold-storage-to-anomaly',
      targetWorldId: 'anomaly',
      targetSpawnId: 'arrival',
      returnSpawnId: 'departure-return',
      label: 'Enter The Anomaly',
      transitionMessage: 'Rain carries through the passage.',
      walkZone: coldDepartureZone,
      atmosphereTone: 'midnight-rain',
    },
  ],
  movement: DEFAULT_MOVEMENT_CONFIG,
  environment: {
    skyColor: '#1d2b44',
    fogColor: '#3a4b68',
    fogDensity: 0.0052,
    near: 0.07,
    far: 720,
    fov: 58,
  },
  preview: {
    position: [-10.0, 4.9, 2.2],
    target: [6.5, 4.0, 8.8],
    fov: 58,
  },
  load: async () => (await import('./coldStorage/world')).coldStorageWorld,
}

const anomalyMetadata: WorldMetadata = {
  id: 'anomaly',
  code: 'WORLD 03',
  name: 'The Anomaly',
  subtitle: 'A midnight street beyond the alpine passage',
  movement: DEFAULT_MOVEMENT_CONFIG,
  defaultSpawnId: anomalyArrival.id,
  spawns: { arrival: anomalyArrival, [dialReturn.id]: dialReturn },
  connections: [{
    id: 'anomaly-to-cold-storage',
    targetWorldId: 'cold-storage',
    targetSpawnId: 'departure-return',
    returnSpawnId: 'arrival',
    label: 'Return to Cold Storage',
    transitionMessage: 'Cold air moves through the passage.',
    walkZone: streetReturnZone,
    atmosphereTone: 'cool-descent',
  }, {
    id: 'anomaly-to-singularity',
    targetWorldId: 'singularity',
    targetSpawnId: singularityArrival.id,
    returnSpawnId: dialReturn.id,
    label: 'Cross into The Singularity',
    transitionMessage: 'The dial fades into ivory.',
    atmosphereTone: 'ivory-threshold',
  }],
  environment: { fov: 56, near: 0.035, far: 148, skyColor: '#2b4259', fogColor: '#475763', fogDensity: 0.017 },
  load: async () => (await import('./anomaly/world')).anomalyWorld,
}

const singularityMetadata: WorldMetadata = {
  id: 'singularity',
  code: 'WORLD 04',
  name: 'The Singularity',
  subtitle: 'An observatory beyond the dial',
  movement: DEFAULT_MOVEMENT_CONFIG,
  defaultSpawnId: singularityArrival.id,
  spawns: { [singularityArrival.id]: singularityArrival },
  connections: [{
    id: 'singularity-to-anomaly',
    targetWorldId: 'anomaly',
    targetSpawnId: dialReturn.id,
    returnSpawnId: singularityArrival.id,
    label: 'Return to The Anomaly',
    transitionMessage: 'The quiet dial comes back into view.',
    atmosphereTone: 'ivory-threshold',
  }],
  environment: { fov: 59, near: .06, far: 520, skyColor: '#08090e', fogColor: '#08090e', fogDensity: 0 },
  load: async () => (await import('./singularity/world')).singularityWorld,
}

export const worldMetadataRegistry: Readonly<Record<WorldId, WorldMetadata>> = {
  receiver: receiverMetadata,
  'memory-tide': memoryTideMetadata,
  'cold-storage': coldStorageMetadata,
  anomaly: anomalyMetadata,
  singularity: singularityMetadata,
}

export const worldList: readonly WorldMetadata[] = [receiverMetadata, memoryTideMetadata, coldStorageMetadata, anomalyMetadata, singularityMetadata]

export function isWorldId(id: string): id is WorldId {
  return Object.hasOwn(worldMetadataRegistry, id)
}

export function getWorldMetadata(id: string): WorldMetadata | null {
  return isWorldId(id) ? worldMetadataRegistry[id] : null
}

export function resolveWorldSpawn(world: WorldMetadata, spawnId?: string): SpawnPoint {
  if (spawnId && world.spawns[spawnId]) return world.spawns[spawnId]
  return world.spawns[world.defaultSpawnId]
}

export function validateWorldRegistry(registry: Readonly<Record<string, WorldMetadata>> = worldMetadataRegistry): string[] {
  const errors: string[] = []
  for (const [key, world] of Object.entries(registry)) {
    if (world.id !== key) errors.push(`World key ${key} does not match id ${world.id}.`)
    if (!world.name.trim()) errors.push(`World ${key} is missing a display name.`)
    if (!world.spawns[world.defaultSpawnId]) {
      errors.push(`World ${key} defaultSpawnId ${world.defaultSpawnId} does not exist.`)
    }
    const g = world.movement.gravity
    const gLen = Math.hypot(g.direction[0], g.direction[1], g.direction[2])
    if (g.magnitude <= 0 || Math.abs(gLen - 1) > 1e-3) {
      errors.push(`World ${key} gravity vector must be positive and normalized.`)
    }
    for (const connection of world.connections) {
      const target = registry[connection.targetWorldId]
      if (!target) {
        errors.push(`Connection ${connection.id} references unknown world ${connection.targetWorldId}.`)
        continue
      }
      if (!target.spawns[connection.targetSpawnId]) {
        errors.push(`Connection ${connection.id} references unknown spawn ${connection.targetSpawnId} in ${target.id}.`)
      }
      if (!world.spawns[connection.returnSpawnId]) {
        errors.push(`Connection ${connection.id} references unknown return spawn ${connection.returnSpawnId} in ${world.id}.`)
      }
    }
  }
  return errors
}

export async function loadWorldDefinition(
  worldId: WorldId,
  customLoaders?: Partial<Record<WorldId, () => Promise<WorldDefinition>>>,
): Promise<WorldDefinition> {
  const metadata = worldMetadataRegistry[worldId]
  const loader = customLoaders?.[worldId] ?? metadata.load
  const definition = await loader()
  return definition.configureVisit ? { ...definition, ...definition.configureVisit() } : definition
}
