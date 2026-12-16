import type { WorldAmbience } from '../worlds/types'

export type StationCue = 'step' | 'splash' | 'snow-step' | 'paper' | 'shuffle' | 'ocean' | 'memory' | 'restoration' | 'tape-stop' | 'tape-drive' | 'guitar' | 'creak'

const cues = {
  step: { duration: 0.18, frequency: 145, level: 0.43, pulses: [0], attack: 0.012 },
  splash: { duration: 0.24, frequency: 420, level: 0.48, pulses: [0, 0.06], attack: 0.015 },
  'snow-step': { duration: 0.22, frequency: 740, level: 0.34, pulses: [0], attack: 0.026 },
  paper: { duration: 0.28, frequency: 820, level: 0.33, pulses: [0, 0.11], attack: 0.026 },
  shuffle: { duration: 0.44, frequency: 1180, level: 0.46, pulses: [0, 0.08, 0.14, 0.21, 0.32], attack: 0.014 },
  ocean: { duration: 2.7, frequency: 280, level: 0.55, pulses: [0], attack: 0.85 },
  memory: { duration: 2.8, frequency: 520, level: 0.35, pulses: [0], attack: 0.55 },
  'tape-stop': { duration: 0.33, frequency: 1040, level: 0.26, pulses: [0, 0.12], attack: 0.012 },
  'tape-drive': { duration: 1.35, frequency: 230, level: 0.22, pulses: [0, 0.15, 0.45], attack: 0.035 },
  guitar: { duration: 2.8, frequency: 196, level: 0.18, pulses: [0], attack: 0.015 },
  creak: { duration: 1.9, frequency: 118, level: 0.11, pulses: [0], attack: 0.48 },
  restoration: { duration: 3.1, frequency: 392, level: 0.34, pulses: [0], attack: 0.65 },
} satisfies Record<StationCue, { duration: number; frequency: number; level: number; pulses: number[]; attack: number }>

