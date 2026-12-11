import { describe, expect, it } from 'vitest'
import { initialSession, transition } from '../src/game/state/session'
import { defaults, loadSettings, renderScale, saveSettings, SETTINGS_KEY } from '../src/game/state/settings'

describe('Session transitions', () => {
  it('enters, pauses and resumes in order and ignores inapplicable events', () => {
    expect(transition(initialSession, 'pause')).toBe(initialSession)
    const playing = transition(initialSession, 'play')
    expect(playing.phase).toBe('playing')
    expect(transition(playing, 'settings')).toBe(playing)
    const paused = transition(playing, 'pause')
    expect(paused.phase).toBe('paused')
    expect(transition(paused, 'pause')).toBe(paused)
    expect(transition(paused, 'play').phase).toBe('playing')
  })

  it('returns from settings and the archive to the appropriate screen', () => {
    const paused = transition(transition(initialSession, 'play'), 'pause')
    const settings = transition(paused, 'settings')
    expect(transition(settings, 'play')).toBe(settings)
    expect(transition(settings, 'back').phase).toBe('paused')
    expect(transition(transition(paused, 'archive'), 'back').phase).toBe('paused')
    expect(transition(transition(initialSession, 'archive'), 'back').phase).toBe('entry')
  })
})

describe('Graphics settings', () => {
  it('round-trips settings through versioned storage', () => {
    const values = new Map<string, string>()
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value) },
    }
    const custom = { sensitivity: 1.5, quality: 'high' as const, debug: true }
    saveSettings(storage, custom)
    expect(values.has(SETTINGS_KEY)).toBe(true)
    expect(loadSettings(storage)).toEqual(custom)
  })

  it('recovers from malformed, unsupported and inaccessible storage', () => {
    expect(loadSettings({ getItem: () => '[' })).toEqual(defaults)
    expect(loadSettings({ getItem: () => '{"quality":"unlimited","debug":1,"sensitivity":100}' })).toEqual({
      ...defaults, sensitivity: 2.5,
    })
    expect(loadSettings({ getItem: () => { throw new Error() } })).toEqual(defaults)
    expect(() => saveSettings({ setItem: () => { throw new Error() } }, defaults)).not.toThrow()
  })

  it('keeps low quality below native DPR and caps large drawing buffers', () => {
    expect(renderScale('low', 2, 1280, 720)).toBe(0.85)
    expect(renderScale('high', 1, 1280, 720)).toBe(1)
    expect(renderScale('high', 1, 1920, 1080)).toBe(1)
    const factor = renderScale('high', 3, 3840, 2160)
    expect(factor * factor * 3840 * 2160).toBeLessThanOrEqual(4_147_201)
  })
})
