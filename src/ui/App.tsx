import { useEffect, useRef, useState } from 'react'
import { WorldCanvas } from '../game/core/WorldCanvas'
import { MAX_SENSITIVITY, MIN_SENSITIVITY, type Quality } from '../game/state/settings'
import { GraphicsBoundary } from './GraphicsBoundary'
import { DragLook, MoveStick } from './TouchControls'
import { useGame } from './useGame'
import { useInstrument } from './useInstrument'
import { InstrumentPanel } from './InstrumentPanel'
import { transmissions } from '../game/signal/transmissions'

export function App() {
  const game = useGame()
  const { phase } = game.session
  const playing = phase === 'playing'
  const operating = phase === 'instrument'
  const instrument = useInstrument(operating)
  const heading = useRef<HTMLHeadingElement>(null)
  const initiallyMounted = useRef(false)
  const [showControls, setShowControls] = useState(true)

  useEffect(() => {
    if (initiallyMounted.current && phase !== 'playing') heading.current?.focus()
    initiallyMounted.current = true
  }, [phase, game.failed])

  useEffect(() => {
    if (!playing || !showControls) return
    const timer = window.setTimeout(() => setShowControls(false), 5500)
    return () => window.clearTimeout(timer)
  }, [playing, showControls])

  const lockHelp = game.lockError && (
    <div className="lock-help">
      <p role="status">Mouse capture is unavailable.</p>
      <button className="text-button" onClick={() => game.activate(true)}>Continue with drag look</button>
    </div>
  )

  return (
    <main className="experience">
      {!game.failed && (
        <div className="world">
          <GraphicsBoundary onFailure={game.onFailure}>
            <WorldCanvas
              canvas={game.canvas} player={game.player} input={game.input} dpr={game.dpr} quality={game.settings.quality}
              preview={phase === 'entry' || (phase === 'archive' && game.session.archiveReturn === 'entry')}
              playing={playing} operating={operating} instrument={instrument} hidden={game.hidden} debug={game.settings.debug} resetVersion={game.resetVersion}
              onReady={game.onReady} onFailure={game.onFailure}
              onTarget={game.setTarget} onInspect={game.onInspect} onDebug={game.setDebug}
            />
          </GraphicsBoundary>
        </div>
      )}

      {phase === 'entry' && !game.failed && (
        <section className="entry" aria-labelledby="title">
          <div className="entry-content">
            <p className="signal"><span aria-hidden="true" />TRANSMISSION ORIGIN: UNKNOWN</p>
            <h1 id="title" ref={heading} tabIndex={-1}>THE LOST<br />SIGNAL</h1>
            <button className="primary" disabled={!game.ready} onClick={() => game.activate()}>
              Enter Signal <span aria-hidden="true">↗</span>
            </button>
            {lockHelp}
          </div>
          <button className="text-button entry-archive" onClick={() => game.dispatch('archive')}>Read the archive</button>
        </section>
      )}

      {playing && !game.failed && (
        <>
          {game.mode === 'drag' && <DragLook player={game.player} sensitivity={game.settings.sensitivity} />}
          <div className="reticle" data-active={Boolean(game.target)} aria-hidden="true" />
          <div className="prompt" aria-live="polite">
            {game.target && <>{!game.touch && <kbd>E</kbd>}{game.target.name}</>}
          </div>
          {showControls && !game.touch && (
            <p className="entry-controls">
              WASD / arrows to move · {game.mode === 'drag' ? 'Drag' : 'Mouse'} to look · Esc to pause
            </p>
          )}
          {game.notice && <p className="notice" role="status">{game.notice.message}</p>}
          {game.touch && (
            <>
              <MoveStick input={game.input} />
              <button className="touch-pause" onClick={game.pause}>Pause</button>
              <button className="touch-inspect" disabled={!game.target}
                onClick={() => { game.input.inspect = true }}>Inspect</button>
            </>
          )}
          {game.mode === 'drag' && !game.touch && (
            <button className="touch-pause" onClick={game.pause}>Pause</button>
          )}
          {game.settings.debug && game.debug && (
            <div className="debug" data-testid="diagnostics">
              X {game.debug.x.toFixed(2)} · Z {game.debug.z.toFixed(2)} · Y {game.debug.y.toFixed(2)}<br />
              Yaw {game.debug.yaw.toFixed(2)} · Pitch {game.debug.pitch.toFixed(2)}<br />
              {game.debug.calls} draw calls · {game.debug.triangles.toLocaleString('en-US')} triangles · DPR {game.debug.dpr.toFixed(2)}
            </div>
          )}
        </>
      )}

      {operating && <InstrumentPanel instrument={instrument} exit={game.pause} />}

      {!playing && !operating && (phase !== 'entry' || game.failed) && (
        <section className="scrim" aria-labelledby="menu-title">
          <div className="panel">
            {phase === 'archive' ? (
              <>
                <p className="signal">WORLD 00 / THE RECEIVER</p>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Archive</h1>
                <dl className="archive">
                  <dt>Receiver</dt><dd>An analog workstation faces a ringed planet across an open concrete chasm. The carrier signal is present. Its source remains unresolved.</dd>
                  <dt>Archive cabinet</dt><dd>Empty folders and a blank transmission log.</dd>
                  <dt>Exit</dt><dd>The next transmission has yet to be recovered.</dd>
                </dl>
                {transmissions.filter(({ id }) => instrument.recoveredIds.includes(id)).map((item) => (
                  <pre className="archive-transmission" key={item.id}>{item.lines.join('\n')}</pre>
                ))}
                <button onClick={() => game.dispatch('back')}>Back</button>
              </>
            ) : game.failed ? (
              <>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Signal interrupted</h1>
                <p>The 3D receiver needs an active WebGL 2 context.</p>
                <button onClick={game.retry}>Retry graphics</button>
                <button onClick={() => game.dispatch('archive')}>Read the archive</button>
              </>
            ) : phase === 'settings' ? (
              <>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Settings</h1>
                <label className="setting" htmlFor="look-sensitivity">
                  <span>Look sensitivity <span className="setting-value" aria-hidden="true">{game.settings.sensitivity.toFixed(2)}</span></span>
                  <input id="look-sensitivity" type="range" min={MIN_SENSITIVITY} max={MAX_SENSITIVITY} step={0.05}
                    value={game.settings.sensitivity}
                    onChange={(event) => game.setSettings({ ...game.settings, sensitivity: event.target.valueAsNumber })} />
                </label>
                <label className="setting">
                  Graphics quality
                  <select value={game.settings.quality}
                    onChange={(event) => game.setSettings({ ...game.settings, quality: event.target.value as Quality })}>
                    <option value="low">Low</option><option value="standard">Medium</option><option value="high">High</option>
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" checked={game.settings.debug}
                    onChange={(event) => game.setSettings({ ...game.settings, debug: event.target.checked })} />
                  Show debug information
                </label>
                <button onClick={() => game.dispatch('back')}>Back</button>
              </>
            ) : (
              <>
                <p className="signal">WORLD 00 / THE RECEIVER</p>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Paused</h1>
                <button className="primary" onClick={() => game.activate()}>Resume</button>
                <button onClick={() => game.dispatch('settings')}>Settings</button>
                <button onClick={game.reset}>Reset Position</button>
                <button onClick={() => game.dispatch('archive')}>Read the archive</button>
                <p className="controls">{game.touch ? 'Stick to move · drag to look · Inspect to interact' :
                  `WASD or arrows to move · ${game.mode === 'drag' ? 'drag' : 'mouse'} to look · E to interact`}</p>
                {lockHelp}
              </>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
