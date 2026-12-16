import type { Player } from '../core/player'
import type { ComponentType } from 'react'
import type { Box3, Camera, Ray } from 'three'
import type { RestorationPhase } from './coldStorage/records'
import type { StationCue } from '../signal/canyonAudio'
import type { AnomalyState } from '../anomalies/anomaly'
import type { Inspectable } from '../interactions/inspect'
import type { Quality } from '../state/settings'
import type { Instrument } from '../../ui/useInstrument'
import type { CeilingBounds, FloorBounds, ObstacleBounds } from '../core/collision'

export type WorldId = 'receiver' | 'memory-tide' | 'cold-storage' | 'anomaly' | 'singularity'

export type VectorTuple = readonly [number, number, number]

export interface SpawnPoint {
  id: string
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
}

export interface GravityConfig {
  /** Gravitational acceleration magnitude in m/s^2. */
  magnitude: number
  /** Normalized world-space down direction vector. Default [0, -1, 0]. */
  direction: VectorTuple
}

export interface MovementConfig {
  walkSpeed: number
  jumpVelocity: number
  eyeHeight: number
  playerHeight: number
  stepHeight: number
  minSafeY: number
  gravity: GravityConfig
}

export interface WorldConnectionMeta {
  id: string
  targetWorldId: WorldId
  targetSpawnId: string
  returnSpawnId: string
  label: string
  transitionMessage: string
  walkZone?: readonly [VectorTuple, VectorTuple]
  atmosphereTone?: 'warm-emergence' | 'cool-descent' | 'midnight-rain' | 'ivory-threshold'
}

export interface WorldEnvironmentConfig {
  skyColor: string
  fogColor: string
  fogDensity: number
  near: number
  far: number
  fov: number
}

export interface WorldRuntimeState {
  doorOpen: boolean
  anomalyState: AnomalyState
  worldDiscoveries?: readonly string[]
  restorationPhase?: RestorationPhase
}

export interface WorldCollisionData {
  floors: readonly FloorBounds[]
  obstacles: readonly ObstacleBounds[]
  ceilings: readonly CeilingBounds[]
  occluders: readonly Box3[]
}

export interface WorldSceneProps {
  quality: Quality
  operating: boolean
  running?: boolean
  reducedMotion?: boolean
  instrument: Instrument
  anomalyState: AnomalyState
  doorOpen: boolean
  lampFluctuateId: number
  worldDiscoveries?: readonly string[]
  restorationPhase?: RestorationPhase
  playerPoseRef?: { x: number; y: number; z: number }
  onFocusControl?: (control: 'frequency' | 'gain') => void
}

export interface SeatView {
  position: VectorTuple
  target: VectorTuple
  label: string
  freeLook?: boolean
}

export interface WorldInspectable extends Inspectable {
  instrumentId?: string
  restorationAction?: 'prepare' | 'start'
  connection?: WorldConnectionMeta
  discoveryId?: string
  cue?: StationCue
  seat?: SeatView
}

export interface WorldMetadata {
  id: WorldId
  code: string
  name: string
  subtitle: string
  defaultSpawnId: string
  spawns: Readonly<Record<string, SpawnPoint>>
  connections: readonly WorldConnectionMeta[]
  movement: MovementConfig
  environment: WorldEnvironmentConfig
  preview?: {
    position: VectorTuple
    target: VectorTuple
    fov: number
  }
  load: () => Promise<WorldDefinition>
}

export interface WorldDefinition {
  metadata: WorldMetadata
  Scene: ComponentType<WorldSceneProps>
  getCollision: (state: WorldRuntimeState) => WorldCollisionData
  getInspectables: (state: WorldRuntimeState) => readonly WorldInspectable[]
  getAmbientMix?: (pose: { x: number; y: number; z: number }, state: WorldRuntimeState) => number
  createAmbience?: (context: AudioContext) => WorldAmbience
  createViewFrame?: () => {
    place(camera: Camera, player: Player, height: number, dt: number, reduced: boolean): number
  }
  inspect?: (ray: Ray) => WorldInspectable | null
  configureVisit?: () => Pick<WorldDefinition, 'Scene' | 'createAmbience' | 'InstrumentPanel' | 'placeInstrumentCamera'>
  InstrumentPanel?: ComponentType<{
    id: string
    close: () => void
    record: (discoveryId: string) => void
  }>
  placeInstrumentCamera?: (id: string, camera: Camera, width: number, height: number) => void
  render?: { antialias: boolean, exposure: number, shadows: boolean }
  preload?: (detailed: boolean) => Promise<void>
}

export interface WorldAmbience {
  tick(distance: number, sheltered: boolean, x: number, z: number): void
  listen(active: boolean, volume?: number): void
}