/** One bounded graph for the station, passage and physical artifacts. */
export function createStationAudio(context: AudioContext) {
  const master = context.createGain()
  const waterGain = context.createGain()
  const waterFilter = context.createBiquadFilter()
  const waterNoise = context.createBufferSource()
  const sampleCount = context.sampleRate * 2
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate)
  const channel = buffer.getChannelData(0)
  let seed = 919
  let smooth = 0
  for (let i = 0; i < channel.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const white = seed / 2147483648 - 1
    smooth = smooth * 0.94 + white * 0.06
    channel[i] = smooth * 3.2
  }
  waterNoise.buffer = buffer
  waterNoise.loop = true
  waterFilter.type = 'bandpass'
  waterFilter.frequency.value = 340
  waterFilter.Q.value = 0.85
  waterGain.gain.value = 0
  master.gain.value = 0
  waterNoise.connect(waterFilter).connect(waterGain).connect(master)
  master.connect(context.destination)
  waterNoise.start()

  const hum = context.createOscillator()
  const humGain = context.createGain()
  hum.type = 'triangle'
  hum.frequency.value = 58
  humGain.gain.value = 0.046
  hum.connect(humGain).connect(master)
  hum.start()

  let inspecting = false
  let lastMix = -1
  let lastActive = false
  let lastHum = true
  let currentCue: { source: AudioBufferSourceNode; env: GainNode; disconnect: () => void } | undefined
  const activeCues = new Set<{ source: AudioBufferSourceNode; disconnect: () => void }>()
  let variation = 0
  let nextCreak = 36

  function stopCue(fade = true) {
    if (!currentCue) return
    const cue = currentCue
    currentCue = undefined
    if (fade && context.state === 'running') {
      const now = context.currentTime
      cue.env.gain.cancelScheduledValues?.(now)
      cue.env.gain.setTargetAtTime(0.0001, now, 0.012)
      try { cue.source.stop(now + 0.045) } catch { /* Already stopped. */ }
    } else {
      try { cue.source.stop() } catch { /* Already stopped. */ }
      cue.disconnect()
      activeCues.delete(cue)
    }
  }

  let closing: Promise<void> | undefined
  let resonancePlayed = false
  let resonanceNodes: AudioNode[] = []

  return {
    update(active: boolean, passageMix: number, ambientHum = true, coldInterior = false) {
      if (closing) return
      if (inspecting) {
        inspecting = false
        stopCue(false)
      }
      const mix = Math.max(0, Math.min(1, passageMix))
      const humTarget = ambientHum ? (coldInterior ? 0.022 : 0.046) * (1 - mix) : 0
      if (active && coldInterior && context.currentTime >= nextCreak) {
        nextCreak = context.currentTime + 39 + variation % 11
        if (!currentCue) this.play('creak')
      }
      if (lastActive === active && lastHum === ambientHum && Math.abs(lastMix - mix) < 0.025 && (mix !== 0 || lastMix === 0)) return
      lastActive = active
      lastHum = ambientHum
      lastMix = mix
      const t = context.currentTime
      master.gain.setTargetAtTime(active ? 0.08 : 0, t, 0.08)
      waterGain.gain.setTargetAtTime(active ? mix * 0.55 : 0, t, 0.25)
      humGain.gain.setTargetAtTime(humTarget, t, 0.25)
    },
    inspect() {
      if (closing) return
      inspecting = true
      lastMix = -1
      stopCue(false)
      waterGain.gain.setTargetAtTime(0, context.currentTime, 0.06)
      humGain.gain.setTargetAtTime(0.027, context.currentTime, 0.1)
      master.gain.setTargetAtTime(0.08, context.currentTime, 0.04)
    },
    play(cue: StationCue) {
      if (closing || context.state !== 'running') return
      const movementCue = cue === 'step' || cue === 'splash' || cue === 'snow-step'
      const localMechanism = cue === 'tape-stop' || cue === 'tape-drive' || cue === 'creak'
      if (!localMechanism && cue !== 'guitar' && cue !== 'memory' && cue !== 'restoration' &&
        (inspecting ? movementCue : !movementCue)) return
      stopCue(true)
      if (cue === 'memory' || cue === 'restoration' || cue === 'guitar') {
        // Gentle warm psychedelic/plucked pentatonic chord texture (original synthesis, bounded release)
        const t = context.currentTime
        const env = context.createGain()
        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = cue === 'guitar' ? 1420 : cue === 'restoration' ? 920 : 1150
        env.gain.setValueAtTime(0.0001, t)
        env.gain.linearRampToValueAtTime(cue === 'guitar' ? 0.14 : 0.24, t + (cue === 'guitar' ? 0.028 : 0.35))
        env.gain.exponentialRampToValueAtTime(0.0001, t + 2.9)
        const freqs = cue === 'guitar' ? [146.83, 220, 349.23] : cue === 'restoration' ? [196, 293.66, 392] : [220, 329.63, 440]
        const oscs = freqs.map((freq, index) => {
          const osc = context.createOscillator()
          osc.type = 'triangle'
          osc.frequency.value = freq
          osc.connect(filter)
          osc.start(t + (cue === 'guitar' ? index * 0.17 : 0))
          osc.stop(t + 3.0)
          return osc
        })
        filter.connect(env).connect(master)
        const nodes = [env, filter, ...oscs]
        resonanceNodes.push(...nodes)
        oscs.at(-1)!.onended = () => {
          for (const node of nodes) node.disconnect()
          resonanceNodes = resonanceNodes.filter((node) => !nodes.includes(node as typeof nodes[number]))
        }
        return
      }
      const { duration, frequency, level, pulses, attack } = cues[cue]
      const source = context.createBufferSource()
      const filter = context.createBiquadFilter()
      const env = context.createGain()
      const t = context.currentTime
      const offset = (variation++ * 0.381966) % 2
      source.buffer = buffer
      source.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = frequency * (cue === 'step' || cue === 'splash' ? 0.83 + offset * 0.17 : 1)
      filter.Q.value = cue === 'ocean' ? 0.55 : cue === 'splash' ? 0.65 : 0.9
      source.connect(filter).connect(env).connect(master)
      env.gain.value = 0
      for (const [index, pulse] of pulses.entries()) {
        const end = pulses[index + 1] ?? duration
        env.gain.setValueAtTime(0.0001, t + pulse)
        env.gain.linearRampToValueAtTime(level * (index % 2 ? 0.67 : 1), t + pulse + attack)
        env.gain.exponentialRampToValueAtTime(0.0001, t + end)
      }
      const disconnect = () => {
        source.onended = null
        source.disconnect()
        filter.disconnect()
        env.disconnect()
        activeCues.delete(entry)
      }
      const entry = { source, env, disconnect }
      currentCue = entry
      activeCues.add(entry)
      source.onended = () => {
        disconnect()
        if (currentCue === entry) currentCue = undefined
      }
      source.start(t, offset)
      source.stop(t + duration)
    },
    triggerResonance() {
      if (closing || resonancePlayed) return
      resonancePlayed = true
      const t = context.currentTime
      const env = context.createGain()
      const low = context.createOscillator()
      const fifth = context.createOscillator()
      low.type = 'sine'
      low.frequency.setValueAtTime(58, t)
      low.frequency.exponentialRampToValueAtTime(49, t + 2.6)
      fifth.type = 'triangle'
      fifth.frequency.setValueAtTime(87, t)
      fifth.frequency.exponentialRampToValueAtTime(74, t + 2.6)
      env.gain.setValueAtTime(0.0001, t)
      env.gain.linearRampToValueAtTime(0.55, t + 0.45)
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.9)
      low.connect(env)
      fifth.connect(env)
      env.connect(master)
      low.start(t)
      fifth.start(t)
      low.stop(t + 3.0)
      fifth.stop(t + 3.0)
      resonanceNodes.push(env, low, fifth)
    },
    close() {
      if (closing) return closing
      let complete!: () => void
      closing = new Promise(resolve => { complete = resolve })
      const finish = context.currentTime + 0.08
      if (context.state === 'running') {
        master.gain.setTargetAtTime(0, context.currentTime, 0.02)
        waterNoise.stop(finish)
        hum.stop(finish)
        for (const cue of activeCues) {
          try { cue.source.stop(finish) } catch { /* Already stopped. */ }
        }
        globalThis.setTimeout(dispose, 100)
      } else dispose()
      return closing
      function dispose() {
        stopCue(false)
        for (const cue of [...activeCues]) {
          try { cue.source.stop() } catch { /* Already stopped. */ }
          cue.disconnect()
        }
        activeCues.clear()
        for (const node of [master, waterGain, waterFilter, waterNoise, hum, humGain, ...resonanceNodes]) {
          try { node.disconnect() } catch { /* Already disconnected. */ }
        }
        resonanceNodes = []
        void context.close().catch(() => {}).finally(complete)
      }
    },
  }
}

