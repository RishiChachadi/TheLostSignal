import { labRecords, readLabArchive } from '../worlds/singularity/records'
import { anomalyRecords } from '../worlds/anomaly/records'
import { ANOMALY_KEY, readAnomalies, staircaseAnomaly } from '../anomalies/anomaly'
import { getWorldMetadata, isWorldId, resolveWorldSpawn } from '../worlds/registry'
import type { WorldId } from '../worlds/types'

export const PROGRESS_KEY = 'lost-signal:world-progress:v1'
export const PROGRESS_VERSION = 1

export interface WorldProgress {
  version: 1
  currentWorldId: WorldId
  currentSpawnId: string
  unlockedWorlds: WorldId[]
  worldDiscoveries: Record<string, string[]>
  returnSpawns: Partial<Record<WorldId, string>>
}

const validMemoryTideDiscoveries = new Set([
  'boat-released',
  'memory-courtyard-fragment',
  'pavilion-overlook',
  'stepwell-plinth',
])

const validColdStorageDiscoveries = new Set([
  'cold-restoration-bench',
  'cold-tape-fragment',
  'cold-guitar-fragment',
  'cold-blueprint-fragment',
  'cold-vault-records',
  'cold-mountain-overlook',
])

const validWorldDiscoveries: Partial<Record<WorldId, ReadonlySet<string>>> = {
  'memory-tide': validMemoryTideDiscoveries,
  'cold-storage': validColdStorageDiscoveries,
  singularity: new Set(Object.values(labRecords).map(record => record.id)),
  anomaly: new Set(Object.keys(anomalyRecords)),
}

export function defaultWorldProgress(): WorldProgress {
  return {
    version: PROGRESS_VERSION,
    currentWorldId: 'receiver',
    currentSpawnId: 'entry',
    unlockedWorlds: ['receiver'],
    worldDiscoveries: {},
    returnSpawns: { receiver: 'entry' },
  }
}

function sanitizeDiscoveries(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const cleaned: Record<string, string[]> = {}
  for (const [worldKey, allowed] of Object.entries(validWorldDiscoveries)) {
    const entries = (raw as Record<string, unknown>)[worldKey]
    if (!Array.isArray(entries)) continue
    const unique = Array.from(new Set(entries.filter((id): id is string => typeof id === 'string' && allowed!.has(id))))
    if (unique.length) cleaned[worldKey] = unique
  }
  return cleaned
}

function sanitizeProgress(raw: unknown, legacyUnlockedMemoryTide: boolean): WorldProgress {
  const fallback = defaultWorldProgress()
  if (legacyUnlockedMemoryTide && !fallback.unlockedWorlds.includes('memory-tide')) {
    fallback.unlockedWorlds.push('memory-tide')
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback
  const data = raw as Record<string, unknown>
  if (data.version !== PROGRESS_VERSION) return fallback

  const unlockedSet = new Set<WorldId>(['receiver'])
  if (legacyUnlockedMemoryTide) unlockedSet.add('memory-tide')
  if (Array.isArray(data.unlockedWorlds)) {
    for (const id of data.unlockedWorlds) {
      if (typeof id === 'string' && isWorldId(id)) unlockedSet.add(id)
    }
  }

  let currentWorldId: WorldId = typeof data.currentWorldId === 'string' && isWorldId(data.currentWorldId)
    ? data.currentWorldId
    : 'receiver'
  if (!unlockedSet.has(currentWorldId)) currentWorldId = 'receiver'

  const worldMeta = getWorldMetadata(currentWorldId) ?? getWorldMetadata('receiver')!
  const requestedSpawn = typeof data.currentSpawnId === 'string' ? data.currentSpawnId : worldMeta.defaultSpawnId
  const currentSpawnId = resolveWorldSpawn(worldMeta, requestedSpawn).id

  const returnSpawns: Partial<Record<WorldId, string>> = {}
  if (data.returnSpawns && typeof data.returnSpawns === 'object' && !Array.isArray(data.returnSpawns)) {
    for (const [worldId, spawnId] of Object.entries(data.returnSpawns as Record<string, unknown>)) {
      if (!isWorldId(worldId) || typeof spawnId !== 'string') continue
      const meta = getWorldMetadata(worldId)
      if (meta?.spawns[spawnId]) returnSpawns[worldId] = spawnId
    }
  }

  return {
    version: PROGRESS_VERSION,
    currentWorldId,
    currentSpawnId,
    unlockedWorlds: Array.from(unlockedSet),
    worldDiscoveries: sanitizeDiscoveries(data.worldDiscoveries),
    returnSpawns,
  }
}

export function readWorldProgress(storage: Pick<Storage, 'getItem'> | null): WorldProgress {
  if (!storage) return defaultWorldProgress()
  let legacyUnlockedMemoryTide = false
  try {
    const anomalies = readAnomalies(storage)
    legacyUnlockedMemoryTide = anomalies[staircaseAnomaly.id] === 'resolved'
  } catch {
    legacyUnlockedMemoryTide = false
  }
  try {
    const rawText = storage.getItem(PROGRESS_KEY)
    if (!rawText) return sanitizeProgress(null, legacyUnlockedMemoryTide)
    const parsed: unknown = JSON.parse(rawText)
    return sanitizeProgress(parsed, legacyUnlockedMemoryTide)
  } catch {
    return sanitizeProgress(null, legacyUnlockedMemoryTide)
  }
}

export function saveWorldProgress(
  storage: Pick<Storage, 'setItem'> | null,
  progress: WorldProgress,
) {
  if (!storage) return
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // Storage can be disabled or full; session progress stays in memory.
  }
}

