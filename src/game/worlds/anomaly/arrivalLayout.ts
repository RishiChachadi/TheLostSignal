import type { SpawnPoint, WorldConnectionMeta } from '../types'

export const anomalyArrival = { id: 'arrival', x: 0, y: 0, z: 10.4, yaw: 0, pitch: 0.015 } satisfies SpawnPoint
export const passage = { mouth: 6, end: 15, width: 3.14, height: 2.92 }
export const coldDepartureZone = [[24.85, 1.35, 12.7], [0.64, 2.5, 2.4]] as const satisfies WorldConnectionMeta['walkZone']
export const streetReturnZone = [[0, 1.4, 14.48], [3.16, 2.8, 0.45]] as const satisfies WorldConnectionMeta['walkZone']
