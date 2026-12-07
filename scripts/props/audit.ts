import { StaticGeometry } from '../../src/game/rendering/staticGeometry'
import { addChair } from '../../src/game/worlds/receiver/chairGeometry'
import { buildHeadphones } from '../../src/game/worlds/receiver/headphoneGeometry'
import { buildKnob } from '../../src/game/worlds/receiver/InstrumentFace'
import { addPersonalProps } from '../../src/game/worlds/receiver/personalProps'
import { addCabinet, addDesk, addDeskObjects, addLamp, addRadio } from '../../src/game/worlds/receiver/workstation'

const triangleCount = (geometry: ReturnType<StaticGeometry['finish']>) =>
  (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
const batch = () => new StaticGeometry()

function report(name: string, batches: Record<string, StaticGeometry>, dynamic = 0) {
  const active = Object.entries(batches).filter(([, geometry]) => geometry.triangleCount > 0)
  console.log(name, JSON.stringify({
    triangles: dynamic + active.reduce((count, [, geometry]) => count + geometry.triangleCount, 0),
    geometry: Object.fromEntries(active.map(([slot, geometry]) => [slot, geometry.triangleCount])), dynamic,
  }))
}

{
  const fabric = batch(), enamel = batch(), hardware = batch(), rubber = batch()
  addChair(fabric, enamel, hardware, rubber)
  report('chair', { fabric, enamel, hardware, rubber })
}
{
  const timber = batch(), enamel = batch(), hardware = batch(), props = batch()
  addDesk(timber, enamel, hardware, props)
  report('desk', { timber, enamel, hardware, props })
}
{
  const enamel = batch(), hardware = batch(), glow = batch()
  addLamp(enamel, hardware, glow)
  report('lamp', { enamel, hardware, glow })
}
{
  const enamel = batch(), hardware = batch(), bakelite = batch(), glow = batch()
  addRadio(bakelite, enamel, hardware, glow)
  // Two needle slabs, two markings, one current scope plane and three 8-sided indicator cylinders.
  const dynamic = triangleCount(buildKnob(0.087)) + triangleCount(buildKnob(0.033)) + 24 + 4 + 2 + 96
  report('receiver', { enamel, hardware, bakelite, glow }, dynamic)
}
{
  const props = batch(), enamel = batch(), hardware = batch()
  addCabinet(props, enamel, hardware)
  report('cabinet', { props, enamel, hardware })
}
{
  const props = batch(), hardware = batch()
  addDeskObjects(props, hardware)
  report('mug, notebook and desk objects', { props, hardware })
}
{
  const props = batch()
  addPersonalProps(props)
  report('artifact batch in the current Vite mode', { props })
}
for (const detail of [true, false]) {
  const geometry = Object.entries(buildHeadphones(detail)).map(([name, part]) => [name, triangleCount(part)] as const)
  console.log(detail ? 'headphones GLB' : 'headphones fallback', JSON.stringify({
    triangles: geometry.reduce((count, [, part]) => count + part, 0), geometry: Object.fromEntries(geometry),
  }))
}
