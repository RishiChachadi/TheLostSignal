import type { Room } from './labs'

export const labRecords = {
  relativity: {
    id: 'singularity-clock-agreement', name: 'The Shape of Time',
    observed: 'The slow hand loses ground. Both clocks return to zero together.',
    science: 'Uniform motion and a stationary position in a gravitational field give different comparisons. Each has its own reference clock.',
    fiction: 'Clock B showed 0.41 seconds before the run began.',
    message: 'The clocks remained operational. Their agreement did not.',
  },
  quantum: {
    id: 'singularity-detector-edge', name: 'The Nature of Observation',
    observed: 'Sparse points gather in bands. The gaps fill as the paths become distinguishable.',
    science: 'Available path information can reduce interference. The detector works just as well in an empty room.',
    fiction: 'One entry lies beyond the edge of the plate.',
    message: 'The detector recorded something the apparatus was not configured to observe.',
  },
  chaos: {
    id: 'singularity-twin-traces', name: 'The Weight of a Difference',
    observed: 'For some releases the two tips swing together at first, then separate.',
    science: 'The same deterministic rules can amplify tiny changes in starting angle.',
    fiction: 'Two different paths left an identical recording.',
    message: 'Two beginnings differed almost imperceptibly. Their futures did not.',
  },
} as const
const key = 'lost-signal:singularity-preview:v1'
export function readLabArchive(storage: Pick<Storage, 'getItem'> = localStorage) {
  try {
    const data = JSON.parse(storage.getItem(key) ?? '{}')
    const ids = data?.version === 1 ? data.worldDiscoveries?.singularity : undefined
    if (Array.isArray(ids)) return Object.values(labRecords).map(r => r.id).filter(id => ids.includes(id))
  } catch { /* Private browsing or unavailable storage. */ }
  return []
}

export function discover(previous: string[], room: Room) {
  const ids = [...new Set([...readLabArchive(), ...previous, labRecords[room.id].id])]
  try { localStorage.setItem(key, JSON.stringify({ version: 1, worldDiscoveries: { singularity: ids } })) }
  catch { /* The session retains its archive even when storage is disabled. */ }
  return ids
}