export function createStationAudioSession(createContext: () => AudioContext | null) {
  let worldAmbience: WorldAmbience | undefined
  let graph: ReturnType<typeof createStationAudio> | null = null
  let enabled = false
  let pending = false
  let epoch = 0
  let released: Promise<void> | undefined
  let listening = false
  let ambienceVolume = 1
  return {
    get enabled() {
      return enabled
    },
    async enable(createAmbience?: (context: AudioContext) => WorldAmbience) {
      enabled = true
      if (graph || pending) return
      const session = epoch
      pending = true
      let context: AudioContext | null = null
      let nextGraph: ReturnType<typeof createStationAudio> | null = null
      try {
        if (released) await released
        if (epoch !== session || !enabled) return
        context = createContext()
        if (!context) return
        nextGraph = createStationAudio(context)
        worldAmbience = createAmbience?.(context)
        worldAmbience?.listen(listening, ambienceVolume)
        graph = nextGraph
        await context.resume()
        if (epoch !== session || graph !== nextGraph || !enabled) {
          void nextGraph.close()
          if (graph === nextGraph) graph = null
        }
      } catch {
        if (epoch === session && graph === nextGraph) graph = null
        if (nextGraph) released = nextGraph.close()
        else void context?.close().catch(() => {})
      } finally {
        if (epoch === session) pending = false
      }
    },
    update(active: boolean, passageMix: number, ambientHum = true, coldInterior = false) {
      graph?.update(enabled && active && !worldAmbience, passageMix, ambientHum, coldInterior)
    },
    listen(active: boolean, volume = ambienceVolume) {
      listening = active
      ambienceVolume = volume
      worldAmbience?.listen(active, volume)
    },
    walk(distance: number, x: number, z: number) {
      if (enabled) worldAmbience?.tick(distance, Math.abs(x) > 1.68, x, z)
    },
    inspect() {
      if (enabled && !worldAmbience) graph?.inspect()
    },
    play(cue: StationCue) {
      if (enabled && !worldAmbience) graph?.play(cue)
    },
    triggerResonance() {
      if (enabled) graph?.triggerResonance()
    },
    dispose() {
      epoch += 1
      pending = false
      worldAmbience?.listen(false)
      worldAmbience = undefined
      if (graph) released = graph.close()
      graph = null
    },
    disable() {
      enabled = false
      listening = false
      this.dispose()
    },
  }
}
