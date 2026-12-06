/** A bounded audio graph owned by one instrument session. */
export function createRadioAudio(context: AudioContext) {
  const master = context.createGain()
  const hiss = context.createGain()
  const carrier = context.createGain()
  const oscillator = context.createOscillator()
  const noise = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const samples = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const samplesAt = samples.getChannelData(0)
  let seed = 731
  for (let i = 0; i < samplesAt.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samplesAt[i] = seed / 2147483648 - 1
  }
  noise.buffer = samples
  noise.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = 990
  oscillator.type = 'sine'
  oscillator.frequency.value = 330
  master.gain.value = 0
  hiss.gain.value = 0.32
  carrier.gain.value = 0
  noise.connect(filter).connect(hiss).connect(master)
  oscillator.connect(carrier).connect(master)
  master.connect(context.destination)
  oscillator.start()
  noise.start()
  let closed = false
  let acknowledged = false
  return {
    update(quality: number, recovered: boolean, muted: boolean) {
      if (closed) return
      const t = context.currentTime
      master.gain.setTargetAtTime(muted ? 0 : 0.065, t, 0.035)
      hiss.gain.setTargetAtTime(recovered ? 0 : 0.35 * (1 - quality), t, 0.07)
      if (recovered && !acknowledged) {
        acknowledged = true
        carrier.gain.setTargetAtTime(0.5, t, 0.055)
        carrier.gain.setTargetAtTime(0, t + 0.5, 0.15)
      } else if (!recovered) carrier.gain.setTargetAtTime(0.22 * quality, t, 0.055)
      oscillator.frequency.setTargetAtTime(recovered ? 523 : 290 + quality * 130, t, 0.07)
    },
    close() {
      if (closed) return
      closed = true
      const finish = context.currentTime + 0.075
      if (context.state === 'running') {
        master.gain.setTargetAtTime(0, context.currentTime, 0.015)
        oscillator.stop(finish)
        noise.stop(finish)
        window.setTimeout(dispose, 95)
      } else dispose()
      function dispose() {
        for (const node of [master, hiss, carrier, oscillator, noise, filter]) node.disconnect()
        void context.close().catch(() => {})
      }
    },
  }
}

export function createRadioAudioSession(createContext: () => AudioContext | null) {
  let graph: ReturnType<typeof createRadioAudio> | null = null
  let muted = true
  let pending = false
  let epoch = 0
  return {
    get muted() {
      return muted
    },
    async toggle(getState: () => { quality: number; recovered: boolean }) {
      if (pending) return muted
      if (muted && !graph) {
        const session = epoch
        pending = true
        let context: AudioContext | null = null
        let nextGraph: ReturnType<typeof createRadioAudio> | null = null
        try {
          context = createContext()
          if (!context) return muted
          nextGraph = createRadioAudio(context)
          graph = nextGraph
          await context.resume()
          if (epoch !== session || graph !== nextGraph) {
            nextGraph.close()
            return muted
          }
        } catch {
          if (epoch === session && graph === nextGraph) graph = null
          if (nextGraph) nextGraph.close()
          else void context?.close().catch(() => {})
          return muted
        } finally {
          if (epoch === session) pending = false
        }
      }
      muted = !muted
      const { quality, recovered } = getState()
      graph?.update(quality, recovered, muted)
      return muted
    },
    update(quality: number, recovered: boolean) {
      graph?.update(quality, recovered, muted)
    },
    dispose() {
      epoch += 1
      pending = false
      graph?.close()
      graph = null
      muted = true
    },
  }
}
