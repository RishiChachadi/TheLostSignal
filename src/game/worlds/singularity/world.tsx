import { useEffect } from 'react'
import { PerspectiveCamera } from 'three'
import { Controls } from './Controls'
import { LastExperiment } from './LastExperiment'
import { labRecords } from './records'
import { observatoryAmbience } from './ambience'
import './preview.css'
import { BlackHole } from '../../rendering/celestial/BlackHole'
import { boxBounds } from '../../interactions/inspect'
import { worldMetadataRegistry } from '../registry'
import type { WorldDefinition, WorldSceneProps } from '../types'
import { entryX, passageEnd } from './arrival'
import { collision, targets } from './layout'
import { Laboratories } from './Laboratories'
import { createInstruments, openRooms, world } from './labs'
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
  function TransitPanel({ close }: { close: () => void }) {
    useEffect(() => {
      final.inspect()
      return () => final.dismiss()
    }, [])
    return <LastExperiment experiment={final} close={close} production />
  }
  const InstrumentPanel: NonNullable<WorldDefinition['InstrumentPanel']> = ({ id, close, record }) => {
    const room = openRooms.find(room => room.id === id)
    if (room) return <Controls room={room} instruments={instruments} close={close}
      record={() => record(labRecords[room.id].id)} />
    return <TransitPanel close={close} />
  }
  const placeInstrumentCamera: NonNullable<WorldDefinition['placeInstrumentCamera']> = (id, camera, width, height) => {
    const room = openRooms.find(room => room.id === id)
    if (!room || !(camera instanceof PerspectiveCamera)) return
    camera.position.set(...world(room, 0, 1.7, room.desk + 1.85))
    camera.rotation.set(room.id === 'quantum' ? -.026 : .093, room.side ? 0 : Math.PI / 2, 0, 'YXZ')
    const small = width <= 760
    const panel = small ? 0 : 368
    camera.zoom = Math.min(1, (width - panel) / (height * 1.58), small ? .48 : 1)
    camera.setViewOffset(width, height, panel / 2, small ? height * .255 : 0, width, height)
  }
  return {
    Scene, InstrumentPanel, placeInstrumentCamera,
    createAmbience: (context: AudioContext) => observatoryAmbience(context, () => .55, instruments),
  }
}

export const singularityWorld: WorldDefinition = {
  metadata,
  Scene: () => null,
  configureVisit: createVisit,
  getCollision: () => collision,
  getInspectables: () => inspectables,
  render: { antialias: false, exposure: 1, shadows: false },
}
