import { artifactById, artifacts } from '../../content/artifacts'

export const ARTIFACT_KEY = 'lost-signal:artifacts:v1'

export function readDiscoveries(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const values: unknown = JSON.parse(storage.getItem(ARTIFACT_KEY) ?? '[]')
    if (Array.isArray(values)) return artifacts.map(({ id }) => id).filter((id) => values.includes(id))
  } catch { /* Storage is optional. */ }
  return []
}

export function discoverArtifact(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null, ids: readonly string[], id: string,
) {
  if (ids.includes(id) || !artifactById.has(id)) return ids
  const next = [...new Set([...(storage ? readDiscoveries(storage) : []), ...ids, id])]
  try { storage?.setItem(ARTIFACT_KEY, JSON.stringify(next)) } catch { /* Keep the session record. */ }
  return next
}
