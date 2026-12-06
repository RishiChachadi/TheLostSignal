import { useEffect, useRef, useState, type RefObject } from 'react'
import { amplification, tuning } from '../game/signal/receiverSignal'
import { receiverTransmission } from '../game/signal/transmissions'
import type { Instrument } from './useInstrument'

export function InstrumentPanel({ instrument, exit, frequencyRef, gainRef }: {
  instrument: Instrument
  exit: () => void
  frequencyRef?: RefObject<HTMLInputElement | null>
  gainRef?: RefObject<HTMLInputElement | null>
}) {
  const [hint, setHint] = useState(false)
  const [showTranscript, setShowTranscript] = useState(false)
  const fallbackControl = useRef<HTMLInputElement>(null)
  const firstControl = frequencyRef ?? fallbackControl
  const leave = useRef<HTMLButtonElement>(null)
  useEffect(() => { (firstControl.current ?? leave.current)?.focus() }, [firstControl, instrument.recovered])
  const { frequency, gain, reading, recovered } = instrument
  return <section className="instrument-panel" aria-label="Receiver controls">
    {recovered ? <p className="instrument-status" role="status">Transmission 001 recovered · saved to Archive</p>
      : <>
        <div className="instrument-status">
          <span role="status">{reading.status}</span>
          <meter aria-label="Signal coherence" min={0} max={100} value={reading.quality} />
          {reading.held > 0 && <progress aria-label="Reception lock" max={1} value={reading.held} />}
        </div>
        <div className="instrument-sliders">
          <label>Frequency <span>{frequency} Hz</span>
            <input ref={firstControl} aria-label="Frequency" type="range" min={tuning.min} max={tuning.max} step={tuning.step}
              value={frequency} onChange={(event) => instrument.tune(event.target.valueAsNumber)} />
          </label>
          <label>Gain <span>{gain}%</span>
            <input ref={gainRef} aria-label="Gain" type="range" min={amplification.min} max={amplification.max} step={amplification.step}
              value={gain} onChange={(event) => instrument.amplify(event.target.valueAsNumber)} />
          </label>
        </div>
      </>}
    {recovered && <pre id="receiver-transcript" className="archive-transmission"
      hidden={!showTranscript}>{receiverTransmission.lines.join('\n')}</pre>}
    {hint && !recovered && <p className="instrument-hint">Sweep slowly around 400–500 Hz. Look for two steady pulses of different heights, then hold. Lower the gain if the trace clips.</p>}
    <div className="instrument-actions">
      <button type="button" onClick={() => { void instrument.toggleAudio() }}>{instrument.muted ? 'Enable radio audio' : 'Mute radio audio'}</button>
      {!recovered && <button type="button" aria-expanded={hint} onClick={() => setHint(!hint)}>Tuning hint</button>}
      {recovered && <button type="button" aria-expanded={showTranscript} aria-controls="receiver-transcript"
        onClick={() => setShowTranscript(!showTranscript)}>Read transcript</button>}
      <button ref={leave} type="button" onClick={exit}>Leave receiver</button>
    </div>
  </section>
}
