/** Bounded procedural audio for canyon structural resonance and passage water ambience. */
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

  let closed = false
  let resonancePlayed = false
  let resonanceNodes: AudioNode[] = []

  return {
    update(active: boolean, passageMix: number) {
      if (closed) return
      const t = context.currentTime
      master.gain.setTargetAtTime(active ? 0.08 : 0, t, 0.08)
      waterGain.gain.setTargetAtTime(active ? Math.max(0, Math.min(1, passageMix)) * 0.55 : 0, t, 0.25)
    },
    triggerResonance() {
      if (closed || resonancePlayed) return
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
      resonanceNodes = [env, low, fifth]
    },
    close() {
      if (closed) return
      closed = true
      const finish = context.currentTime + 0.08
      if (context.state === 'running') {
        master.gain.setTargetAtTime(0, context.currentTime, 0.02)
        waterNoise.stop(finish)
        window.setTimeout(dispose, 100)
      } else dispose()
      function dispose() {
        for (const node of [master, waterGain, waterFilter, waterNoise, ...resonanceNodes]) {
          try { node.disconnect() } catch { /* Already disconnected. */ }
        }
        resonanceNodes = []
        void context.close().catch(() => {})
      }
    },
  }
}

export function createStationAudioSession(createContext: () => AudioContext | null) {
  let graph: ReturnType<typeof createStationAudio> | null = null
  let enabled = false
  let pending = false
  let epoch = 0
  return {
    get enabled() {
      return enabled
    },
    async enable() {
      enabled = true
      if (graph || pending) return
      const session = epoch
      pending = true
      let context: AudioContext | null = null
      let nextGraph: ReturnType<typeof createStationAudio> | null = null
      try {
        context = createContext()
        if (!context) return
        nextGraph = createStationAudio(context)
        graph = nextGraph
        await context.resume()
        if (epoch !== session || graph !== nextGraph || !enabled) {
          nextGraph.close()
          if (graph === nextGraph) graph = null
        }
      } catch {
        if (epoch === session && graph === nextGraph) graph = null
        if (nextGraph) nextGraph.close()
        else void context?.close().catch(() => {})
      } finally {
        if (epoch === session) pending = false
      }
    },
    update(active: boolean, passageMix: number) {
      graph?.update(enabled && active, passageMix)
    },
    triggerResonance() {
      if (enabled) graph?.triggerResonance()
    },
    dispose() {
      epoch += 1
      pending = false
      graph?.close()
      graph = null
    },
    disable() {
      enabled = false
      this.dispose()
    },
  }
}
