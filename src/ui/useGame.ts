import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearProgressStorage, isExitUnlocked, readAnomalies, saveAnomalyState, staircaseAnomaly,
  type AnomalyState,
} from '../game/anomalies/anomaly'
import { ARTIFACT_KEY, discoverArtifact, readDiscoveries } from '../game/artifacts/discoveries'
import type { Diagnostics } from '../game/core/WorldCanvas'
import { clearInput, createInput, movementKeys } from '../game/core/input'
import { createPlayer, look, resetPlayer } from '../game/core/player'
import { inspectionMessage, type Inspectable } from '../game/interactions/inspect'
import { createStationAudioSession, type StationCue } from '../game/signal/canyonAudio'
import { initialSession, transition, type Session } from '../game/state/session'
import { defaults, loadSettings, renderScale, saveSettings } from '../game/state/settings'

function readDisplay() {
  return {
    width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio,
    touch: window.matchMedia('(pointer: coarse)').matches,
  }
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
  const [target, setTarget] = useState<Inspectable | null>(null)
  const [notice, setNotice] = useState<Inspectable | null>(null)
  const [debug, setDebug] = useState<Diagnostics | null>(null)
  const [anomalyState, setAnomalyState] = useState<AnomalyState>(() => {
    try { return readAnomalies(window.localStorage)[staircaseAnomaly.id] ?? 'dormant' } catch { return 'dormant' }
  })
  const [doorOpen, setDoorOpen] = useState(() => anomalyState === 'resolved')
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
  const [photoStatus, setPhotoStatus] = useState<string | null>(null)
  const photoStatusTimer = useRef<number | undefined>(undefined)
  const [player] = useState(createPlayer)
  const [input] = useState(createInput)
  const pointerPending = useRef(false)
  const playingInDragMode = useRef(false)
  const noticeTimer = useRef<number | undefined>(undefined)

  const dispatch = useCallback((action: Parameters<typeof transition>[1]) => {
    const next: Session = transition(sessionRef.current, action)
    sessionRef.current = next
    setSession(next)
  }, [])

  const clearFeedback = useCallback(() => {
    setTarget(null)
    setNotice(null)
    window.clearTimeout(noticeTimer.current)
  }, [])

  const clearPhotoState = useCallback(() => {
    photoModeRef.current = false
    setPhotoMode(false)
    setPhotoStatus(null)
    window.clearTimeout(photoStatusTimer.current)
  }, [])

  const pause = useCallback(() => {
    pointerPending.current = false
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    dispatch('pause')
    if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
  }, [input, clearFeedback, clearPhotoState, dispatch])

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
          if (sessionRef.current.phase !== 'playing') document.exitPointerLock()
          return
        }
        pointerPending.current = false
        element.focus({ preventScroll: true })
        dispatch('play')
      } else if (sessionRef.current.phase === 'playing' && !playingInDragMode.current && !photoModeRef.current) {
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
    clearFeedback()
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
        if (current === 'playing' || current === 'instrument' || current === 'artifact') pause()
        if (current === 'settings' || current === 'archive') dispatch('back')
      }
      if (current !== 'playing') return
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

  const inStation = session.phase === 'playing' || session.phase === 'artifact'
  useEffect(() => {
    if (!inStation || hidden || !stationSound) {
      stationAudio.disable()
      return
    }
    void stationAudio.enable().then(() => {
      if (sessionRef.current.phase === 'playing' && !document.hidden) {
        stationAudio.update(true, doorOpenRef.current ? Math.max(0, Math.min(1, (player.z - 3.6) / 4.8)) : 0)
      }
    })
    return () => { stationAudio.dispose() }
  }, [inStation, hidden, stationSound, stationAudio, player])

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
    try { saveAnomalyState(window.localStorage, staircaseAnomaly.id, next) } catch { /* Storage is optional. */ }
  }, [stationAudio])

  const handleGuidanceAvailable = useCallback(() => {
    setGuidanceAvailable(true)
  }, [])

  const handlePassageMix = useCallback((mix: number) => {
    // A frame can finish before React applies the inspection phase to the canvas.
    if (sessionRef.current.phase === 'playing') stationAudio.update(true, mix)
  }, [stationAudio])

  const playStationCue = useCallback((cue: StationCue) => {
    stationAudio.play(cue)
  }, [stationAudio])

  const confirmAnomalyDiscovery = useCallback(() => {
    if (anomalyStateRef.current === 'transformed') handleAnomalyState('discovered')
  }, [handleAnomalyState])

  const onInspect = useCallback((item: Inspectable, recoveredIds: readonly string[] = []) => {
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
    setNotice({
      ...item,
      message: inspectionMessage(
        item.id, recoveredIds, anomalyStateRef.current, doorOpenRef.current, discoveries.current.length > 0,
      ),
    })
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4600)
  }, [input, clearFeedback, dispatch, handleAnomalyState, stationAudio])

  function reset() {
    resetPlayer(player)
    clearInput(input)
    clearFeedback()
    clearPhotoState()
    setDebug(null)
    setResetVersion((version) => version + 1)
  }

  function resetProgress(resetInstrument: () => void) {
    try { clearProgressStorage(window.localStorage) } catch { /* Storage is optional. */ }
    try { window.localStorage.removeItem(ARTIFACT_KEY) } catch { /* Storage is optional. */ }
    discoveries.current = []
    setDiscoveredIds(discoveries.current)
    resetInstrument()
    anomalyStateRef.current = 'dormant'
    doorOpenRef.current = false
    setAnomalyState('dormant')
    setDoorOpen(false)
    setGuidanceAvailable(false)
    setLampFluctuateId(0)
    reset()
  }

  return {
    session, dispatch, player, input, pause, activate, reset, resetProgress, onInspect, onReady, onFailure,
    settings, setSettings, canvas, captureRef, ready, failed, hidden, lockError, mode, touch: display.touch,
    photoMode, photoStatus, enterPhotoMode, exitPhotoMode, openPhotography, takePhoto,
    resetVersion, notice, target, setTarget, debug, setDebug,
    anomalyState, doorOpen, lampFluctuateId, guidanceAvailable,
    stationSound, setStationSound, enableStationFromRadio, discoveredIds, playStationCue,
    onAnomalyState: handleAnomalyState,
    onGuidanceAvailable: handleGuidanceAvailable,
    onPassageMix: handlePassageMix,
    confirmAnomalyDiscovery,
    dpr: renderScale(settings.quality, display.dpr, display.width, display.height),
    retry: () => {
      reset()
      dispatch('home')
      setFailed(false)
    },
  }
}
