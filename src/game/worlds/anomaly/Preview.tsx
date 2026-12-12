import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { createPlayerMotion, look, stepPlayer } from '../../core/player'
import { createInput, clearInput, movement } from '../../core/input'
import { loadSettings, renderScale, type Quality } from '../../state/settings'
import { Ray } from 'three'
import { inspectPane, readEntries, recordEntry, paneTargets } from './glimpses'
import { commercial } from './market'
import { hero } from './layout'
import { residential } from './world'
import { ambience } from './ambience'

const { Scene, metadata } = residential
const collision = residential.getCollision()

function Walk({ onInspect, onText }: { onInspect: (id: string) => void; onText: (text: string) => void }) {
  const ray = useMemo(() => new Ray(), [])
  const [target, focus] = useState('')
  const [quiet, toggle] = useState(false)
  const [notice, show] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => show(''), 4200)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    onText(quiet ? '' : notice || (target ? 'E  ·  Inspect window' : ''))
    return () => onText('')
  }, [notice, target, quiet, onText])
  const p = useMemo(() => ({ ...hero }), []),
    motion = useMemo(() => createPlayerMotion(hero), [])
  const input = useMemo(createInput, [])
  const sound = useMemo<{ current?: ReturnType<typeof ambience> }>(() => ({}), [])
  useEffect(() => {
    const mute = () => {
      sound.current?.close()
      sound.current = undefined
    }
    const clear = () => {
      clearInput(input)
      mute()
    }
    const down = (e: KeyboardEvent) => {
      if (e.repeat || document.hidden) return
      if (e.code === 'KeyH') toggle((q) => !q)
      if (e.code === 'KeyE') input.inspect = true
      if (e.code === 'Space') input.jump = true
      if (e.code === 'KeyM' && window.AudioContext) {
        if (sound.current) mute()
        else sound.current = ambience()
      }
      if (e.code === 'Escape') clear()
      input.keys.add(e.code)
      if (e.code === 'KeyC') {
        Object.assign(p, commercial)
        Object.assign(motion, createPlayerMotion(commercial))
      }
      if (e.code === 'KeyR') {
        Object.assign(p, hero)
        Object.assign(motion, createPlayerMotion(hero))
      }
    }
    const up = (e: KeyboardEvent) => input.keys.delete(e.code)
    const sensitivity = loadSettings(localStorage).sensitivity
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement || e.buttons) look(p, e.movementX, e.movementY, sensitivity)
    }
    const unlock = () => {
      if (!document.pointerLockElement) clear()
    }
    document.addEventListener('pointerlockchange', unlock)
    document.addEventListener('visibilitychange', clear)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    window.addEventListener('pointermove', move)
    Object.assign(window, { streetPose: p })
    return () => {
      clear()
      document.removeEventListener('pointerlockchange', unlock)
      document.removeEventListener('visibilitychange', clear)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      window.removeEventListener('pointermove', move)
      Reflect.deleteProperty(window, 'streetPose')
    }
  }, [input, motion, p, sound])
  useFrame(({ camera }, dt) => {
    const { x, z } = p
    stepPlayer(p, motion, ...movement(input), input.jump, dt, collision, metadata.movement, hero)
    input.jump = false
    sound.current?.tick(motion.grounded ? Math.hypot(p.x - x, p.z - z) : 0, Math.abs(p.x) > 1.68, p.x, p.z)
    camera.position.set(p.x, motion.y + metadata.movement.eyeHeight, p.z)
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    const hit = inspectPane(ray)
    if ((hit?.id ?? '') !== target) focus(hit?.id ?? '')
    if (input.inspect && hit) {
      onInspect(hit.id)
      show(hit.message)
    }
    input.inspect = false
  })
  return null
}
function Diagnostics() {
  useFrame(({ gl }) => {
    Object.assign(window, { streetInfo: gl.info })
  })
  useEffect(
    () => () => {
      Reflect.deleteProperty(window, 'streetInfo')
    },
    [],
  )
  return null
}
function scale(q: Quality) {
  return renderScale(q, devicePixelRatio, innerWidth, innerHeight)
}
export function Preview() {
  const [quality, set] = useState<Quality>(() => loadSettings(localStorage).quality)
  const [dpr, resize] = useState(() => scale(quality))
  const [caption, setCaption] = useState('')
  const [entries, save] = useState(() => readEntries(localStorage))
  const [hidden, hide] = useState(document.hidden)
  const [active, enter] = useState(true)
  useEffect(() => {
    const change = () => hide(document.hidden)
    const update = () => resize(scale(quality))
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === '1') set('low')
      if (e.key === '2') set('standard')
      if (e.key === '3') set('high')
      if (e.code === 'Escape') {
        document.exitPointerLock()
        enter(false)
      }
      if (e.code === 'Enter') enter(true)
    }
    update()
    window.addEventListener('resize', update)
    document.addEventListener('visibilitychange', change)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', change)
      window.removeEventListener('keydown', key)
      window.removeEventListener('resize', update)
    }
  }, [quality])
  const { fov, near, far } = metadata.environment
  return (
    <div
      className="experience"
      style={{ touchAction: 'none' }}
      onClick={(e) => {
        if (active) void e.currentTarget.requestPointerLock?.()?.catch(() => {})
      }}
    >
      <Canvas
        flat
        camera={{ fov, near, far }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        dpr={dpr}
        frameloop={hidden ? 'never' : active ? 'always' : 'demand'}
      >
        <Diagnostics />
        {active && (
          <>
            <Walk onText={setCaption} onInspect={(id) => save(recordEntry(localStorage, entries, id))} />
            <Scene quality={quality} />
          </>
        )}
      </Canvas>
      {active && caption && (
        <div
          role="status"
          style={{
            position: 'absolute',
            bottom: '8%',
            width: '100%',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ background: '#101617d9', padding: '.55em .95em', fontSize: 14 }}>{caption}</span>
        </div>
      )}
      {!active && (
        <div className="entry" style={{ overflowY: 'auto' }}>
          <div className="entry-content" style={{ marginBlock: 'auto' }}>
            <p>WORLD 03 / DEVELOPMENT PREVIEW</p>
            <h1>The Anomaly</h1>
            <p>WASD to walk · Drag to look · Space to jump · R to reset</p>
            <p>1 Low · 2 Standard · 3 High · M for sound</p>
            <p>C for shops · E to inspect · H to hide captions</p>
            {entries.length > 0 && (
              <section aria-label="Window archive">
                <h2>Other lives</h2>
                {paneTargets
                  .filter((t) => entries.includes(t.id))
                  .map((t) => (
                    <p key={t.id}>
                      <strong>{t.name}</strong> · {t.message}
                    </p>
                  ))}
              </section>
            )}
            <button onClick={() => enter(true)}>Enter street</button> <a href="./">Leave preview</a>
          </div>
        </div>
      )}
    </div>
  )
}
