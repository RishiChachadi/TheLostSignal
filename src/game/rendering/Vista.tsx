import { memo } from 'react'
import { Vector3 } from 'three'
import { CosmicSkyDome } from './celestial/CosmicSkyDome'
import { GasGiant } from './celestial/GasGiant'
import { Starfield } from './celestial/Starfield'

export const Vista = memo(function Vista({ animate = true }: { animate?: boolean }) {
  return (
    <>
      <CosmicSkyDome animate={animate} />
      <Starfield />
      <GasGiant animate={animate} />
    </>
  )
})

export const previewPosition = new Vector3(-3.88, 1.74, 1.60)
export const previewTarget = new Vector3(-1.03, 1.92, -11)
export const previewFov = 68
