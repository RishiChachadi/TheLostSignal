import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace } from 'three'

export const receiverRenderConfig = {
  antialias: true,
  powerPreference: 'high-performance' as const,
  alpha: false,
  stencil: false,
  outputColorSpace: SRGBColorSpace,
  toneMapping: ACESFilmicToneMapping,
  toneMappingExposure: 1.04,
}

export const staticPracticalShadows = { type: PCFShadowMap, autoUpdate: false }
