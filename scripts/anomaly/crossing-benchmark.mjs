import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { writeFile } from 'node:fs/promises'

const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'],
})
try {
  const preset = process.argv[2]
  for (const quality of ['low', 'standard', 'high']) {
    if (preset && quality !== preset) continue
    const page = await browser.newPage({
      viewport: { width: quality === 'high' ? 1920 : 1280, height: quality === 'high' ? 1080 : 720 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) errors.push(m.text())
    })
    await page.addInitScript(
      (quality) => localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality })),
      quality,
    )
    await page.addInitScript(() => performance.setResourceTimingBufferSize(4096))
    await page.goto('http://127.0.0.1:5181/?preview=anomaly')
    await page.waitForFunction(
      () => window.streetPose && window.streetInfo?.render.triangles > 10000,
      {},
      { timeout: 60000 },
    )
    const start = await page.evaluate(() => performance.now())
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('x')
    await page.evaluate(() => Object.assign(streetPose, { x: -0.96, z: -222, yaw: 0.109, pitch: 0.079 }))
    await page.waitForTimeout(1350)
    const resources = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const maps = performance
        .getEntriesByType('resource')
        .filter((r) => r.initiatorType === 'img' && r.name.includes('.webp'))
      if (!maps.length) throw Error('No WebP requests recorded')
      return {
        renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        dpr: devicePixelRatio,
        textureBytes: maps.reduce((s, r) => s + r.encodedBodySize, 0),
        lastMapMs: Math.max(...maps.map((r) => r.responseEnd)),
        ...streetInfo.memory,
        programs: streetInfo.programs.length,
        ...streetInfo.render,
      }
    })
    await page.evaluate(
      (quality) => Object.assign(streetPose, { x: 0, z: quality === 'low' ? -207 : -222, yaw: 0, pitch: 0.055 }),
      quality,
    )
    await page.waitForTimeout(1700)
    await page.keyboard.down('w')
    const results = await page.evaluate(
      async (duration) => {
        const samples = []
        const stops = [223, 300, 359, 420, 490]
        let minZ = 0
        let last = performance.now()
        const frames = [],
          begin = last
        while (last - begin < duration) {
          minZ = Math.min(minZ, streetPose.z)
          if (-streetPose.z >= stops[0]) {
            samples.push({
              d: stops.shift(),
              ...streetInfo.memory,
              ...streetInfo.render,
              programs: streetInfo.programs.length,
            })
          }
          const t = await new Promise((resolve) => requestAnimationFrame(resolve))
          if (t > last) frames.push(t - last)
          last = t
        }
        frames.sort((a, b) => a - b)
        const percentile = (p) => Number(frames[Math.floor(frames.length * p)].toFixed(2))
        return {
          frames: frames.length,
          durationMs: Math.round(last - begin),
          fps: Number(((1000 * frames.length) / (last - begin)).toFixed(2)),
          median: percentile(0.5),
          p95: percentile(0.95),
          p99: percentile(0.99),
          samples,
          minZ,
          endZ: streetPose.z,
        }
      },
      quality === 'low' ? 116000 : 41000,
    )
    await page.keyboard.up('w')
    assert.ok(results.minZ < (quality === 'low' ? -501.9 : -319), 'Incomplete walk')
    assert.deepEqual(errors, [])
    const sample = {
      quality,
      chrome: browser.version(),
      firstObservedFrameMs: Math.round(start),
      ...resources,
      ...results,
    }
    console.log(sample)
    await writeFile(
      'docs/screenshots/milestone-11.4/intel-' + quality + '.json',
      JSON.stringify(sample, null, 2) + '\n',
    )
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
