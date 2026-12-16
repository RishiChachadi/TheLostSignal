import { restorationDiscovery, restorationDurationMs, type RestorationPhase } from '../game/worlds/coldStorage/records'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearProgressStorage, isExitUnlocked, readAnomalies, saveAnomalyState, staircaseAnomaly, type AnomalyState,
} from '../game/anomalies/anomaly'
import { ARTIFACT_KEY, discoverArtifact, readDiscoveries } from '../game/artifacts/discoveries'
import type { Diagnostics } from '../game/core/WorldCanvas'
import { clearInput, createInput, movementKeys } from '../game/core/input'
import {
  createPlayer, createPlayerMotion, look, resetPlayer, resetPlayerMotion,
} from '../game/core/player'
import { inspectionMessage } from '../game/interactions/inspect'
import { createStationAudioSession, type StationCue } from '../game/signal/canyonAudio'
import {
  clearWorldProgress, discoverWorldEntry, importSingularityArchive, readWorldProgress, recordWorldTransition, unlockWorld,
  type WorldProgress,
} from '../game/state/progress'
import { initialSession, transition, type Session } from '../game/state/session'
import { defaults, loadSettings, renderScale, saveSettings } from '../game/state/settings'
import {
  getWorldMetadata, loadWorldDefinition, resolveWorldSpawn, worldMetadataRegistry,
} from '../game/worlds/registry'
import type {
  SeatView, WorldConnectionMeta, WorldDefinition, WorldId, WorldInspectable,
} from '../game/worlds/types'

function readDisplay() {
  return {
    width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio,
    touch: window.matchMedia('(pointer: coarse)').matches,
  }
}

function isInteractiveControl(target: EventTarget | null) {
  if (!(target instanceof Element)) return false
  return Boolean(target.closest('button, input, select, textarea, a[href], summary, [role="button"], [role="slider"]'))
}

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

export interface TransitionErrorState {
  connection: WorldConnectionMeta
  discoveryId?: string
  message: string
}

