import { useEffect, useState, useRef, useCallback } from 'react'
import {
  advanceLock, amplification, createReceiverSignal, describeSignalStatus, LOCK_MS, TICK, tuning,
} from '../game/signal/receiverSignal'
import { createRadioAudioSession } from '../game/signal/radioAudio'
import { readTransmissions, receiverTransmission, recoverTransmission } from '../game/signal/transmissions'

export function useInstrument(active: boolean, onAudioEnable?: () => void) {
  const [recoveredIds, setRecoveredIds] = useState<readonly string[]>(() => {
    try { return readTransmissions(localStorage) } catch { return [] }
  })
  const [frequency, setFrequency] = useState(tuning.initial)
  const [gain, setGain] = useState(amplification.initial)
  const [muted, setMuted] = useState(true)
  const [reading, setReading] = useState({ status: 'Searching', quality: 0, held: 0 })
  const [signal] = useState(createReceiverSignal)
  const controls = useRef({ frequency, gain })
  const latestQuality = useRef(0)
  const activeRef = useRef(active)
  activeRef.current = active
  const [audioSession] = useState(() =>
    createRadioAudioSession(() => (window.AudioContext ? new AudioContext() : null)),
  )
  const recovered = recoveredIds.includes(receiverTransmission.id)
  const completed = useRef(recovered)
  const archive = useRef(recoveredIds)

  const tune = useCallback((value: number, relative = false) => {
    const next = relative ? controls.current.frequency + value : value
    controls.current.frequency = Math.min(tuning.max, Math.max(tuning.min, next))
    setFrequency(controls.current.frequency)
  }, [])
  const amplify = useCallback((value: number, relative = false) => {
    const next = relative ? controls.current.gain + value : value
    controls.current.gain = Math.min(amplification.max, Math.max(amplification.min, next))
    setGain(controls.current.gain)
  }, [])

  useEffect(() => {
    if (!active) return
    let held = 0
    let seed = 431
    let last = performance.now()
    let latestStatus = ''
    let lastReport = 0
    let lastFrequency = controls.current.frequency
    let lastGain = controls.current.gain
    const timer = window.setInterval(() => {
      if (completed.current) {
        window.clearInterval(timer)
        return
      }
      const now = performance.now()
      const { frequency, gain } = controls.current
      const sample = signal.analyze(frequency, gain / 100, seed++)
      latestQuality.current = sample.quality
      if (frequency !== lastFrequency || gain !== lastGain) held = 0
      lastFrequency = frequency
      lastGain = gain
      held = advanceLock(held, sample.candidate, now - last)
      last = now
      if (held >= LOCK_MS && !completed.current) {
        completed.current = true
        window.clearInterval(timer)
        const event = { type: 'signal-recovered', transmission: receiverTransmission } as const
        try { archive.current = recoverTransmission(localStorage, archive.current, event) }
        catch { archive.current = [...archive.current, event.transmission.id] }
        setRecoveredIds(archive.current)
        window.dispatchEvent(new CustomEvent(event.type, { detail: event }))
      }
      const quality = Math.round(sample.quality * 100)
      const status = describeSignalStatus(sample, completed.current)
      audioSession.update(sample.quality, completed.current)
      if (status !== latestStatus || now - lastReport >= 160) {
        latestStatus = status
        lastReport = now
        setReading({ status, quality, held: held / LOCK_MS })
      }
    }, TICK)
    return () => {
      window.clearInterval(timer)
      audioSession.dispose()
      latestQuality.current = 0
      setMuted(true)
      setReading({ status: 'Searching', quality: 0, held: 0 })
    }
  }, [active, audioSession, signal])

  const toggleAudio = useCallback(async () => {
    if (!activeRef.current) return
    const nextMuted = await audioSession.toggle(() => ({
      quality: latestQuality.current,
      recovered: completed.current,
    }))
    if (activeRef.current) {
      setMuted(nextMuted)
      if (!nextMuted) onAudioEnable?.()
    }
  }, [audioSession, onAudioEnable])

  const resetInstrument = useCallback(() => {
    completed.current = false
    archive.current = []
    controls.current.frequency = tuning.initial
    controls.current.gain = amplification.initial
    setFrequency(tuning.initial)
    setGain(amplification.initial)
    setRecoveredIds([])
    setReading({ status: 'Searching', quality: 0, held: 0 })
  }, [])

  return {
    frequency, gain, tune, amplify, signal, muted, toggleAudio, reading, recoveredIds, recovered, resetInstrument,
  }
}

export type Instrument = ReturnType<typeof useInstrument>
