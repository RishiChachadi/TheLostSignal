import type { WorldDefinition, WorldMetadata } from '../types'
import { createElement } from 'react'
import { boxBounds, findInspectable } from '../../interactions/inspect'
import { worldMetadataRegistry } from '../registry'
import { passage } from './arrivalLayout'
import { ambience } from './ambience'
import { ViewFrame } from './gravity'
import { railway } from './stationLayout'
import { paneTargets, blockers, inspectPane } from './glimpses'
import { District } from './District'
import { collision, connectedCollision, street } from './layout'

export const residential = {
  metadata: { ...street, subtitle: 'Other Lives preview' },
  Scene: District,
  getCollision: () => ({ ...collision, ceilings: collision.ceilings ?? [], occluders: blockers }),
  getInspectables: () => paneTargets,
} satisfies Omit<WorldDefinition, 'metadata' | 'Scene'> & {
  metadata: Omit<WorldMetadata, 'id' | 'load'> & { id: string }
  Scene: typeof District
}

const metadata = worldMetadataRegistry.anomaly
const connection = metadata.connections[0]
const departure = {
  id: 'portal-cold-storage',
  name: connection.label,
  message: connection.transitionMessage,
  bounds: boxBounds([[0, 1.45, passage.end - 0.11], [passage.width, 2.9, 0.22]]),
  connection,
}
const dial = paneTargets.find(target => target.id === 'anomaly-threshold')!
const crossing = { ...dial, name: metadata.connections[1].label, connection: metadata.connections[1] }
const thresholds = [departure, crossing]
const productionCollision = { ...connectedCollision, ceilings: connectedCollision.ceilings ?? [], occluders: blockers }

export const anomalyWorld: WorldDefinition = {
  metadata,
  Scene: ({ quality, playerPoseRef }) => createElement(District, {
    quality,
    player: playerPoseRef ?? metadata.spawns.arrival,
    connected: true,
  }),
  getCollision: () => productionCollision,
  getInspectables: () => thresholds,
  inspect: (ray) => {
    const portal = findInspectable(ray, thresholds, blockers)
    return portal as typeof crossing | typeof departure | null ?? inspectPane(ray)
  },
  createAmbience: ambience,
  createViewFrame: () => {
    const frame = new ViewFrame()
    return { place: (camera, player, height, dt, reduced) => frame.place(camera, railway, player, height, dt, reduced) }
  },
}
