import type { Euler, Vector2, Vector3 } from 'three'

export interface CosmicDustPalette {
  zenith: string
  horizon: string
  lightwell: string
  tealDust: [number, number, number]
  violetDust: [number, number, number]
  goldDust: [number, number, number]
}

export interface StarfieldConfig {
  count: number
  radius: number
  seed: number
  bandTiltRad: number
}

export interface PlanetaryBodyConfig {
  center: Vector3
  radius: number
  sunlight: Vector3
  darkColor: string
  dayColor: string
  terminatorColor: string
  rimColor: string
  axialTilt: [number, number, number]
  cloudDriftSpeed: number
}

export interface PlanetaryRingConfig {
  radii: Vector2
  tilt: Euler
}

/**
 * Planned extension descriptors for future worlds (`docs/CELESTIAL_PIPELINE.md`).
 * Retained as lightweight data contracts without shipping unrequested World 01+ shaders.
 */
export interface AuroraRibbonSpec {
  altitude: number
  latitudeRange: [number, number]
  curtainPalette: [string, string]
}

export interface SingularityHorizonSpec {
  center: Vector3
  schwarzschildRadius: number
  accretionRadii: [number, number]
  slitColor: string
}
