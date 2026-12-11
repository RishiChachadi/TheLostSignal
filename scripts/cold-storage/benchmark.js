(() => {
  const results = []
  const hudSelector = '[data-testid="diagnostics"]'

  function scene() {
    const canvas = document.querySelector('canvas')
    const hud = document.querySelector(hudSelector)
    const gl = canvas?.getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const render = hud?.innerText.match(/([\d,]+) draw calls · ([\d,]+) triangles/)
    if (!gl || !render) return null
    return {
      world: hud.dataset.world,
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Unverified renderer',
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      calls: Number(render[1].replaceAll(',', '')),
      triangles: Number(render[2].replaceAll(',', '')),
      geometries: Number(hud.dataset.geometries),
      textures: Number(hud.dataset.textures),
      gpuAllocationEstimate: window.signalGpuAllocation?.(),
    }
  }

  async function sample(label, seconds = 20, countdown = 4) {
    if (!Number.isFinite(seconds) || seconds < 1 || !label) throw new Error('Label and duration required')
    if (!scene()) throw new Error('Enter the scene and enable Show debug information')
    await new Promise((resolve) => setTimeout(resolve, countdown * 1000))
    const frames = []
    let interrupted = document.hidden
    function visibilityChanged() { interrupted ||= document.hidden }
    document.addEventListener('visibilitychange', visibilityChanged)
    const startScene = scene()
    try {
      await new Promise((resolve) => {
        let start, previous
        function frame(now) {
          start ??= now
          if (previous !== undefined) frames.push(now - previous)
          previous = now
          if (now - start >= seconds * 1000) resolve()
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
    } finally {
      document.removeEventListener('visibilitychange', visibilityChanged)
    }
    const elapsed = frames.reduce((sum, n) => sum + n, 0)
    const sorted = frames.slice().sort((a, b) => a - b)
    const quantile = (p) => Number(sorted[Math.ceil(p * sorted.length) - 1].toFixed(2))
    const settings = JSON.parse(localStorage.getItem('lost-signal:settings:v1') ?? '{}')
    const result = {
      label,
      quality: settings.quality,
      browser: navigator.userAgent,
      viewport: [innerWidth, innerHeight],
      devicePixelRatio,
      startScene,
      endScene: scene(),
      interrupted,
      elapsedMs: Math.round(elapsed),
      frames: frames.length,
      medianMs: quantile(0.50),
      p95Ms: quantile(0.95),
      p99Ms: quantile(0.99),
      over33_34ms: frames.filter((time) => time > 33.34).length,
    }
    results.push(result)
    return result
  }

  function report() {
    const resources = performance.getEntriesByType('resource').map((entry) => ({
      file: new URL(entry.name).pathname,
      encodedBytes: entry.encodedBodySize,
      transferBytes: entry.transferSize,
      durationMs: Math.round(entry.duration),
    }))
    return { results, resources }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report(), null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'the-lost-signal-benchmark.json'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  window.signalBenchmark = { sample, scene, report, download }
})()
