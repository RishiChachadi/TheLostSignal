import { describe, expect, it } from 'vitest'
import { artifactById } from '../src/content/artifacts'
import { factorial, shuffleDeck, standardDeck } from '../src/game/artifacts/cards'
import { ARTIFACT_KEY, discoverArtifact, readDiscoveries } from '../src/game/artifacts/discoveries'
import { ANOMALY_KEY, readAnomalies } from '../src/game/anomalies/anomaly'
import { readTransmissions, TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { initialSession, transition } from '../src/game/state/session'
import { inspectables, occluders, findInspectable } from '../src/game/interactions/inspect'
import { Ray, Vector3 } from 'three'

function makeStorage(values: Record<string, string> = {}) {
  const data = new Map(Object.entries(values))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  }
}

describe('Personal artifacts', () => {
  it('merges discoveries, deduplicates and preserves both M05 save records', () => {
    const storage = makeStorage({
      [TRANSMISSION_KEY]: '["001"]',
      [ANOMALY_KEY]: '{"anomaly-001":"resolved"}',
    })
    expect(readDiscoveries(storage)).toEqual([])
    const first = discoverArtifact(storage, [], '001')
    expect(discoverArtifact(storage, first, '001')).toBe(first)
    expect(discoverArtifact(storage, [], '004')).toEqual(['001', '004'])
    expect(readDiscoveries(storage)).toEqual(['001', '004'])
    expect(readTransmissions(storage)).toEqual(['001'])
    expect(readAnomalies(storage)['anomaly-001']).toBe('resolved')
  })

  it('handles malformed saves, unknown IDs and unavailable storage', () => {
    expect(readDiscoveries(makeStorage({ [ARTIFACT_KEY]: '[' }))).toEqual([])
    expect(readDiscoveries(makeStorage({ [ARTIFACT_KEY]: '[null,8,"999","001","001"]' }))).toEqual(['001'])
    const unavailable = { getItem: () => { throw new Error() }, setItem: () => { throw new Error() } }
    expect(readDiscoveries(unavailable)).toEqual([])
    expect(discoverArtifact(unavailable, [], '002')).toEqual(['002'])
    expect(discoverArtifact(null, [], '001')).toEqual(['001'])
    expect(discoverArtifact(null, [], '999')).toEqual([])
  })

  it('inspects only in play, and returns to play or pause without retaining the selection', () => {
    const artifact = artifactById.get('001')!
    expect(transition(initialSession, { inspect: artifact })).toBe(initialSession)
    const playing = transition(initialSession, 'play')
    const inspecting = transition(playing, { inspect: artifact })
    expect(inspecting).toMatchObject({ phase: 'artifact', artifact })
    expect(transition(inspecting, 'play')).toEqual(playing)
    expect(transition(inspecting, 'pause')).toEqual(transition(playing, 'pause'))
  })

  it('uses the same short-range, occlusion-aware ray as the Receiver', () => {
    const deck = inspectables.find(({ id }) => id === 'artifact-001')!
    const center = deck.bounds.getCenter(new Vector3())
    const cast = (origin: Vector3) =>
      findInspectable(new Ray(origin, center.clone().sub(origin).normalize()), inspectables, occluders)
    expect(cast(new Vector3(-3.75, 1.7, -1.16))).toBe(deck)
    expect(cast(new Vector3(-2.5, 1.7, -1.16))).toBeNull()
    expect(cast(new Vector3(-5.95, 1.7, -1.16))).toBeNull()
  })
})

describe('The Impossible Deck', () => {
  it('shuffles all 52 distinct cards without mutating the canonical deck', () => {
    const names = standardDeck.map(({ name }) => name)
    expect(names).toHaveLength(52)
    expect(new Set(names).size).toBe(52)
    expect(shuffleDeck(() => 0.99999).map(({ name }) => name)).toEqual(names)
    const shuffled = shuffleDeck(() => 0).map(({ name }) => name)
    expect(shuffled).toEqual([...names.slice(1), names[0]])
    expect(new Set(shuffleDeck().map(({ name }) => name))).toEqual(new Set(names))
    expect(standardDeck.map(({ name }) => name)).toEqual(names)
  })

  it('computes factorial exactly', () => {
    expect(factorial(0n)).toBe(1n)
    expect(factorial(5n)).toBe(120n)
    expect(factorial(52n).toString()).toBe('80658175170943878571660636856403766975289505440883277824000000000000')
    expect(() => factorial(-1n)).toThrow(RangeError)
  })
})
