import type { WorldDefinition, WorldMetadata } from '../types'
import { paneTargets, blockers } from './glimpses'
import { District } from './District'
import { collision, street } from './layout'

// Keep the preview ID outside the serialized WorldId union until the route ships.
export const residential = {
  metadata: { ...street, subtitle: 'Other Lives preview' },
  Scene: District,
  getCollision: () => ({ ...collision, ceilings: collision.ceilings ?? [], occluders: blockers }),
  getInspectables: () => paneTargets,
} satisfies Omit<WorldDefinition, 'metadata' | 'Scene'> & {
  metadata: Omit<WorldMetadata, 'id' | 'load'> & { id: string }
  Scene: typeof District
}
