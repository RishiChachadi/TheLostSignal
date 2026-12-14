import { anomalyRecords } from './records'
import { endZ } from './span'
import { boardZ, railway } from './stationLayout'
import { boxBounds, findInspectable } from '../../interactions/inspect'
import type { Ray } from 'three'
import type { WorldInspectable } from '../types'
import { shops } from './market'

export const panes = [
  {
    kind: 'records',
    x: -3.6,
    z: -53.1,
    base: 0,
    sill: 0.48,
    h: 2.04,
    w: 2.94,
    ...anomalyRecords['anomaly-records'],
  },
  {
    kind: 'family',
    x: -3.6,
    z: -58.2,
    base: 3,
    sill: 0.456,
    h: 1.994,
    w: 3.18,
    ...anomalyRecords['anomaly-family'],
  },
  {
    kind: 'sea',
    x: 3.6,
    z: -56.6,
    base: 3,
    sill: 0.72,
    h: 1.66,
    w: 2.85,
    ...anomalyRecords['anomaly-sea'],
  },
  {
    kind: 'space',
    x: -8.26,
    z: -68.3,
    base: 0.08,
    sill: 0.51,
    h: 1.86,
    w: 2.02,
    ...anomalyRecords['anomaly-space'],
  },
] as const
export type Pane = Omit<(typeof panes)[number], 'x' | 'z' | 'base'> & { x: number; z: number; base: number }
// Straight portions only. Local depth points away from the visitor.
export const echoes: Pane[] = panes.map((p, i) => ({
  ...p,
  x: [4.04, 11.36, -10.54, -8.63][i],
  base: [0, 0.25, 0.16, 0][i],
  z: [-273, -343, -378, -485][i],
}))
export const paneTargets: WorldInspectable[] = panes.map((p) => {
  const id = 'anomaly-' + p.kind
  return {
    id,
    discoveryId: id,
    name: p.name,
    message: p.message,
    bounds: boxBounds([
      [p.x - Math.sign(p.x) * 0.034, p.base + p.sill + p.h / 2, p.z],
      [0.048, p.h, p.w],
    ]),
  }
})
const departureId = 'anomaly-last-departure'
paneTargets.push({
  id: departureId,
  discoveryId: departureId,
  ...anomalyRecords[departureId],
  bounds: boxBounds([railway.point(3.5, 1.74, boardZ).toArray(), [0.13, 3.26, 1.1]]),
})
const thresholdId = 'anomaly-threshold'
paneTargets.push({
  id: thresholdId, discoveryId: thresholdId, ...anomalyRecords[thresholdId],
  bounds: boxBounds([railway.point(0.35, 3.18, endZ + .7).toArray(), [3.68, .12, 3.68]]),
})
const echoesOnRay = echoes.map((p, i) => {
  const center = railway.point(p.x - Math.sign(p.x) * 0.038, p.base + p.sill + p.h / 2, p.z)
  const upright = railway.angle(p.z) === 0
  return {
    ...paneTargets[i],
    bounds: boxBounds([center.toArray(), upright ? [0.051, p.h, p.w] : [0.051, p.w, p.h]]),
  }
})
export const blockers = shops.map(([s, a, b]) =>
  boxBounds([
    [s * 6, 4, (a + b) / 2],
    [4.8, 8, a - b],
  ]),
)
const inspectionTargets = [...paneTargets, ...echoesOnRay]
export function inspectPane(ray: Ray) {
  return findInspectable(ray, inspectionTargets, blockers, 6.6)
}
export const archiveKey = 'lost-signal:anomaly-preview:v1'
export function readEntries(storage: Pick<Storage, 'getItem'>) {
  try {
    const data = JSON.parse(storage.getItem(archiveKey) ?? '{}')
    if (data.version !== 1) return []
    const ids = data.worldDiscoveries?.anomaly
    return paneTargets.filter((t) => Array.isArray(ids) && ids.includes(t.id)).map((t) => t.id)
  } catch {
    return []
  }
}
export function recordEntry(storage: Pick<Storage, 'setItem'>, ids: string[], id: string) {
  if (!paneTargets.some((t) => t.id === id) || ids.includes(id)) return ids
  const next = [...ids, id]
  try {
    storage.setItem(archiveKey, JSON.stringify({ version: 1, worldDiscoveries: { anomaly: next } }))
  } catch {
    /* Session-only when storage is unavailable. */
  }
  return next
}

// Project both jambs to the alley mouth. The reflection shares the same XZ footprint.
export function clearApproach(p: Pane, x: number, z: number) {
  if (p.kind !== 'space' || x <= -3.6) return true
  const t = (x + 3.6) / (x - p.x)
  return Math.abs(z - p.z) * (1 - t) <= 1.3 + (t * p.w) / 2
}
