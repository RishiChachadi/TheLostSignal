import { labRecords } from '../game/worlds/singularity/records'
import { anomalyRecords } from '../game/worlds/anomaly/records'
import recoveredTake from '../assets/audio/cold-take-04.ogg?no-inline'
import { coldStorageRecords, restorationDiscovery } from '../game/worlds/coldStorage/records'
import { useCallback, useEffect, useRef, useState } from 'react'
import { anomalyArchiveEntry, isExitUnlocked } from '../game/anomalies/anomaly'
import { WorldCanvas } from '../game/core/WorldCanvas'
import { MAX_SENSITIVITY, MIN_SENSITIVITY, type Quality } from '../game/state/settings'
import type { WorldInspectable } from '../game/worlds/types'
import { GraphicsBoundary } from './GraphicsBoundary'
import { DragLook, JumpButton, MoveStick } from './TouchControls'
import { useGame } from './useGame'
import { useInstrument } from './useInstrument'
import { InstrumentPanel } from './InstrumentPanel'
import { artifacts } from '../content/artifacts'
import { ArtifactPanel, ArtifactRecord } from './ArtifactPanel'
import { transmissions } from '../game/signal/transmissions'

export function App() {
  const game = useGame()
  const { phase } = game.session
  const playing = phase === 'playing'
  const operating = phase === 'instrument'
  const inspecting = phase === 'artifact'
  const transitioning = phase === 'transitioning'
  const artifact = game.session.artifact
  const footstep = useCallback((inWater: boolean) => {
    const inSnow = game.activeWorldMeta.id === 'cold-storage' && game.player.z > -0.2
    game.playStationCue(inWater ? 'splash' : inSnow ? 'snow-step' : 'step')
  }, [game.activeWorldMeta.id, game.playStationCue, game.player])
  const WorldInstrument = game.activeWorld?.InstrumentPanel
  const instrument = useInstrument(operating && !game.session.worldInstrument, game.enableStationFromRadio)
  const archiveTake = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const take = archiveTake.current
    if (game.hidden) take?.pause()
    return () => take?.pause()
  }, [phase, game.hidden])

  const heading = useRef<HTMLHeadingElement>(null)
  const frequencySlider = useRef<HTMLInputElement>(null)
  const gainSlider = useRef<HTMLInputElement>(null)
  const initiallyMounted = useRef(false)
  const [showControls, setShowControls] = useState(true)
  const [confirmReset, setConfirmReset] = useState(false)
  const handleInspect = useCallback(
    (item: WorldInspectable) => game.onInspect(item, instrument.recoveredIds),
    [game.onInspect, instrument.recoveredIds],
  )
  const handleFocusControl = useCallback((control: 'frequency' | 'gain') => {
    (control === 'frequency' ? frequencySlider : gainSlider).current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (initiallyMounted.current && phase !== 'playing') heading.current?.focus()
    if (phase !== 'settings') setConfirmReset(false)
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

  const memoryTideUnlocked = game.worldProgress.unlockedWorlds.includes('memory-tide')
  const memoryTideDiscoveries = game.worldProgress.worldDiscoveries['memory-tide'] ?? []
  const coldStorageUnlocked = game.worldProgress.unlockedWorlds.includes('cold-storage')
  const coldStorageDiscoveries = game.worldProgress.worldDiscoveries['cold-storage'] ?? []
  const activeDiscoveries = game.worldProgress.worldDiscoveries[game.activeWorldMeta.id] ?? []
  const worldLabel = `${game.activeWorldMeta.code} / ${game.activeWorldMeta.name.toUpperCase()}`

  return (
    <main className="experience">
      {!game.failed && (
        <div className="world" style={{ background: game.activeWorldMeta.environment.skyColor }}>
          {game.activeWorld && (
            <GraphicsBoundary onFailure={game.onFailure}>
              <WorldCanvas
                activeWorld={game.activeWorld}
                canvas={game.canvas} captureRef={game.captureRef}
                player={game.player} playerMotion={game.playerMotion} input={game.input}
                dpr={game.dpr} quality={game.settings.quality}
                preview={phase === 'entry' || (phase === 'archive' && game.session.archiveReturn === 'entry')}
                playing={playing} photoMode={game.photoMode} operating={operating} worldInstrument={game.session.worldInstrument} seatedView={game.seatedView} instrument={instrument} onFocusControl={handleFocusControl}
                hasTriggerTransmission={instrument.recovered}
                anomalyState={game.anomalyState} doorOpen={game.doorOpen} lampFluctuateId={game.lampFluctuateId}
                worldDiscoveries={activeDiscoveries} restorationPhase={game.restorationPhase}
                onAnomalyState={game.onAnomalyState} onGuidanceAvailable={game.onGuidanceAvailable}
                onWorldWalk={game.onWorldWalk} onAmbientMix={game.onAmbientMix} onFootstep={footstep}
                hidden={game.hidden} debug={game.settings.debug} resetVersion={game.resetVersion}
                onReady={game.onReady} onFailure={game.onFailure}
                onTarget={game.setTarget} onInspect={handleInspect} onDebug={game.setDebug}
              />
            </GraphicsBoundary>
          )}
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
            {!game.ready && <p className="entry-loading" role="status">Establishing signal…</p>}
            {lockHelp}
          </div>
          <button className="text-button entry-archive" onClick={() => game.dispatch('archive')}>Read the archive</button>
        </section>
      )}

      {playing && !game.failed && (
        <>
          {(game.mode === 'drag' || game.photoMode) && <DragLook player={game.player} sensitivity={game.settings.sensitivity} />}
          {!game.photoMode && !game.seatedView && (
            <>
              <div className="reticle" data-active={Boolean(game.target)} aria-hidden="true" />
              <div className="prompt" aria-live="polite">
                {game.target && <>{!game.touch && <kbd>E</kbd>}{game.target.name}</>}
              </div>
              {showControls && !game.touch && (
                <p className="entry-controls">
                  WASD / arrows move · Space jump · {game.mode === 'drag' ? 'Drag' : 'Mouse'} look · P photo · Esc pause
                </p>
              )}
              {game.notice && <p className="notice" role="status">{game.notice.message}</p>}
              {!game.notice && game.guidanceAvailable && game.anomalyState === 'transformed' && (
                <p className="notice" role="status">Low structural resonance from the north observation bay.</p>
              )}
            </>
          )}
          {!game.photoMode && game.seatedView && (
            <section className="photo-bar seat-bar" aria-label="Observation bench">
              <div className="photo-meta">
                <p className="signal">OVERLOOK · {game.activeWorldMeta.name.toUpperCase()}</p>
                <p className="photo-status" role="status">{game.seatedView.label}</p>
              </div>
              <div className="photo-actions">
                <button type="button" onClick={game.exitSeatedView}>Stand up</button>
                {game.seatedView.freeLook && <button type="button" onClick={game.enterPhotoMode}>Photo</button>}
              </div>
            </section>
          )}
          {game.touch && !game.seatedView && (
            <>
              <MoveStick input={game.input} />
              {!game.photoMode && (
                <>
                  <div className="touch-actions">
                    <button type="button" onClick={game.enterPhotoMode}>Photo</button>
                    <button type="button" className="touch-pause" onClick={game.pause}>Pause</button>
                  </div>
                  <JumpButton input={game.input} />
                  <button type="button" className="touch-inspect" disabled={!game.target}
                    onClick={() => { game.input.inspect = true }}>Inspect</button>
                </>
              )}
            </>
          )}
          {!game.photoMode && game.mode === 'drag' && !game.touch && (
            <button type="button" className="touch-pause" onClick={game.pause}>Pause</button>
          )}
          {game.photoMode && (
            <section className="photo-bar" aria-label="Photography mode">
              <div className="photo-meta">
                <p className="signal">VIEWFINDER · {game.activeWorldMeta.name.toUpperCase()}</p>
                <p className="photo-status" role="status">
                  {game.photoStatus ?? (game.touch ? 'Drag to frame · tap Capture' : 'Drag to frame · C capture · P exit')}
                </p>
              </div>
              <div className="photo-actions">
                <button type="button" className="primary" onClick={() => { void game.takePhoto() }}>Capture photo</button>
                <button type="button" onClick={game.exitPhotoMode}>Exit photography</button>
              </div>
            </section>
          )}
          {!game.photoMode && game.settings.debug && game.debug && (
            <div
              className="debug"
              data-testid="diagnostics"
              data-world={game.debug.worldId}
              data-geometries={game.debug.geometries}
              data-textures={game.debug.textures}
            >
              X {game.debug.x.toFixed(2)} · Z {game.debug.z.toFixed(2)} · Y {game.debug.y.toFixed(2)}<br />
              Yaw {game.debug.yaw.toFixed(2)} · Pitch {game.debug.pitch.toFixed(2)}<br />
              {game.debug.calls} draw calls · {game.debug.triangles.toLocaleString('en-US')} triangles · {game.debug.bufferWidth} × {game.debug.bufferHeight} · DPR {game.debug.dpr.toFixed(2)}
            </div>
          )}
        </>
      )}

      {transitioning && (
        <section
          className={`transition-veil${game.transitionError ? ' has-panel' : ''}`}
          data-tone={game.transitionStatus?.tone ?? 'warm-emergence'}
          aria-live="polite"
          aria-labelledby={game.transitionError || game.transitionStatus?.slow ? 'transition-title' : undefined}
        >
          {game.transitionError ? (
            <div className="panel" role="alert">
              <p className="signal">TRANSITION INTERRUPTED</p>
              <h1 id="transition-title" ref={heading} tabIndex={-1}>Threshold unreachable</h1>
              <p>{game.transitionError.message}</p>
              <button type="button" className="primary" onClick={game.retryFailedTransition}>Retry transition</button>
              <button type="button" onClick={() => { void game.cancelFailedTransition() }}>Return to safe world</button>
            </div>
          ) : game.transitionStatus?.slow ? (
            <div className="transition-card" role="status">
              <p className="signal">WORLD TRANSITION</p>
              <h1 id="transition-title" ref={heading} tabIndex={-1}>{game.transitionStatus.title}</h1>
              <p>{game.transitionStatus.subtitle}</p>
            </div>
          ) : null}
        </section>
      )}
      {!transitioning && game.veilTone && (
        <div className="transition-veil is-releasing" data-tone={game.veilTone} aria-hidden="true" />
      )}

      {operating && game.session.worldInstrument && WorldInstrument && (
        <WorldInstrument id={game.session.worldInstrument} close={game.closeWorldInstrument} record={game.recordInstrumentDiscovery} />
      )}
      {operating && !game.session.worldInstrument && (
        <InstrumentPanel
          instrument={instrument}
          exit={game.pause}
          frequencyRef={frequencySlider}
          gainRef={gainSlider}
        />
      )}

      {inspecting && artifact && (
        <ArtifactPanel key={artifact.id} artifact={artifact} leave={() => game.activate()}
          onShuffle={() => game.playStationCue('shuffle')} lockHelp={lockHelp} />
      )}

      {!playing && !operating && !inspecting && !transitioning && (phase !== 'entry' || game.failed) && (
        <section className="scrim" aria-labelledby="menu-title">
          <div className="panel">
            {phase === 'archive' ? (
              <>
                <p className="signal">{worldLabel}</p>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Archive</h1>
                <dl className="archive">
                  <dt>Receiver</dt>
                  <dd>
                    {instrument.recovered
                      ? 'An analog workstation faces a ringed planet across an open concrete chasm. Transmission 001 has been locked; its origin resolves to Earth, 2026, though the record remains incomplete.'
                      : 'An analog workstation faces a ringed planet across an open concrete chasm. The carrier signal is present. Its source remains unresolved.'}
                  </dd>
                  <dt>Archive cabinet</dt>
                  <dd>
                    {isExitUnlocked(game.anomalyState)
                      ? 'Transmission 001 and Anomaly 001 are logged in the archive.'
                      : instrument.recovered
                        ? 'Transmission 001 is logged in the archive.'
                        : game.discoveredIds.length
                          ? 'Personal artifact records are available in the archive. The transmission log is blank.'
                          : 'Empty folders and a blank transmission log.'}
                  </dd>
                  <dt>Exit</dt>
                  <dd>
                    {game.doorOpen
                      ? 'The south bulkhead stands open onto a flooded concrete passage.'
                      : isExitUnlocked(game.anomalyState)
                        ? 'Bulkhead unsealed. The south exit can now be opened.'
                        : 'The next transmission has yet to be recovered.'}
                  </dd>
                  {memoryTideUnlocked && (
                    <>
                      <dt>World 01 · Memory Tide</dt>
                      <dd>
                        {memoryTideDiscoveries.includes('boat-released') && memoryTideDiscoveries.includes('memory-courtyard-fragment')
                          ? 'Paper boat launched across the basin. Memory fragment logged in the east colonnade; mountain ascent unlocked beyond the southern gate.'
                          : memoryTideDiscoveries.includes('boat-released')
                            ? 'Paper boat released onto the shallow basin. The sunlit east colonnade remains quiet across the water.'
                            : memoryTideDiscoveries.includes('memory-courtyard-fragment')
                              ? 'Gathering bench fragment logged in the east colonnade. A folded boat still rests near the north water steps.'
                              : memoryTideDiscoveries.includes('stepwell-plinth')
                                ? 'Stepwell courtyard reached. Sandstone plinth logged beside still water.'
                                : 'Flooded threshold open beyond the south bulkhead.'}
                      </dd>
                    </>
                  )}
                  {(coldStorageUnlocked || coldStorageDiscoveries.length > 0) && (
                    <>
                      <dt>World 02 · Cold Storage</dt>
                      <dd>
                        {coldStorageDiscoveries.includes('cold-restoration-bench')
                          ? `Restoration bench active (${coldStorageDiscoveries.length} alpine archive note${coldStorageDiscoveries.length === 1 ? '' : 's'} logged).`
                          : 'Mountainside archive reached above the twilight valley.'}
                      </dd>
                    </>
                  )}
                </dl>
                {Object.entries(coldStorageRecords).filter(([id]) => coldStorageDiscoveries.includes(id)).map(([id, record]) => (
                  <article className="archive-transmission" key={id}>
                    <h3>{record.title}</h3>
                    <p>{record.text}</p>
                    {id === restorationDiscovery && (
                      <audio ref={archiveTake} src={recoveredTake} controls preload="none" muted={!game.stationSound}
                        aria-label="Play recovered reel Take 04" />
                    )}
                  </article>
                ))}
                {game.worldProgress.unlockedWorlds.includes('anomaly') && (
                  <section aria-labelledby="anomaly-log-title">
                    <h2 id="anomaly-log-title">World 03 · The Anomaly</h2>
                    {Object.entries(anomalyRecords).filter(([id]) =>
                      game.worldProgress.worldDiscoveries.anomaly?.includes(id),
                    ).map(([id, record]) => (
                      <article className="archive-transmission" key={id}>
                        <h3>{record.name}</h3>
                        <p>{record.message}</p>
                      </article>
                    ))}
                  </section>
                )}
                {Object.values(labRecords).filter(record =>
                  game.worldProgress.worldDiscoveries.singularity?.includes(record.id),
                ).map(record => (
                  <article className="archive-transmission" key={record.id}>
                    <h3>{record.name}</h3>
                    <p><strong>Observed</strong> · {record.observed}</p>
                    <p><strong>Science</strong> · {record.science}</p>
                    <p><strong>Fictional anomaly</strong> · {record.fiction}</p>
                    <p>{record.message}</p>
                  </article>
                ))}
                {transmissions.filter(({ id }) => instrument.recoveredIds.includes(id)).map((item) => (
                  <pre className="archive-transmission" key={item.id}>{item.lines.join('\n')}</pre>
                ))}
                {isExitUnlocked(game.anomalyState) && (
                  <pre className="archive-transmission">{anomalyArchiveEntry.lines.join('\n')}</pre>
                )}
                {game.discoveredIds.length > 0 && (
                  <section className="artifact-archive" aria-labelledby="artifact-log-title">
                    <h2 id="artifact-log-title">Personal artifacts</h2>
                    {artifacts.filter(({ id }) => game.discoveredIds.includes(id)).map((item) => (
                      <details key={item.id}>
                        <summary><span aria-hidden="true">{item.id}</span>{item.name}</summary>
                        <ArtifactRecord artifact={item} />
                      </details>
                    ))}
                  </section>
                )}
                {game.anomalyState === 'transformed' && (
                  <button type="button" onClick={game.confirmAnomalyDiscovery}>Log exterior observation</button>
                )}
                <button onClick={() => game.dispatch('back')}>Back</button>
              </>
            ) : game.failed ? (
              <>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Signal interrupted</h1>
                <p>The 3D scene needs an active WebGL 2 context.</p>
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
                  <input type="checkbox" checked={game.stationSound}
                    onChange={(event) => game.setStationSound(event.target.checked)} />
                  Station ambience and interaction sounds
                </label>
                <label className="setting">
                  Chapter ambience volume
                  <input type="range" min={0} max={1} step={.05} value={game.settings.ambienceVolume ?? 1}
                    onChange={event => game.setSettings({ ...game.settings, ambienceVolume: event.target.valueAsNumber })} />
                </label>
                <label className="check">
                  <input type="checkbox" checked={game.settings.debug}
                    onChange={(event) => game.setSettings({ ...game.settings, debug: event.target.checked })} />
                  Show debug information
                </label>
                {confirmReset ? (
                  <div className="confirm-reset" role="group" aria-label="Confirm progress reset">
                    <p>Erase recovered transmissions, anomaly progress, world progression and artifact discoveries?</p>
                    <div className="confirm-actions">
                      <button type="button" onClick={() => {
                        void game.resetProgress(instrument.resetInstrument)
                        setConfirmReset(false)
                      }}>Confirm progress reset</button>
                      <button type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmReset(true)}>Reset Progress</button>
                )}
                <button onClick={() => game.dispatch('back')}>Back</button>
              </>
            ) : (
              <>
                <p className="signal">{worldLabel}</p>
                <h1 id="menu-title" ref={heading} tabIndex={-1}>Paused</h1>
                <button className="primary" onClick={() => game.activate()}>Resume</button>
                <button type="button" onClick={game.openPhotography}>Photography mode</button>
                <button onClick={() => game.dispatch('settings')}>Settings</button>
                <button onClick={game.reset}>Reset Position</button>
                <button onClick={() => game.dispatch('archive')}>Read the archive</button>
                <p className="controls">{game.touch ? 'Stick move · drag look · Jump/Inspect buttons' :
                  `WASD/arrows move · Space jump · ${game.mode === 'drag' ? 'drag' : 'mouse'} look · E interact · P photo`}</p>
                {lockHelp}
              </>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
