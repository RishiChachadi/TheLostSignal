import { FinalExperiment } from './finalExperiment'
import { LastExperiment } from './LastExperiment'
import { labRecords, discover, readLabArchive } from './records'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { PerspectiveCamera, Ray } from 'three'
import { observatoryAmbience } from './ambience'
import { createStationAudioSession } from '../../signal/canyonAudio'
import { BlackHole } from '../../rendering/celestial/BlackHole'
import { clearInput, createInput, movement, movementKeys } from '../../core/input'
import { createPlayerMotion, look, resetPlayer, resetPlayerMotion, stepPlayer } from '../../core/player'
import { captureRendererPng, formatPhotoFilename, saveLocalPhotograph } from '../../core/photography'
import { defaults, loadSettings, renderScale, type Quality } from '../../state/settings'
import { DEFAULT_MOVEMENT_CONFIG } from '../registry'
import type { SpawnPoint, WorldCollisionData, WorldInspectable } from '../types'
import { DragLook, JumpButton, MoveStick } from '../../../ui/TouchControls'
import { Laboratories } from './Laboratories'
import { createInstruments, openRooms, world, type Room } from './labs'
import { Controls } from './Controls'
import { arrival, collision, targets } from './layout'
import { GraphicsBoundary } from '../../../ui/GraphicsBoundary'
import { findInspectable } from '../../interactions/inspect'
import { transition, initialSession } from '../../state/session'
import './preview.css'

const labSpawn: SpawnPoint = { id: 'celestial', x: 0, y: 0, z: 17, yaw: -0.055, pitch: 0.065 }
const labCollision: WorldCollisionData = {
  floors: [{ minX: -105, maxX: 105, minZ: -80, maxZ: 115 }],
  obstacles: [], ceilings: [], occluders: [],
}
const parameters = new URLSearchParams(location.search)
const audit = parameters.has('audit')

function View({
  controller, spawn, collision, targets, quality, playing, photo, capture, onTarget, onSeat,
}: {
  controller: ReturnType<typeof createController>
  spawn: SpawnPoint
  collision: WorldCollisionData
  targets: readonly WorldInspectable[]
  quality: Quality
  playing: boolean
  photo: boolean
  capture: React.RefObject<(() => Promise<void>) | null>
  onTarget: (target: WorldInspectable | null) => void
  onSeat: (target: WorldInspectable) => void
}) {
  const { camera, gl, scene, invalidate } = useThree()
  const ray = useMemo(() => new Ray(), [])
  const lastTarget = useRef<WorldInspectable | null>(null)
  useEffect(() => {
    gl.domElement.tabIndex = -1
    gl.domElement.setAttribute('aria-label', 'First-person view of The Singularity')
    capture.current = async () => {
      if (document.hidden) return
      const result = await captureRendererPng(gl, scene, camera)
      if (result) saveLocalPhotograph(result, formatPhotoFilename('singularity'))
    }
    if (audit) Object.assign(window, {
      singularityAudit: { ...controller, camera, scene, info: gl.info, context: gl.getContext() },
    })
    return () => {
      capture.current = null
      if (audit) Reflect.deleteProperty(window, 'singularityAudit')
    }
  }, [camera, capture, controller, gl, scene])
  useEffect(() => {
    const lost = () => controller.onFailure()
    gl.domElement.addEventListener('webglcontextlost', lost)
    return () => gl.domElement.removeEventListener('webglcontextlost', lost)
  }, [controller, gl])
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = 59
      camera.updateProjectionMatrix()
    }
    invalidate()
  }, [camera, invalidate, quality, playing])
  useFrame((_, dt) => {
    const { player, motion, input, seat } = controller
    if (playing && !seat.current && !photo) {
      stepPlayer(player, motion, ...movement(input), input.jump, dt, collision, DEFAULT_MOVEMENT_CONFIG, spawn)
    }
    input.jump = false
    if (playing || controller.room || controller.final.phase !== 'idle') controller.audio.walk(0, player.x, player.z)
    if (seat.current) camera.position.set(...seat.current.position)
    else camera.position.set(player.x, motion.y + DEFAULT_MOVEMENT_CONFIG.eyeHeight, player.z)
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    if (playing && !seat.current && !photo) {
      ray.origin.copy(camera.position)
      camera.getWorldDirection(ray.direction)
      const target = findInspectable(ray, targets, collision.occluders) as WorldInspectable | null
      if (target !== lastTarget.current) {
        lastTarget.current = target
        onTarget(target)
      }
      if (input.inspect && target) onSeat(target)
    }
    input.inspect = false
    if (camera instanceof PerspectiveCamera) {
      const r = controller.room
      if (r) {
        camera.position.set(...world(r, 0, 1.7, r.desk + 1.85))
        camera.rotation.set(r.id === 'quantum' ? -.026 : .093, r.side ? 0 : Math.PI / 2, 0, 'YXZ')
        const small = innerWidth <= 760
        const panel = small ? 0 : 368
        camera.zoom = Math.min(1, (innerWidth - panel) / (innerHeight * 1.58), small ? .48 : 1)
        camera.setViewOffset(innerWidth, innerHeight, panel / 2, small ? innerHeight * .255 : 0, innerWidth, innerHeight)
      } else if (camera.view?.enabled) {
        camera.zoom = 1
        camera.clearViewOffset()
      }
    }
  }, -1)
  return null
}

