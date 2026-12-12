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
  const measurements = []
  for (const quality of ['low', 'standard', 'high']) {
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
    await page.keyboard.press('c')
    const count = async (visible) => {
      await page.evaluate((v) => (streetWindows.visible = v), visible)
      await page.waitForTimeout(850)
      return page.evaluate(() => ({ calls: streetInfo.render.calls, triangles: streetInfo.render.triangles }))
    }
    const withoutWindows = await count(false)
    const withWindows = await count(true)
    assert.ok(withWindows.calls > withoutWindows.calls)
    const resources = await page.evaluate(
      ({ withoutWindows, withWindows }) => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        const maps = performance
          .getEntriesByType('resource')
          .filter((r) => r.initiatorType === 'img' && r.name.includes('.webp'))
        if (!maps.length) throw Error('No WebP requests recorded')
        return {
          withoutWindows,
          withWindows,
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
      },
      { withoutWindows, withWindows },
    )
    await page.evaluate(() => (streetPose.yaw = 0))
    await page.waitForTimeout(1700)
    await page.keyboard.down('w')
    const results = await page.evaluate(
      async (duration) => {
        let laps = 0,
          minZ = 0
        let last = performance.now()
        const frames = [],
          begin = last
        while (last - begin < duration) {
          minZ = Math.min(minZ, streetPose.z)
          if (streetPose.z < -100.6) {
            laps++
            streetPose.z = -48.97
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
          laps,
          minZ,
          endZ: streetPose.z,
        }
      },
      quality === 'low' ? 65000 : 25000,
    )
    await page.keyboard.up('w')
    assert.ok(results.laps > 0, 'Walk did not reach the shutter')
    assert.deepEqual(errors, [])
    measurements.push({
      quality,
      chrome: browser.version(),
      firstObservedFrameMs: Math.round(start),
      ...resources,
      ...results,
    })
    console.log(measurements.at(-1))
    await page.close()
  }
  await writeFile('docs/screenshots/milestone-11.2/intel.json', JSON.stringify(measurements, null, 2) + '\n')
} finally {
  await browser.close()
  await server.close()
}
