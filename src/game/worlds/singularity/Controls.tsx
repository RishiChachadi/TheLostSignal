import { useEffect, useRef, useState } from 'react'
import { gamma, type Clocks } from './clocks'
import type { Instruments, Room } from './labs'

function Slider({ name, value, min, max, step, unit, change }: {
  name: string, value: number, min: number, max: number, step: number, unit: string, change: (v: number) => void
}) {
  return <label>{name} <b>{value} {unit}</b>
    <input type="range" aria-label={name} value={value} min={min} max={max} step={step}
      onChange={e => change(e.target.valueAsNumber)} />
  </label>
}

function Time({ clock, refresh }: { clock: Clocks, refresh: () => void }) {
  const reference = useRef<HTMLElement>(null)
  const moving = useRef<HTMLElement>(null)
  useEffect(() => {
    clock.onSample = () => {
      if (!reference.current || !moving.current) return
      reference.current!.textContent = clock.t.toFixed(2) + ' s'
      moving.current!.textContent = clock.tau.toFixed(2) + ' s'
    }
    clock.onSample()
    return () => { clock.onSample = undefined }
  }, [clock])
  const gravity = clock.mode === 'gravity'
  return <>
    <div className="lab-row">
      <button aria-pressed={!gravity} onClick={() => { clock.configure('velocity', .8); refresh() }}>Velocity</button>
      <button aria-pressed={gravity} onClick={() => { clock.configure('gravity', 2); refresh() }}>Gravity</button>
    </div>
    <output>{gravity ? 'Distant' : 'Reference'} <b ref={reference} /><br />
      {gravity ? 'Stationary' : 'Moving'} <b ref={moving} /><br />
      {gravity ? 'Clock rate' : 'Lorentz factor γ'} <b>{(gravity ? clock.rate : gamma(clock.value)).toFixed(4)}</b>
    </output>
    <Slider name={gravity ? 'Radius' : 'Speed'} value={clock.value} min={gravity ? 1.01 : 0}
      max={gravity ? 20 : .999} step={gravity ? .01 : .001} unit={gravity ? 'rₛ' : 'c'}
      change={v => { clock.configure(clock.mode, v); refresh() }} />
    {!gravity && <div className="lab-row">{[0, .6, .8, .99].map(v => <button key={v}
      aria-pressed={clock.value === v} onClick={() => { clock.configure('velocity', v); refresh() }}>{v}c</button>)}</div>}
    <details><summary>What sets the pace?</summary>
      {gravity ? <p>A clock held still above a nonrotating spherical mass ticks more slowly than one far away.
        Its rate is √(1 − rₛ/r). We measure radius in Schwarzschild radii, rₛ.</p>
        : <p>In the selected inertial frame, the moving clock earns one second per γ reference seconds.
          γ = 1/√(1 − (v/c)²). Here c is light speed. We omit turns and reunion.</p>}
      <p>Each change starts a new comparison. The orbits illustrate motion only.</p>
    </details>
  </>
}

export function Controls({ room, instruments, close, record }: {
  room: Room, instruments: Instruments, close: () => void, record: () => void
}) {
  const device = instruments[room.id as keyof Instruments]
  const [, render] = useState(0)
  const refresh = () => render(i => i + 1)
  const dialog = useRef<HTMLDialogElement>(null)
  const [anomaly, show] = useState(false)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    const timer = room.id === 'relativity' ? undefined : window.setInterval(refresh, 100)
    return () => { clearInterval(timer); element.close() }
  }, [room])
  useEffect(() => {
    if (!anomaly) return
    dialog.current?.querySelector('aside')?.scrollIntoView({ block: 'nearest' })
    const timer = window.setTimeout(() => show(false), 6500)
    return () => clearTimeout(timer)
  }, [anomaly])
  function demo() {
    if (room.id === 'relativity') instruments.relativity.configure('velocity', .99)
    device.speed = 1
    device.paused = false
    refresh()
  }
  return <dialog ref={dialog} className="lab-panel" aria-label={room.title}
    style={{ '--accent': room.color } as React.CSSProperties}
    onCancel={e => { e.preventDefault(); close() }}>
    <header>{room.id} <button onClick={close}>Step away</button></header>
    <h2>{room.title}</h2>
    <div className="lab-row"><button onClick={demo}>Quick demo</button>
      <button onClick={() => { device.paused = !device.paused; refresh() }}>{device.paused ? 'Resume' : 'Pause'}</button>
      <button onClick={() => { device.reset(); refresh() }}>Reset</button></div>
    {room.id === 'relativity' && <Time clock={instruments.relativity} refresh={refresh} />}
    <label>Playback <select value={device.speed} onChange={e => { device.speed = +e.target.value; refresh() }}>
      {[.25, .5, 1, 2, 4].map(v => <option value={v} key={v}>{v}×</option>)}
    </select></label>
    <button onClick={() => { show(true); record() }}>Inspect anomalous record</button>
    {anomaly && <aside role="status"><strong>Unclassified · fictional observation</strong>
      {room.id === 'relativity' && <p>Clock B · +00.41 s<br />Recorded 2 s before the start.</p>}
    </aside>}
  </dialog>
}
