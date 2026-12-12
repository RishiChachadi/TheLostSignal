import type { WorldDefinition, WorldMetadata } from '../types'
import { District } from './District'
import { collision, street } from './layout'

// Keep the preview ID outside the serialized WorldId union until the route ships.
export const residential = {
  metadata: { ...street, subtitle: 'Residential preview' },
  Scene: District,
  getCollision: () => ({ ...collision, ceilings: collision.ceilings ?? [], occluders: [] }),
  getInspectables: () => [],
} satisfies Omit<WorldDefinition, 'metadata' | 'Scene'> & {
  metadata: Omit<WorldMetadata, 'id' | 'load'> & { id: string }
  Scene: typeof District
}