export function useGame() {
  const [session, setSession] = useState(initialSession)
  const sessionRef = useRef(session)
  const [settings, setSettings] = useState(() => {
    try { return loadSettings(window.localStorage) } catch { return { ...defaults } }
  })
  const [display, setDisplay] = useState(readDisplay)
  const [hidden, setHidden] = useState(document.hidden)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState<'lock' | 'drag'>('lock')
  const [lockError, setLockError] = useState(false)
  const [resetVersion, setResetVersion] = useState(0)
  const [target, setTarget] = useState<WorldInspectable | null>(null)
  const [notice, setNotice] = useState<WorldInspectable | null>(null)
  const [debug, setDebug] = useState<Diagnostics | null>(null)

  const [anomalyState, setAnomalyState] = useState<AnomalyState>(() => {
    try { return readAnomalies(window.localStorage)[staircaseAnomaly.id] ?? 'dormant' } catch { return 'dormant' }
  })
  const [doorOpen, setDoorOpen] = useState(() => anomalyState === 'resolved')
  const [worldProgress, setWorldProgress] = useState<WorldProgress>(() => {
    try { return readWorldProgress(window.localStorage) } catch { return readWorldProgress(null) }
  })
  const worldProgressRef = useRef(worldProgress)
  worldProgressRef.current = worldProgress

  const [activeWorld, setActiveWorld] = useState<WorldDefinition | null>(null)
  const activeWorldRef = useRef<WorldDefinition | null>(activeWorld)
  activeWorldRef.current = activeWorld
  const [transitionStatus, setTransitionStatus] = useState<{
    title: string
    subtitle: string
    tone: NonNullable<WorldConnectionMeta['atmosphereTone']>
    slow: boolean
  } | null>(null)
  const [veilTone, setVeilTone] = useState<NonNullable<WorldConnectionMeta['atmosphereTone']> | null>(null)
  const [transitionError, setTransitionError] = useState<TransitionErrorState | null>(null)
  const transitionTokenRef = useRef(0)
  const transitionTimersRef = useRef<number[]>([])

  const [lampFluctuateId, setLampFluctuateId] = useState(0)
  const [guidanceAvailable, setGuidanceAvailable] = useState(false)
  const [stationSoundChoice, setStationSound] = useState<boolean | null>(null)
  const stationSound = stationSoundChoice ?? false
  const enableStationFromRadio = useCallback(() => setStationSound((choice) => choice ?? true), [])
  const [discoveredIds, setDiscoveredIds] = useState<readonly string[]>(() => {
    try { return readDiscoveries(window.localStorage) } catch { return [] }
  })
  const discoveries = useRef(discoveredIds)
  const [stationAudio] = useState(() =>
    createStationAudioSession(() => (window.AudioContext ? new AudioContext() : null)),
  )
  const anomalyStateRef = useRef(anomalyState)
  anomalyStateRef.current = anomalyState
  const doorOpenRef = useRef(doorOpen)
  doorOpenRef.current = doorOpen
  const canvas = useRef<HTMLCanvasElement>(null)
  const captureRef = useRef<(() => Promise<boolean>) | null>(null)
  const [photoMode, setPhotoMode] = useState(false)
  const photoModeRef = useRef(false)
  const [seatedView, setSeatedView] = useState<SeatView | null>(null)
  const seatedViewRef = useRef<SeatView | null>(null)
  const [photoStatus, setPhotoStatus] = useState<string | null>(null)
  const photoStatusTimer = useRef<number | undefined>(undefined)

  const [player] = useState(() => {
    const initial = createPlayer()
    const meta = getWorldMetadata(worldProgress.currentWorldId) ?? worldMetadataRegistry.receiver
    const spawnPose = resolveWorldSpawn(meta, worldProgress.currentSpawnId)
    resetPlayer(initial, spawnPose)
    return initial
  })
  const [playerMotion] = useState(() => {
    const meta = getWorldMetadata(worldProgress.currentWorldId) ?? worldMetadataRegistry.receiver
    const spawnPose = resolveWorldSpawn(meta, worldProgress.currentSpawnId)
    return createPlayerMotion(spawnPose)
  })
  const [input] = useState(createInput)
  const pointerPending = useRef(false)
  const playingInDragMode = useRef(false)
  const noticeTimer = useRef<number | undefined>(undefined)
  const [restorationPhase, setRestorationPhase] = useState<RestorationPhase>('idle')
  const restorationPhaseRef = useRef<RestorationPhase>('idle')
  const restorationTimer = useRef<number | undefined>(undefined)

  const cancelRestoration = useCallback(() => {
    window.clearTimeout(restorationTimer.current)
    restorationPhaseRef.current = 'idle'
    setRestorationPhase('idle')
  }, [])

  useEffect(() => () => { window.clearTimeout(restorationTimer.current) }, [])
  useEffect(() => {
    try {
      const next = importSingularityArchive(window.localStorage, worldProgressRef.current)
      if (next === worldProgressRef.current) return
      worldProgressRef.current = next
      setWorldProgress(next)
    } catch { /* Storage can be unavailable. */ }
  }, [])

  const dispatch = useCallback((action: Parameters<typeof transition>[1]) => {
    const next: Session = transition(sessionRef.current, action)
    sessionRef.current = next
    setSession(next)
  }, [])

  // Load initial active world on startup cleanly.
  useEffect(() => {
    let cancelled = false
    const initialWorldId = worldProgressRef.current.currentWorldId
    void loadWorldDefinition(initialWorldId)
      .catch(() => loadWorldDefinition('receiver'))
      .then((definition) => {
        if (cancelled) return
        activeWorldRef.current = definition
        setActiveWorld(definition)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => { cancelled = true }
  }, [])

  const clearFeedback = useCallback(() => {
    setTarget(null)
    setNotice(null)
    seatedViewRef.current = null
    setSeatedView(null)
    window.clearTimeout(noticeTimer.current)
  }, [])

  const clearPhotoState = useCallback(() => {
    photoModeRef.current = false
    setPhotoMode(false)
    setPhotoStatus(null)
    window.clearTimeout(photoStatusTimer.current)
  }, [])

  const clearTransitionTimers = useCallback(() => {
    for (const timer of transitionTimersRef.current) window.clearTimeout(timer)
    transitionTimersRef.current = []
  }, [])

  useEffect(() => clearTransitionTimers, [clearTransitionTimers])

  const pause = useCallback(() => {
    transitionTokenRef.current += 1
    cancelRestoration()
    clearTransitionTimers()
    setTransitionStatus(null)
    setVeilTone(null)
    setTransitionError(null)
    pointerPending.current = false
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    dispatch('pause')
    if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
  }, [input, clearFeedback, clearPhotoState, clearTransitionTimers, dispatch, cancelRestoration])

  const onFailure = useCallback(() => {
    pause()
    dispatch('home')
    setFailed(true)
    setReady(false)
  }, [dispatch, pause])

  const onReady = useCallback(() => setReady(true), [])

  const onLockDenied = useCallback(() => {
    if (!pointerPending.current) return
    pointerPending.current = false
    setLockError(true)
  }, [])

  function activate(preferDrag = false) {
    const element = canvas.current
    if (!element || !ready || pointerPending.current) return
    setLockError(false)
    playingInDragMode.current = preferDrag || display.touch || mode === 'drag'
    if (playingInDragMode.current) {
      setMode('drag')
      element.focus({ preventScroll: true })
      dispatch('play')
      return
    }
    if (!element.requestPointerLock) {
      setLockError(true)
      return
    }
    pointerPending.current = true
    try {
      element.requestPointerLock()?.catch(onLockDenied)
    } catch {
      onLockDenied()
    }
  }

  useEffect(() => {
    const lockChanged = () => {
      const element = canvas.current
      if (element && document.pointerLockElement === element) {
        if (!pointerPending.current) {
          if (sessionRef.current.phase !== 'playing' && sessionRef.current.phase !== 'transitioning') {
            document.exitPointerLock()
          }
          return
        }
        pointerPending.current = false
        element.focus({ preventScroll: true })
        dispatch('play')
      } else if (
        (sessionRef.current.phase === 'playing' || sessionRef.current.phase === 'transitioning') &&
        !playingInDragMode.current &&
        !photoModeRef.current
      ) {
        pause()
      }
    }
    const visibility = () => {
      setHidden(document.hidden)
      if (document.hidden) pause()
    }
    const resize = () => setDisplay(readDisplay())
    window.addEventListener('resize', resize)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('pointerlockchange', lockChanged)
    document.addEventListener('pointerlockerror', onLockDenied)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('pointerlockchange', lockChanged)
      document.removeEventListener('pointerlockerror', onLockDenied)
      window.clearTimeout(noticeTimer.current)
      window.clearTimeout(photoStatusTimer.current)
    }
  }, [dispatch, onLockDenied, pause])

  const enterPhotoMode = useCallback(() => {
    if (sessionRef.current.phase !== 'playing') return
    clearInput(input)
    if (!seatedViewRef.current?.freeLook) clearFeedback()
    photoModeRef.current = true
    setPhotoMode(true)
    setPhotoStatus(null)
    if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
  }, [clearFeedback, input])

  const exitPhotoMode = useCallback(() => {
    if (!photoModeRef.current) return
    clearPhotoState()
    if (!display.touch && mode === 'lock' && !document.pointerLockElement) {
      playingInDragMode.current = true
      setMode('drag')
    }
    canvas.current?.focus({ preventScroll: true })
  }, [clearPhotoState, display.touch, mode])

  const openPhotography = useCallback(() => {
    photoModeRef.current = true
    setPhotoMode(true)
    setPhotoStatus(null)
    activate(true)
  }, [ready, display.touch, mode])

  const takePhoto = useCallback(async () => {
    const capture = captureRef.current
    if (!capture) return false
    const ok = await capture()
    window.clearTimeout(photoStatusTimer.current)
    setPhotoStatus(ok ? 'Saved photograph locally.' : 'Capture unavailable.')
    photoStatusTimer.current = window.setTimeout(() => setPhotoStatus(null), 3200)
    return ok
  }, [])

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const current = sessionRef.current.phase
      if (event.code === 'Escape') {
        if (sessionRef.current.worldInstrument && document.querySelector('dialog[open]')) return
        if (seatedViewRef.current) {
          event.preventDefault()
          seatedViewRef.current = null
          setSeatedView(null)
          clearInput(input)
          return
        }
        if (current === 'playing' || current === 'instrument' || current === 'artifact' || current === 'transitioning') {
          pause()
        }
        if (current === 'settings' || current === 'archive') dispatch('back')
      }
      if (current !== 'playing') return
      if (seatedViewRef.current && event.code === 'KeyE' && !event.repeat && !photoModeRef.current) {
        event.preventDefault()
        seatedViewRef.current = null
        setSeatedView(null)
        clearInput(input)
        return
      }
      if (event.code === 'KeyP' && !event.repeat) {
        event.preventDefault()
        if (photoModeRef.current) exitPhotoMode()
        else enterPhotoMode()
        return
      }
      if (photoModeRef.current && event.code === 'KeyC' && !event.repeat) {
        event.preventDefault()
        void takePhoto()
        return
      }
      if (movementKeys.has(event.code)) {
        event.preventDefault()
        input.keys.add(event.code)
      }
      if (event.code === 'Space' && !event.repeat && !isInteractiveControl(event.target)) {
        event.preventDefault()
        input.jump = true
      }
      if (event.code === 'KeyE' && !event.repeat && !photoModeRef.current) input.inspect = true
    }
    const keyUp = (event: KeyboardEvent) => { input.keys.delete(event.code) }
    const mouseMove = (event: MouseEvent) => {
      if (canvas.current && document.pointerLockElement === canvas.current && sessionRef.current.phase === 'playing') {
        look(player, event.movementX, event.movementY, settings.sensitivity)
      }
    }
    const pointerClick = (event: MouseEvent) => {
      if (event.button === 0 && sessionRef.current.phase === 'playing' && !photoModeRef.current && canvas.current &&
        document.pointerLockElement === canvas.current) input.inspect = true
    }
    window.addEventListener('keydown', keyDown)
    document.addEventListener('click', pointerClick)
    window.addEventListener('keyup', keyUp)
    document.addEventListener('mousemove', mouseMove)
    return () => {
      window.removeEventListener('keydown', keyDown)
      document.removeEventListener('click', pointerClick)
      window.removeEventListener('keyup', keyUp)
      document.removeEventListener('mousemove', mouseMove)
    }
  }, [dispatch, enterPhotoMode, exitPhotoMode, input, pause, player, settings.sensitivity, takePhoto])

  useEffect(() => {
    try { saveSettings(window.localStorage, settings) } catch { /* Storage is optional. */ }
  }, [settings])

  const volumeRef = useRef(1)
  volumeRef.current = settings.ambienceVolume ?? 1
  const hasChapterAudio = Boolean(activeWorld?.createAmbience)
  const inWorld = session.phase === 'playing' || session.phase === 'artifact' || Boolean(session.worldInstrument) ||
    (hasChapterAudio && (session.phase === 'transitioning' || session.phase === 'paused' || session.phase === 'archive' || session.phase === 'settings'))
  useEffect(() => {
    if (!inWorld || hidden || !stationSound) {
      stationAudio.disable()
      return
    }
    void stationAudio.enable(activeWorld?.createAmbience).then(() => {
      if (activeWorldRef.current !== activeWorld || document.hidden) return
      const { phase, worldInstrument } = sessionRef.current
      stationAudio.listen(phase === 'playing' || Boolean(worldInstrument), volumeRef.current)
      if (phase === 'playing' && activeWorld) {
        const isReceiver = activeWorld.metadata.id === 'receiver'
        const mix = activeWorld.getAmbientMix?.(
          { x: player.x, y: playerMotion.y, z: player.z },
          { doorOpen: doorOpenRef.current, anomalyState: anomalyStateRef.current },
        ) ?? 0
        stationAudio.update(true, mix, isReceiver)
      }
    })
    return () => { stationAudio.dispose() }
  }, [inWorld, hidden, stationSound, stationAudio, player, playerMotion, activeWorld])

  useEffect(() => {
    stationAudio.listen((session.phase === 'playing' || Boolean(session.worldInstrument)) && !hidden && stationSound, settings.ambienceVolume ?? 1)
  }, [session.phase, session.worldInstrument, hidden, stationSound, activeWorld, stationAudio, settings.ambienceVolume])
  const onWorldWalk = useCallback((distance: number, x: number, z: number) => {
    stationAudio.walk(distance, x, z)
  }, [stationAudio])

  const beginWorldTransition = useCallback(async (connection: WorldConnectionMeta, discoveryId?: string) => {
    if (sessionRef.current.phase === 'transitioning' && !transitionError) return
    const targetMeta = getWorldMetadata(connection.targetWorldId)
    if (!targetMeta) return
    cancelRestoration()
    const token = ++transitionTokenRef.current
    const fromWorldId = activeWorldRef.current?.metadata.id
    const tone = connection.atmosphereTone ?? (connection.targetWorldId === 'memory-tide' ? 'warm-emergence' : 'cool-descent')
    clearTransitionTimers()
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    setVeilTone(null)
    setTransitionError(null)
    setTransitionStatus({
      title: targetMeta.name,
      subtitle: connection.transitionMessage,
      tone,
      slow: false,
    })
    dispatch('transition')

    stationAudio.update(true, tone === 'warm-emergence' ? 0.85 : 0.42, tone !== 'warm-emergence')
    const slowTimer = window.setTimeout(() => {
      if (transitionTokenRef.current === token) {
        setTransitionStatus((prev) => (prev ? { ...prev, slow: true } : prev))
      }
    }, 550)
    transitionTimersRef.current.push(slowTimer)

    const fadeMs = reducedMotionQuery.matches ? 0 : 280
    try {
      const detailed = settings.quality !== 'low'
      const [nextWorld] = await Promise.all([
        loadWorldDefinition(connection.targetWorldId).then(async (world) => {
          await world.preload?.(detailed).catch(() => {})
          return world
        }),
        fadeMs > 0 ? new Promise<void>((resolve) => window.setTimeout(resolve, fadeMs)) : Promise.resolve(),
      ])
      if (token !== transitionTokenRef.current) return
      clearTransitionTimers()

      const spawnPose = resolveWorldSpawn(nextWorld.metadata, connection.targetSpawnId)
      let storage: Storage | null = null
      try { storage = window.localStorage } catch { /* Storage optional. */ }
      const progress = fromWorldId && discoveryId
        ? discoverWorldEntry(null, worldProgressRef.current, fromWorldId, discoveryId) : worldProgressRef.current
      const nextProgress = recordWorldTransition(
        storage,
        progress,
        connection.targetWorldId,
        spawnPose.id,
        fromWorldId,
        connection.returnSpawnId,
      )
      worldProgressRef.current = nextProgress
      setWorldProgress(nextProgress)

      resetPlayer(player, spawnPose)
      resetPlayerMotion(playerMotion, spawnPose)
      if ((activeWorldRef.current?.render?.antialias ?? true) !== (nextWorld.render?.antialias ?? true)) {
        // A new context needs its own capture gesture. Keep movement available through drag look.
        playingInDragMode.current = true
        setMode('drag')
        if (document.pointerLockElement) document.exitPointerLock()
      }
      activeWorldRef.current = nextWorld
      setActiveWorld(nextWorld)
      if (nextWorld.metadata.id === 'receiver' && anomalyStateRef.current === 'resolved') {
        doorOpenRef.current = true
        setDoorOpen(true)
      }
      setResetVersion((version) => version + 1)
      setTransitionStatus(null)
      dispatch('play')
      if (!reducedMotionQuery.matches) {
        setVeilTone(tone)
        const releaseTimer = window.setTimeout(() => setVeilTone(null), 380)
        transitionTimersRef.current.push(releaseTimer)
      }
      canvas.current?.focus({ preventScroll: true })
    } catch {
      clearTransitionTimers()
      if (token !== transitionTokenRef.current) return
      setTransitionStatus(null)
      setVeilTone(null)
      if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
      setTransitionError({
        connection, discoveryId,
        message: `Could not load ${targetMeta.name}. Your progress in ${activeWorldRef.current?.metadata.name ?? 'The Receiver'} is safe.`,
      })
    }
  }, [clearFeedback, clearPhotoState, clearTransitionTimers, dispatch, input, player, playerMotion, settings.quality, stationAudio, cancelRestoration, transitionError])

  const retryFailedTransition = useCallback(() => {
    const err = transitionError
    if (!err) return
    void beginWorldTransition(err.connection, err.discoveryId)
  }, [beginWorldTransition, transitionError])

  const cancelFailedTransition = useCallback(async () => {
    transitionTokenRef.current += 1
    setTransitionError(null)
    setTransitionStatus(null)
    const fallbackMeta = worldMetadataRegistry.receiver
    const current = activeWorldRef.current
    if (!current) {
      const receiverDef = await loadWorldDefinition('receiver')
      activeWorldRef.current = receiverDef
      setActiveWorld(receiverDef)
    }
    const safeMeta = (activeWorldRef.current ?? { metadata: fallbackMeta }).metadata
    const spawnPose = resolveWorldSpawn(safeMeta, worldProgressRef.current.currentSpawnId)
    resetPlayer(player, spawnPose)
    resetPlayerMotion(playerMotion, spawnPose)
    setResetVersion((version) => version + 1)
    dispatch('pause')
  }, [dispatch, player, playerMotion])

  const handleAnomalyState = useCallback((next: AnomalyState) => {
    const prev = anomalyStateRef.current
    if (next === prev) return
    anomalyStateRef.current = next
    setAnomalyState(next)
    if (prev === 'dormant' && next === 'armed') {
      setLampFluctuateId((id) => id + 1)
    }
    if (next === 'transformed') {
      stationAudio.triggerResonance()
    }
    if (next === 'discovered' || next === 'resolved') {
      setGuidanceAvailable(false)
    }
    if (next === 'resolved') {
      let storage: Storage | null = null
      try { storage = window.localStorage } catch { /* Storage optional. */ }
      const unlocked = unlockWorld(storage, worldProgressRef.current, 'memory-tide')
      worldProgressRef.current = unlocked
      setWorldProgress(unlocked)
    }
    try { saveAnomalyState(window.localStorage, staircaseAnomaly.id, next) } catch { /* Storage is optional. */ }
  }, [stationAudio])

  const handleGuidanceAvailable = useCallback(() => {
    setGuidanceAvailable(true)
  }, [])

  const handleAmbientMix = useCallback((mix: number, ambientHum: boolean, coldInterior?: boolean) => {
    if (sessionRef.current.phase === 'playing') stationAudio.update(true, mix, ambientHum, coldInterior)
  }, [stationAudio])

  const playStationCue = useCallback((cue: StationCue) => {
    stationAudio.play(cue)
  }, [stationAudio])

  const confirmAnomalyDiscovery = useCallback(() => {
    if (anomalyStateRef.current === 'transformed') handleAnomalyState('discovered')
  }, [handleAnomalyState])

  const exitSeatedView = useCallback(() => {
    seatedViewRef.current = null
    setSeatedView(null)
    clearInput(input)
    canvas.current?.focus({ preventScroll: true })
  }, [input])

  const recordInstrumentDiscovery = useCallback((id: string) => {
    const world = activeWorldRef.current?.metadata.id
    if (!world || !sessionRef.current.worldInstrument) return
    let storage: Storage | null = null
    try { storage = window.localStorage } catch { /* Optional. */ }
    const next = discoverWorldEntry(storage, worldProgressRef.current, world, id)
    worldProgressRef.current = next
    setWorldProgress(next)
  }, [])

  const closeWorldInstrument = useCallback(() => {
    clearInput(input)
    dispatch('leaveInstrument')
    canvas.current?.focus({ preventScroll: true })
  }, [dispatch, input])

  const onInspect = useCallback((item: WorldInspectable, recoveredIds: readonly string[] = []) => {
    if (item.connection && sessionRef.current.phase === 'playing') {
      void beginWorldTransition(item.connection, item.discoveryId)
      return
    }
    if (item.instrumentId && activeWorldRef.current?.InstrumentPanel && sessionRef.current.phase === 'playing') {
      clearInput(input)
      clearFeedback()
      if (document.pointerLockElement === canvas.current) {
        playingInDragMode.current = true
        setMode('drag')
        document.exitPointerLock()
      }
      dispatch({ operateWorld: item.instrumentId })
      return
    }
    if (item.restorationAction && sessionRef.current.phase === 'playing' &&
      activeWorldRef.current?.metadata.id === 'cold-storage') {
      const expected = item.restorationAction === 'prepare' ? 'idle' : 'armed'
      if (restorationPhaseRef.current !== expected) return
      const nextPhase = expected === 'idle' ? 'armed' : 'running'
      restorationPhaseRef.current = nextPhase
      setRestorationPhase(nextPhase)
      setNotice(item)
      window.clearTimeout(noticeTimer.current)
      if (nextPhase === 'armed') {
        stationAudio.play('tape-stop')
        noticeTimer.current = window.setTimeout(() => setNotice(null), 5200)
        return
      }

      stationAudio.play('tape-drive')
      restorationTimer.current = window.setTimeout(() => {
        if (restorationPhaseRef.current !== 'running' || activeWorldRef.current?.metadata.id !== 'cold-storage') return
        let storage: Storage | null = null
        try { storage = window.localStorage } catch { /* Optional */ }
        const next = discoverWorldEntry(storage, worldProgressRef.current, 'cold-storage', restorationDiscovery)
        worldProgressRef.current = next
        setWorldProgress(next)
        cancelRestoration()
        stationAudio.play('restoration')
        setNotice({ ...item, message: 'Incomplete recording recovered. Take 04 is saved to the Archive.' })
        noticeTimer.current = window.setTimeout(() => setNotice(null), 5200)
      }, restorationDurationMs)
      return
    }
    if (item.seat && sessionRef.current.phase === 'playing') {
      const worldId = activeWorldRef.current?.metadata.id ?? 'cold-storage'
      if (item.discoveryId) {
        let storage: Storage | null = null
        try { storage = window.localStorage } catch { /* Optional */ }
        const alreadyFound = worldProgressRef.current.worldDiscoveries[worldId]?.includes(item.discoveryId)
        const next = discoverWorldEntry(storage, worldProgressRef.current, worldId, item.discoveryId)
        worldProgressRef.current = next
        setWorldProgress(next)
        if (!alreadyFound && item.cue) stationAudio.play(item.cue)
      }
      clearInput(input)
      setTarget(null)
      setNotice(item)
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = window.setTimeout(() => setNotice(null), 4600)
      if (item.seat.freeLook) {
        const [x, y, z] = item.seat.position
        const [tx, ty, tz] = item.seat.target
        player.yaw = Math.atan2(x - tx, z - tz)
        player.pitch = Math.atan2(ty - y, Math.hypot(x - tx, z - tz))
      }
      seatedViewRef.current = item.seat
      setSeatedView(item.seat)
      return
    }
    if (item.discoveryId && sessionRef.current.phase === 'playing') {
      const worldId = activeWorldRef.current?.metadata.id ?? 'memory-tide'
      let storage: Storage | null = null
      try { storage = window.localStorage } catch { /* Optional */ }
      const alreadyFound = worldProgressRef.current.worldDiscoveries[worldId]?.includes(item.discoveryId)
      const next = discoverWorldEntry(storage, worldProgressRef.current, worldId, item.discoveryId)
      worldProgressRef.current = next
      setWorldProgress(next)
      if (item.cue && (!alreadyFound || item.cue === 'guitar')) stationAudio.play(item.cue)
      setNotice(item)
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = window.setTimeout(() => setNotice(null), 4600)
      return
    }
    if (item.artifact && sessionRef.current.phase === 'playing') {
      const artifact = item.artifact
      let storage: Storage | null = null
      try { storage = window.localStorage } catch { /* Discovery remains available in memory. */ }
      discoveries.current = discoverArtifact(storage, discoveries.current, artifact.id)
      setDiscoveredIds(discoveries.current)
      clearInput(input)
      clearFeedback()
      dispatch({ inspect: artifact })
      if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
      stationAudio.inspect()
      if (artifact.cue) stationAudio.play(artifact.cue)
      return
    }
    if (item.id === 'receiver' && sessionRef.current.phase === 'playing') {
      clearInput(input)
      clearFeedback()
      dispatch('operate')
      if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
      return
    }
    if (item.id === 'exit' && isExitUnlocked(anomalyStateRef.current) && !doorOpenRef.current) {
      doorOpenRef.current = true
      setDoorOpen(true)
      handleAnomalyState('resolved')
      setNotice({ ...item, message: 'Bulkhead unsealed.' })
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = window.setTimeout(() => setNotice(null), 3200)
      return
    }
    const message = item.id === 'archive' || item.id === 'exit'
      ? inspectionMessage(
          item.id, recoveredIds, anomalyStateRef.current, doorOpenRef.current, discoveries.current.length > 0,
        )
      : item.message
    setNotice({
      ...item,
      message,
    })
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4600)
  }, [beginWorldTransition, input, clearFeedback, dispatch, handleAnomalyState, stationAudio, cancelRestoration, player])

  function reset() {
    cancelRestoration()
    const worldMeta = activeWorldRef.current?.metadata ?? worldMetadataRegistry.receiver
    const spawnId = worldProgressRef.current.currentWorldId === worldMeta.id
      ? worldProgressRef.current.currentSpawnId
      : worldMeta.defaultSpawnId
    const spawnPose = resolveWorldSpawn(worldMeta, spawnId)
    resetPlayer(player, spawnPose)
    resetPlayerMotion(playerMotion, spawnPose)
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    setDebug(null)
    setResetVersion((version) => version + 1)
  }

  async function resetProgress(resetInstrument: () => void) {
    cancelRestoration()
    transitionTokenRef.current += 1
    try { window.localStorage.removeItem(ARTIFACT_KEY) } catch { /* Optional */ }
    try { clearProgressStorage(window.localStorage) } catch { /* Optional */ }
    try { clearWorldProgress(window.localStorage) } catch { /* Optional */ }
    discoveries.current = []
    setDiscoveredIds(discoveries.current)
    resetInstrument()
    anomalyStateRef.current = 'dormant'
    doorOpenRef.current = false
    setAnomalyState('dormant')
    setDoorOpen(false)
    setGuidanceAvailable(false)
    setLampFluctuateId(0)

    const initialProg = readWorldProgress(null)
    worldProgressRef.current = initialProg
    setWorldProgress(initialProg)

    const receiverSpawn = resolveWorldSpawn(worldMetadataRegistry.receiver, 'entry')
    if (activeWorldRef.current?.metadata.id !== 'receiver') {
      const receiverDef = await loadWorldDefinition('receiver')
      activeWorldRef.current = receiverDef
      setActiveWorld(receiverDef)
    }
    resetPlayer(player, receiverSpawn)
    resetPlayerMotion(playerMotion, receiverSpawn)
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    setDebug(null)
    setResetVersion((version) => version + 1)
  }

  const activeWorldMeta = activeWorld?.metadata ?? getWorldMetadata(worldProgress.currentWorldId) ?? worldMetadataRegistry.receiver

  return {
    session, dispatch, activeWorld, activeWorldMeta, worldProgress,
    player, playerMotion, input, pause, activate, reset, resetProgress, onInspect, onReady, onFailure,
    settings, setSettings, canvas, captureRef, ready, failed, hidden, lockError, mode, touch: display.touch,
    photoMode, photoStatus, enterPhotoMode, exitPhotoMode, openPhotography, takePhoto,
    seatedView, exitSeatedView, closeWorldInstrument, recordInstrumentDiscovery,
    onWorldWalk, transitionStatus, veilTone, transitionError, retryFailedTransition, cancelFailedTransition,
    resetVersion, restorationPhase, notice, target, setTarget, debug, setDebug,
    anomalyState, doorOpen, lampFluctuateId, guidanceAvailable,
    stationSound, setStationSound, enableStationFromRadio, discoveredIds, playStationCue,
    onAnomalyState: handleAnomalyState,
    onGuidanceAvailable: handleGuidanceAvailable,
    onAmbientMix: handleAmbientMix,
    confirmAnomalyDiscovery,
    dpr: renderScale(settings.quality, display.dpr, display.width, display.height),
    retry: () => {
      reset()
      dispatch('home')
      setFailed(false)
    },
  }
}

export type GameController = ReturnType<typeof useGame>
export type { WorldId }
