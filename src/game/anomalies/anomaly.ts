import { receiverTransmission, TRANSMISSION_KEY } from '../signal/transmissions'

export type AnomalyState =
  | 'dormant'
  | 'armed'
  | 'unobserved'
  | 'transformed'
  | 'discovered'
  | 'resolved'

export interface AnomalyDefinition {
  id: string
  triggerTransmission: string
  normalityDelayMs: number
  unobservedHoldMs: number
  discoveryHoldMs: number
  guidanceDelayMs: number
}

export const staircaseAnomaly: AnomalyDefinition = {
  id: 'anomaly-001',
  triggerTransmission: receiverTransmission.id,
  normalityDelayMs: 4000,
  unobservedHoldMs: 650,
  discoveryHoldMs: 350,
  guidanceDelayMs: 25000,
}

export const anomalies: readonly AnomalyDefinition[] = [staircaseAnomaly]
export const ANOMALY_KEY = 'lost-signal:anomalies:v1'

export const anomalyArchiveEntry = {
  id: 'anomaly-001',
  lines: [
    'ANOMALY 001',
    'STRUCTURAL INCONSISTENCY DETECTED',
    'REFERENCE GEOMETRY: INVALID',
    'CAUSE: UNKNOWN',
  ],
} as const

export interface AnomalyRuntime {
  state: AnomalyState
  normalityMs: number
  unobservedMs: number
  discoveryMs: number
  transformedElapsedMs: number
}

export function createAnomalyRuntime(state: AnomalyState = 'dormant'): AnomalyRuntime {
  return { state, normalityMs: 0, unobservedMs: 0, discoveryMs: 0, transformedElapsedMs: 0 }
}

const persistentStates = new Set<AnomalyState>(['transformed', 'discovered', 'resolved'])

export function isAnomalyTransformed(state: AnomalyState) {
  return state === 'transformed' || state === 'discovered' || state === 'resolved'
}

export function isExitUnlocked(state: AnomalyState) {
  return state === 'discovered' || state === 'resolved'
}

export function readAnomalies(storage: Pick<Storage, 'getItem'>): Record<string, AnomalyState> {
  try {
    const raw: unknown = JSON.parse(storage.getItem(ANOMALY_KEY) ?? '{}')
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    const result: Record<string, AnomalyState> = {}
    for (const { id } of anomalies) {
      const value = (raw as Record<string, unknown>)[id]
      if (typeof value === 'string' && persistentStates.has(value as AnomalyState)) {
        result[id] = value as AnomalyState
      }
    }
    return result
  } catch {
    return {}
  }
}

export function saveAnomalyState(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  id: string,
  state: AnomalyState,
) {
  if (!persistentStates.has(state)) return
  const current = readAnomalies(storage)
  if (current[id] === state) return
  const next = { ...current, [id]: state }
  try {
    storage.setItem(ANOMALY_KEY, JSON.stringify(next))
  } catch {
    // Storage can be disabled; active session state still works.
  }
}

export function clearProgressStorage(storage: Pick<Storage, 'removeItem'>) {
  try {
    storage.removeItem(TRANSMISSION_KEY)
    storage.removeItem(ANOMALY_KEY)
  } catch {
    // Storage can be disabled.
  }
}

export interface AnomalyStepInput {
  definition?: AnomalyDefinition
  hasTriggerTransmission: boolean
  operating: boolean
  playing: boolean
  elapsedMs: number
  anyPoseObserved: boolean
  transformedObserved: boolean
}

export function stepAnomaly(runtime: AnomalyRuntime, input: AnomalyStepInput): AnomalyState {
  const def = input.definition ?? staircaseAnomaly
  const dt = Math.min(200, Math.max(0, input.elapsedMs))

  if (runtime.state === 'dormant') {
    if (input.hasTriggerTransmission && !input.operating) {
      runtime.state = 'armed'
      runtime.normalityMs = 0
      runtime.unobservedMs = 0
    }
    return runtime.state
  }

  if (!input.playing) return runtime.state

  if (runtime.state === 'armed' || runtime.state === 'unobserved') {
    runtime.normalityMs = Math.min(def.normalityDelayMs, runtime.normalityMs + dt)
    if (runtime.normalityMs < def.normalityDelayMs || input.anyPoseObserved) {
      runtime.state = 'armed'
      runtime.unobservedMs = 0
      return runtime.state
    }
    runtime.state = 'unobserved'
    runtime.unobservedMs += dt
    if (runtime.unobservedMs >= def.unobservedHoldMs) {
      runtime.state = 'transformed'
      runtime.discoveryMs = 0
      runtime.transformedElapsedMs = 0
    }
    return runtime.state
  }

  if (runtime.state === 'transformed') {
    runtime.transformedElapsedMs += dt
    if (input.transformedObserved) {
      runtime.discoveryMs += dt
      if (runtime.discoveryMs >= def.discoveryHoldMs) {
        runtime.state = 'discovered'
      }
    } else {
      runtime.discoveryMs = 0
    }
    return runtime.state
  }

  return runtime.state
}
