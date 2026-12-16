import { energy, trailSize, type Pendulums } from './pendulums'
import { optics, capacity, type Detector } from './optics'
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

function Light({ d, refresh }: { d: Detector, refresh: () => void }) {
  const { settings: o } = d
  const hits = useRef<HTMLOutputElement>(null)
  useEffect(() => {
    d.onSample = () => {
      if (hits.current) hits.current.textContent = d.count + ' / ' + capacity + ' hits' + (d.count === capacity ? ' · Reset to clear' : '')
    }
    return () => { d.onSample = undefined }
  }, [d])
  function change(part: Partial<typeof optics>) { d.configure(part); refresh() }
  function view(events: boolean) { d.events = events; d.reset(); refresh() }
  return <>
    <div className="lab-row">
      <button aria-pressed={!d.events} onClick={() => view(false)}>Intensity</button>
      <button aria-pressed={d.events} onClick={() => view(true)}>Detections</button>
    </div>
    {d.events && <output ref={hits} />}
    <div className="lab-row">
      <button aria-pressed={!o.two} onClick={() => change({ two: false })}>One slit</button>
      <button aria-pressed={o.two} onClick={() => change({ two: true })}>Two slits</button>
    </div>
    <Slider name="Wavelength" value={o.nm} min={380} max={750} step={5} unit="nm" change={nm => change({ nm })} />
    <Slider name="Slit width" value={o.width} min={5} max={44} step={1} unit="µm" change={width => change({ width })} />
    {o.two && <>
      <Slider name="Separation" value={o.gap} min={45} max={240} step={1} unit="µm" change={gap => change({ gap })} />
      <Slider name="Path distinguishability" value={o.path} min={0} max={1} step={.05} unit="" change={path => change({ path })} />
    </>}
    {d.events && <Slider name="Detection rate" value={d.rate} min={100} max={5000} step={100} unit="/ s"
      change={v => { d.rate = v; refresh() }} />}
    <details><summary>What makes a fringe?</summary>
      <p>Light from two openings can reinforce or cancel. Narrower slits spread light wider.
        The blue screen shows relative brightness in false colour.</p>
      <p>Intensity shows classical waves. Detections sample individual hits from the same far-field pattern.
        A physical path marker reduces visibility to √(1 − D²). No human observer is required.</p>
      <p>Changing the optics clears the plate. The outer edges are at sin θ = ±0.018.</p>
    </details>
  </>
}

function Motion({ p, refresh }: { p: Pendulums, refresh: () => void }) {
  const diagnostics = useRef<HTMLOutputElement>(null)
  useEffect(() => {
    p.onSample = () => {
      if (diagnostics.current) diagnostics.current.textContent =
        'Δ tips   ' + p.distance.toFixed(4) + ' m\nA   ' + energy(p.a).toFixed(4) + ' J\nB   ' + energy(p.b).toFixed(4) + ' J'
    }
    return () => { p.onSample = undefined }
  }, [p])
  function start(field: 'upper' | 'lower' | 'offset', value: number) {
    p[field] = value
    p.reset()
    refresh()
  }
  return <>
    <output ref={diagnostics} style={{ whiteSpace: 'pre' }} />
    <div className="lab-row">
      <button aria-pressed={p.offset === 0} onClick={() => start('offset', 0)}>Identical</button>
      <button aria-pressed={p.trails} onClick={() => { p.trails = !p.trails; refresh() }}>Trails {p.trails ? 'on' : 'off'}</button>
    </div>
    <Slider name="Upper angle" min={-175} max={175} step={1} value={p.upper} unit="°" change={v => start('upper', v)} />
    <Slider name="Lower angle" min={-175} max={175} step={1} value={p.lower} unit="°" change={v => start('lower', v)} />
    <Slider name="B · upper offset" min={0} max={2} step={.01} value={p.offset} unit="°" change={v => start('offset', v)} />
    <details><summary>How far apart?</summary>
      <p>Δ measures tip separation with the pivots aligned. A and B show mechanical energy above the resting position.
      Small differences can grow rapidly at high energies. Other starts give regular swings.</p>
      <p>Angles start from vertical down. Every edit releases both from rest. Each rod is 1.05 m with a 1 kg bob.
        The solver takes 480 fourth-order Runge–Kutta steps per simulated second.</p>
    </details>
  </>
}

// Only this fictional recorder duplicates a trace. The live ribbons remain independent.
function recordedPath(p: Pendulums) {
  let points = ''
  for (let i = 0; i < p.length; i++) {
    const j = (p.head + trailSize - 1 - i) % trailSize * 4
    points += (p.history[j] * 27).toFixed(1) + ',' + (-p.history[j + 1] * 27).toFixed(1) + ' '
  }
  return points
}

export function Controls({ room, instruments, close, record }: {
  room: Room, instruments: Instruments, close: () => void, record: () => void
}) {
  const device = instruments[room.id]
  const [, render] = useState(0)
  const refresh = () => render(i => i + 1)
  const dialog = useRef<HTMLDialogElement>(null)
  const [trace, setTrace] = useState('')
  const [anomaly, show] = useState(false)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    const timer = room.id !== 'chaos' ? undefined : window.setInterval(refresh, 100)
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
    if (room.id === 'quantum') {
      instruments.quantum.events = true
      instruments.quantum.rate = 3800
      instruments.quantum.configure(optics)
    } else if (room.id === 'chaos') {
      Object.assign(instruments.chaos, { speed: 2, trails: true, upper: 132, lower: -30, offset: .15 })
      instruments.chaos.reset()
    } else instruments.relativity.speed = 1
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
    {room.id === 'quantum' && <Light d={instruments.quantum} refresh={refresh} />}
    {room.id === 'chaos' && <Motion p={instruments.chaos} refresh={refresh} />}
    {'speed' in device && <label>Playback <select value={device.speed} onChange={e => { device.speed = +e.target.value; refresh() }}>
      {[.25, .5, 1, 2, 4].map(v => <option value={v} key={v}>{v}×</option>)}
    </select></label>}
    {room.id === 'chaos' && !anomaly && instruments.chaos.distance < .1
      ? <small>Recorder armed · inspect when the tips differ by 0.1 m. Try Quick demo.</small>
      : <button onClick={() => {
        if (room.id === 'chaos') {
          if (instruments.chaos.distance < .1) return
          setTrace(recordedPath(instruments.chaos))
        }
        show(true)
        record()
      }}>Inspect anomalous record</button>}
    {anomaly && <aside role="status"><strong>Unclassified · fictional observation</strong>
      {room.id === 'relativity' && <p>Clock B · +00.41 s<br />Recorded 2 s before the start.</p>}
      {room.id === 'quantum' && <p><svg viewBox="0 0 300 42" aria-label="Outlier beyond plate">
        <rect x="20" y="5" width="216" height="30" fill="#657bc455" stroke="#abc"/>
        <circle cx="272" cy="20" r="5" fill="#fad0ff"/>
      </svg>Hit at sin θ = +0.024<br />Plate ends at +0.018. Excluded from counts.</p>}
      {room.id === 'chaos' && <><p>Two distinct paths. One duplicate recording.</p>
        <svg viewBox="0 0 260 124" aria-label="Fictional matching recordings">
          {[65, 195].map(x => <polyline key={x} points={trace} transform={'translate(' + x + ',62)'}
            fill="none" stroke={x === 65 ? '#ffbd82' : '#91e8f8'} />)}
        </svg></>}
      <small>Saved to the preview Archive</small>
    </aside>}
  </dialog>
}
