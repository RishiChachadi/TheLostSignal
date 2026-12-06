import { useEffect, useState, useRef, useCallback } from 'react'
import { advanceLock, amplification, createReceiverSignal, LOCK_MS, TICK, tuning } from '../game/signal/receiverSignal'
import { createRadioAudio } from '../game/signal/radioAudio'
import { readTransmissions, receiverTransmission, recoverTransmission } from '../game/signal/transmissions'

export function useInstrument(active: boolean) {
  const [recoveredIds, setRecoveredIds] = useState<readonly string[]>(() => {
    try { return readTransmissions(localStorage) } catch { return [] }
  })
  const [frequency, setFrequency] = useState(tuning.initial)
  const [gain, setGain] = useState(amplification.initial)
  const [muted, setMuted] = useState(true)
  const [reading, setReading] = useState({ status: 'Searching', quality: 0, held: 0 })
  const [signal] = useState(createReceiverSignal)
  const controls = useRef({ frequency, gain, muted })
  const audio = useRef<ReturnType<typeof createRadioAudio> | null>(null)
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
      const { frequency, gain, muted } = controls.current
      const sample = signal.analyze(frequency, gain / 100, seed++)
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
      const status = completed.current ? 'Transmission recovered'
        : sample.clipping >= 0.025 ? 'Overload · lower gain'
        : sample.candidate ? 'Holding signal'
        : quality > 70 && sample.level < 0.46 ? 'Weak signal · raise gain'
        : sample.strength > 0.36 ? 'Carrier detected' : 'Searching'
      audio.current?.update(sample.quality, completed.current, muted)
      if (status !== latestStatus || now - lastReport >= 160) {
        latestStatus = status
        lastReport = now
        setReading({ status, quality, held: held / LOCK_MS })
      }
    }, TICK)
    return () => {
      window.clearInterval(timer)
      audio.current?.close()
      audio.current = null
      controls.current.muted = true
      setMuted(true)
      setReading({ status: 'Searching', quality: 0, held: 0 })
    }
  }, [active, signal])

  async function toggleAudio() {
    if (controls.current.muted && !audio.current) {
      if (!window.AudioContext) return
      try {
        const context = new AudioContext()
        let graph: ReturnType<typeof createRadioAudio>
        try { graph = createRadioAudio(context) }
        catch (error) { void context.close().catch(() => {}); throw error }
        audio.current = graph
        await context.resume()
        if (audio.current !== graph) return
      } catch {
        audio.current?.close()
        audio.current = null
        return
      }
    }
    controls.current.muted = !controls.current.muted
    setMuted(controls.current.muted)
    audio.current?.update(reading.quality / 100, recovered, controls.current.muted)
  }

  return { frequency, gain, tune, amplify, signal, muted, toggleAudio, reading, recoveredIds, recovered }
}

export type Instrument = ReturnType<typeof useInstrument>