export function recordWorldTransition(
  storage: Pick<Storage, 'setItem'> | null,
  progress: WorldProgress,
  targetWorldId: WorldId,
  targetSpawnId: string,
  fromWorldId?: WorldId,
  fromReturnSpawnId?: string,
): WorldProgress {
  const targetMeta = getWorldMetadata(targetWorldId)
  if (!targetMeta) return progress
  const safeTargetSpawn = resolveWorldSpawn(targetMeta, targetSpawnId).id
  const unlockedWorlds = progress.unlockedWorlds.includes(targetWorldId)
    ? progress.unlockedWorlds
    : [...progress.unlockedWorlds, targetWorldId]
  const returnSpawns = { ...progress.returnSpawns }
  if (fromWorldId && fromReturnSpawnId) {
    const fromMeta = getWorldMetadata(fromWorldId)
    if (fromMeta?.spawns[fromReturnSpawnId]) {
      returnSpawns[fromWorldId] = fromReturnSpawnId
    }
  }
  const next: WorldProgress = {
    version: PROGRESS_VERSION,
    currentWorldId: targetWorldId,
    currentSpawnId: safeTargetSpawn,
    unlockedWorlds,
    worldDiscoveries: progress.worldDiscoveries,
    returnSpawns,
  }
  saveWorldProgress(storage, next)
  return next
}

export function unlockWorld(
  storage: Pick<Storage, 'setItem'> | null,
  progress: WorldProgress,
  worldId: WorldId,
): WorldProgress {
  if (progress.unlockedWorlds.includes(worldId)) return progress
  const next: WorldProgress = {
    ...progress,
    unlockedWorlds: [...progress.unlockedWorlds, worldId],
  }
  saveWorldProgress(storage, next)
  return next
}

export function discoverWorldEntry(
  storage: Pick<Storage, 'setItem'> | null,
  progress: WorldProgress,
  worldId: WorldId,
  discoveryId: string,
): WorldProgress {
  const allowed = validWorldDiscoveries[worldId]
  if (!allowed?.has(discoveryId)) return progress
  const existing = progress.worldDiscoveries[worldId] ?? []
  if (existing.includes(discoveryId)) return progress
  const next: WorldProgress = {
    ...progress,
    worldDiscoveries: {
      ...progress.worldDiscoveries,
      [worldId]: [...existing, discoveryId],
    },
  }
  saveWorldProgress(storage, next)
  return next
}

export function clearWorldProgress(storage: Pick<Storage, 'removeItem'> | null) {
  if (!storage) return
  try {
    storage.removeItem(PROGRESS_KEY)
    storage.removeItem(ANOMALY_KEY)
  } catch {
    // Storage optional.
  }
}

const previewImportReceipt = 'lost-signal:singularity-preview-import:v1'

export function importSingularityArchive(storage: Pick<Storage, 'getItem' | 'setItem'>, progress: WorldProgress): WorldProgress {
  try {
    if (storage.getItem(previewImportReceipt)) return progress
    const imported = readLabArchive(storage)
    if (!imported.length) return progress
    const existing = progress.worldDiscoveries.singularity ?? []
    const next = { ...progress, worldDiscoveries: {
      ...progress.worldDiscoveries, singularity: [...new Set([...existing, ...imported])],
    } }
    storage.setItem(PROGRESS_KEY, JSON.stringify(next))
    storage.setItem(previewImportReceipt, '1')
    return next
  } catch {
    return progress
  }
}