function createController(spawn: SpawnPoint, onFailure: () => void) {
  let current: AudioContext | null = null
  const audio = createStationAudioSession(() => {
    if (!window.AudioContext) return null
    // Retire the old graph even if a second gesture arrives during the station's short release tail.
    if (current && current.state !== 'closed') void current.close()
    current = new AudioContext()
    return current
  })
  return {
    final: new FinalExperiment(), instruments: createInstruments(), room: null as Room | null,
    player: { ...spawn }, motion: createPlayerMotion(spawn), input: createInput(),
    seat: { current: null as WorldInspectable['seat'] | null }, onFailure,
    audio,
  }
}

function PreviewStage({
  spawn = labSpawn, collision = labCollision, targets = [], playableHall = false, title,
}: {
  spawn?: SpawnPoint
  collision?: WorldCollisionData
  targets?: readonly WorldInspectable[]
  playableHall?: boolean
  title: string
}) {
  const [session, dispatch] = useReducer(transition, initialSession)
  const [active, setActive] = useState(true)
  const [failed, setFailed] = useState(false)
  const onFailure = useCallback(() => setFailed(true), [])
  const controller = useMemo(() => createController(spawn, onFailure), [spawn, onFailure])
  const { input, player, motion, seat } = controller
  const [settings] = useState(() => {
    try { return loadSettings(localStorage) } catch { return defaults }
  })
  const [records, setRecords] = useState<string[]>(readLabArchive)
  const [sound, setSound] = useState(false)
  const [volume, setVolume] = useState(0.55)
  const volumeRef = useRef(volume)
  volumeRef.current = volume
  const relock = useRef(false)
  const audio = controller.audio
  const [quality, setQuality] = useState(settings.quality)
  const [size, setSize] = useState(() => [devicePixelRatio, innerWidth, innerHeight] as const)
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(false)
  const unlockingForPhoto = useRef(false)
  const [photo, setPhoto] = useState(false)
  const [seated, setSeated] = useState(false)
  const [target, setTarget] = useState<WorldInspectable | null>(null)
  const [notice, setNotice] = useState('')
  const touch = useMemo(() => matchMedia('(pointer:coarse)').matches, [])
  const reducedQuery = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const [reduced, setReduced] = useState(reducedQuery.matches)
  const capture = useRef<(() => Promise<void>) | null>(null)
  const playing = session.phase === 'playing'
  const operating = session.phase === 'instrument'
  const running = playing || operating
  const working = active && !failed
  useEffect(() => {
    if (failed) {
      controller.final.dismiss()
      controller.room = null
      clearInput(controller.input)
      document.exitPointerLock?.()
      dispatch('pause')
    }
  }, [failed, controller])
  useEffect(() => () => audio.disable(), [audio])
  useEffect(() => {
    if (!working || hidden || !sound) audio.disable()
    else audio.listen(running)
  }, [audio, hidden, running, sound, volume, working])
  function toggleSound() {
    if (sound) audio.disable()
    else void audio.enable((context) => observatoryAmbience(context, () => volumeRef.current, controller.instruments))
    setSound(!sound)
  }
  function startPlaying() {
    if (sound && !audio.enabled) void audio.enable((context) => observatoryAmbience(context, () => volumeRef.current, controller.instruments))
    dispatch('play')
  }

  const leaveSeat = useCallback(() => {
    seat.current = null
    setSeated(false)
    clearInput(input)
  }, [input, seat])
  const select = useCallback((item: WorldInspectable) => {
    const room = openRooms.find(r => r.id === item.id)
    if (room || item.id === 'last-experiment') {
      if (!room) controller.final.inspect()
      controller.room = room ?? null
      clearInput(input)
      relock.current = Boolean(document.pointerLockElement)
      if (relock.current) {
        unlockingForPhoto.current = true
        document.exitPointerLock()
      }
      dispatch('operate')
      return
    }
    if (!item.seat) {
      setNotice(item.message)
      return
    }
    seat.current = item.seat
    const { position, target } = item.seat
    const x = target[0] - position[0]
    const y = target[1] - position[1]
    const z = target[2] - position[2]
    player.yaw = Math.atan2(-x, -z)
    player.pitch = Math.atan2(y, Math.hypot(x, z))
    clearInput(input)
    setSeated(true)
    setNotice('')
  }, [controller, input, player, seat])
  const reset = useCallback(() => {
    leaveSeat()
    controller.final.dismiss()
    controller.room = null
    resetPlayer(player, spawn)
    resetPlayerMotion(motion, spawn)
    setPhoto(false)
    setTarget(null)
    setNotice('')
  }, [controller, leaveSeat, motion, player, spawn])
  function closeInstrument() {
    controller.final.dismiss()
    controller.room = null
    clearInput(input)
    dispatch('pause')
    dispatch('play')
    const canvas = document.querySelector('canvas')
    requestAnimationFrame(() => canvas?.focus({ preventScroll: true }))
    if (relock.current) void canvas?.requestPointerLock?.()?.catch(() => {})
  }
  const pause = useCallback(() => {
    controller.final.dismiss()
    controller.room = null
    clearInput(input)
    document.exitPointerLock?.()
    dispatch('pause')
  }, [controller, input])
  const exit = () => {
    pause()
    setActive(false)
    reset()
  }
  const enter = () => {
    reset()
    setFailed(false)
    setActive(true)
    startPlaying()
  }
  const togglePhoto = useCallback(() => {
    clearInput(input)
    if (document.pointerLockElement) {
      unlockingForPhoto.current = true
      document.exitPointerLock()
    }
    setPhoto((value) => !value)
  }, [input])

  useEffect(() => {
    const visibility = () => {
      setHidden(document.hidden)
      if (document.hidden) pause()
    }
    const resize = () => setSize([devicePixelRatio, innerWidth, innerHeight])
    const reduce = () => setReduced(reducedQuery.matches)
    const lock = () => {
      const captured = Boolean(document.pointerLockElement)
      setLocked(captured)
      if (captured) return
      clearInput(input)
      if (!unlockingForPhoto.current && playing) pause()
      unlockingForPhoto.current = false
    }
    const move = (event: MouseEvent) => {
      if (working && playing && document.pointerLockElement)
        look(player, event.movementX, event.movementY, settings.sensitivity)
    }
    const blur = () => { clearInput(input); audio.listen(false) }
    const focus = () => { if (sound && running && !document.hidden) audio.listen(true) }
    window.addEventListener('focus', focus)
    const down = (event: KeyboardEvent) => {
      if (session.phase === 'archive' && event.code === 'Escape') dispatch('back')
      if (!working || document.hidden || event.target instanceof HTMLSelectElement ||
        event.target instanceof HTMLInputElement) return
      if (event.code === 'Escape' && playing) {
        pause()
        return
      }
      if (!playing) return
      if (movementKeys.has(event.code) || event.code === 'Space') event.preventDefault()
      if (movementKeys.has(event.code)) input.keys.add(event.code)
      if (event.repeat) return
      if (event.code === 'Space') input.jump = true
      if (event.code === 'KeyE' && !photo) {
        if (seat.current) leaveSeat()
        else input.inspect = true
      }
      if (event.code === 'KeyP') togglePhoto()
      if (event.code === 'KeyR') reset()
      if (event.code === 'Enter' && photo && !(event.target instanceof HTMLButtonElement)) void capture.current?.()
      if (event.code === 'Digit1') setQuality('low')
      if (event.code === 'Digit2') setQuality('standard')
      if (event.code === 'Digit3') setQuality('high')
    }
    const up = (event: KeyboardEvent) => input.keys.delete(event.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('resize', resize)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('pointerlockchange', lock)
    document.addEventListener('mousemove', move)
    reducedQuery.addEventListener('change', reduce)
    return () => {
      clearInput(input)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', blur)
      window.removeEventListener('focus', focus)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('pointerlockchange', lock)
      document.removeEventListener('mousemove', move)
      reducedQuery.removeEventListener('change', reduce)
    }
  }, [audio, sound, running, session.phase, input, player, playing, working, photo, pause, seat, leaveSeat, togglePhoto, reset, reducedQuery, settings.sensitivity])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 6200)
    return () => window.clearTimeout(timeout)
  }, [notice])

  return <main className="experience singularity-preview">
    {working && <div className="world">
      <GraphicsBoundary onFailure={onFailure}>
        <Canvas
          dpr={renderScale(quality, ...size)}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ near: 0.06, far: 520, fov: 59 }}
          frameloop={hidden ? 'never' : running ? 'always' : 'demand'}
        >
          {playableHall && <Laboratories quality={quality} instruments={controller.instruments} running={running} final={controller.final} reduced={reduced} />}
          <BlackHole quality={quality} reduced={reduced} />
          <View controller={controller} spawn={spawn} collision={collision} targets={targets}
            quality={quality} playing={playing} photo={photo} capture={capture}
            onTarget={setTarget} onSeat={select} />
        </Canvas>
      </GraphicsBoundary>
    </div>}
    {working && playing && <>
      {!locked && <DragLook player={player} sensitivity={settings.sensitivity} />}
      {!photo && !seated && <div className="reticle" data-active={Boolean(target)} aria-hidden="true" />}
      {!photo && <div className="prompt" role="status">
        {notice || (seated ? (touch ? '' : 'E · Stand') : target && (touch ? target.name : `E · ${target.name}`))}
      </div>}
      {touch && !photo && !seated && <><MoveStick input={input} /><JumpButton input={input} /></>}
      <div className="singularity-toolbar">
        {photo ? <>
          <button onClick={() => void capture.current?.()}>Save photograph</button>
          <button onClick={togglePhoto}>Close photo mode</button>
        </> : <>
          {(touch || !locked) && (seated || target) && <button onClick={() => {
            if (seated) leaveSeat()
            else input.inspect = true
          }}>{seated ? 'Stand' : 'Inspect'}</button>}
          {!touch && !locked && <button onClick={() => {
            const element = document.querySelector('canvas')
            void element?.requestPointerLock?.()?.catch(() => {})
          }}>Capture mouse</button>}
          <button onClick={togglePhoto}>Photo</button>
          <button onClick={pause}>Pause</button>
        </>}
      </div>
    </>}
    {working && operating && !controller.room && <LastExperiment experiment={controller.final} close={closeInstrument} />}
    {working && operating && controller.room && <Controls room={controller.room} instruments={controller.instruments}
      close={closeInstrument} record={() => setRecords(discover(records, controller.room!))} />}
    {session.phase === 'archive' && <section className="singularity-menu lab-archive" aria-label="Archive">
      <h1>Observation archive</h1>
      {records.length === 0 && <p>Inspect an anomalous record at a console to keep it here.</p>}
      {Object.values(labRecords).filter(item => records.includes(item.id)).map(item =>
        <details key={item.id} open>
          <summary>{item.name}</summary>
          <p><b>Observed</b> · {item.observed}</p>
          <p><b>Science</b> · {item.science}</p>
          <p><b>Fictional anomaly</b> · {item.fiction}</p>
          <p><i>{item.message}</i></p>
        </details>)}
      <button autoFocus onClick={() => dispatch('back')}>Back</button>
    </section>}
    {session.phase !== 'archive' && (!working || !running) && <section className="singularity-menu" aria-label="Singularity preview">
      <p>WORLD 04 / DEVELOPMENT PREVIEW</p>
      <h1>{title}</h1>
      {failed && <p role="status">WebGL 2 is unavailable or the graphics context was lost.</p>}
      {playableHall && <button onClick={() => dispatch('archive')}>Archive · {records.length}</button>}
      <label>Quality
        <select value={quality} onChange={(event) => setQuality(event.target.value as Quality)}>
          <option value="low">Low</option><option value="standard">Standard</option><option value="high">High</option>
        </select>
      </label>
      <button className="primary" onClick={working ? startPlaying : enter}>
        {working && session.phase === 'paused' ? 'Resume' : 'Enter preview'}
      </button>
      {working && <><button onClick={reset}>Reset position</button><button onClick={exit}>Unload preview</button></>}
      {working && playableHall && <>
        <button onClick={toggleSound}>{sound ? 'Mute ambience' : 'Enable ambience'}</button>
        <label>Ambience volume <input type="range" min="0" max="1" step=".05" value={volume}
          onChange={event => setVolume(Number(event.target.value))} /></label>
      </>}
      <a href={parameters.get('stage') === 'celestial' ? '?preview=singularity' : '?preview=singularity&stage=celestial'}>
        {parameters.get('stage') === 'celestial' ? 'Observatory' : 'Celestial laboratory'}
      </a>
      <a href={location.pathname}>Return to The Lost Signal</a>
      {!touch && <small>WASD to walk · drag to look · Space to jump · E to inspect · P for photo · Esc to pause</small>}
    </section>}
  </main>
}

export function Preview() {
  if (parameters.get('stage') === 'celestial') return <PreviewStage title="Celestial laboratory" />
  return <PreviewStage title="The Singularity" spawn={arrival} collision={collision} targets={targets} playableHall />
}
