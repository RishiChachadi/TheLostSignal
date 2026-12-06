import { useCallback, useEffect, useRef, useState } from 'react'
import type { Diagnostics } from '../game/core/WorldCanvas'
import { clearInput, createInput, movementKeys } from '../game/core/input'
import { createPlayer, look, resetPlayer } from '../game/core/player'
import type { Inspectable } from '../game/interactions/inspect'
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
  const canvas = useRef<HTMLCanvasElement>(null)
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

  const pause = useCallback(() => {
    pointerPending.current = false
    clearInput(input)
    clearFeedback()
    dispatch('pause')
    if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
  }, [input, clearFeedback, dispatch])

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
      } else if (sessionRef.current.phase === 'playing' && !playingInDragMode.current) {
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
    }
  }, [dispatch, onLockDenied, pause])

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const current = sessionRef.current.phase
      if (event.code === 'Escape') {
        if (current === 'playing' || current === 'instrument') pause()
        if (current === 'settings' || current === 'archive') dispatch('back')
      }
      if (current !== 'playing') return
      if (movementKeys.has(event.code)) {
        event.preventDefault()
        input.keys.add(event.code)
      }
      if (event.code === 'KeyE' && !event.repeat) input.inspect = true
    }
    const keyUp = (event: KeyboardEvent) => { input.keys.delete(event.code) }
    const mouseMove = (event: MouseEvent) => {
      if (canvas.current && document.pointerLockElement === canvas.current && sessionRef.current.phase === 'playing') {
        look(player, event.movementX, event.movementY, settings.sensitivity)
      }
    }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    document.addEventListener('mousemove', mouseMove)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      document.removeEventListener('mousemove', mouseMove)
    }
  }, [dispatch, input, pause, player, settings.sensitivity])

  useEffect(() => {
    try { saveSettings(window.localStorage, settings) } catch { /* Storage is optional. */ }
  }, [settings])

  const onInspect = useCallback((item: Inspectable) => {
    if (item.id === 'receiver' && sessionRef.current.phase === 'playing') {
      clearInput(input)
      clearFeedback()
      dispatch('operate')
      if (canvas.current && document.pointerLockElement === canvas.current) document.exitPointerLock()
      return
    }
    setNotice(item)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4600)
  }, [input, clearFeedback, dispatch])

  function reset() {
    resetPlayer(player)
    clearInput(input)
    clearFeedback()
    setDebug(null)
    setResetVersion((version) => version + 1)
  }

  return {
    session, dispatch, player, input, pause, activate, reset, onInspect, onReady, onFailure,
    settings, setSettings, canvas, ready, failed, hidden, lockError, mode, touch: display.touch,
    resetVersion, notice, target, setTarget, debug, setDebug,
    dpr: renderScale(settings.quality, display.dpr, display.width, display.height),
    retry: () => {
      reset()
      dispatch('home')
      setFailed(false)
    },
  }
}
