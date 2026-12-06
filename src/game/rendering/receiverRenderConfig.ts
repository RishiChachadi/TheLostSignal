import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'

export const receiverRenderConfig = {
  antialias: false,
  powerPreference: 'low-power' as const,
  alpha: false,
  stencil: false,
  outputColorSpace: SRGBColorSpace,
  toneMapping: ACESFilmicToneMapping,
  toneMappingExposure: 1.13,
}
