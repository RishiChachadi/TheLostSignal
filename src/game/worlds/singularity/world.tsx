import { BlackHole } from '../../rendering/celestial/BlackHole'
import { boxBounds } from '../../interactions/inspect'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldSceneProps } from '../types'
import { entryX, passageEnd } from './arrival'
import { collision, targets } from './layout'
import { Laboratories } from './Laboratories'
import { createInstruments } from './labs'
import { FinalExperiment } from './finalExperiment'

const metadata = worldMetadataRegistry.singularity
const connection = metadata.connections[0]
const inspectables = [...targets, {
  id: 'singularity-return-dial',
  name: connection.label,
  message: connection.transitionMessage,
  bounds: boxBounds([[entryX, 1.53, passageEnd - .45], [2.9, 2.9, .1]]),
  connection,
}]

function createVisit() {
  const instruments = createInstruments()
  const final = new FinalExperiment()
  function Scene({ quality, running = false, reducedMotion = false }: WorldSceneProps) {
    return <>
      <Laboratories quality={quality} instruments={instruments} running={running} final={final} reduced={reducedMotion} />
      <BlackHole quality={quality} reduced={reducedMotion || !running} />
    </>
  }
  return { Scene }
}

export const singularityWorld: WorldDefinition = {
  metadata,
  Scene: createVisit().Scene,
  configureVisit: createVisit,
  getCollision: () => collision,
  getInspectables: () => inspectables,
  render: { antialias: false, exposure: 1, shadows: false },
}
