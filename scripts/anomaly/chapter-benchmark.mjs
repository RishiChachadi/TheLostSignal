import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const quality = process.argv[2] ?? 'low'
assert.ok(['low', 'standard', 'high'].includes(quality))
const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] })
try {
  const page = await browser.newPage({
    viewport: quality === 'high' ? { width: 1920, height: 1080 } : { width: 1280, height: 720 },
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text())
  })
  await page.addInitScript((q) => {
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: q }))
    const proto = WebGL2RenderingContext.prototype
    const create = proto.createFramebuffer
    const remove = proto.deleteFramebuffer
    window.framebuffers = new Set()
    proto.createFramebuffer = function () {
      const buffer = create.call(this)
      if (buffer) framebuffers.add(buffer)
      return buffer
    }
    proto.deleteFramebuffer = function (buffer) {
      framebuffers.delete(buffer)
      return remove.call(this, buffer)
    }
  }, quality)
  await page.goto('http://127.0.0.1:5181/?preview=anomaly')
  await page.waitForFunction(() => window.streetPose && window.streetInfo?.render.calls > 10, null, { timeout: 90000 })
  const firstObservedFrameMs = await page.evaluate(() => Math.round(performance.now()))
  await page.waitForLoadState('networkidle')
  const setup = await page.evaluate(() => {
    Object.assign(streetPose, { yaw: 0, pitch: .04 })
    const gl = document.querySelector('canvas').getContext('webgl2')
    return {
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      dpr: devicePixelRatio,
    }
  })
  const samples = []
  async function sample(label) {
    samples.push(await page.evaluate(label => ({
      label, z: streetPose.z, ...streetInfo.memory, ...streetInfo.render, framebuffers: framebuffers.size,
    }), label))
  }
  const started = await page.evaluate(() => {
    const intervals = []
    const start = performance.now()
    let previous
    let id = requestAnimationFrame(function frame(now) {
      if (previous !== undefined) intervals.push(now - previous)
      previous = now
      id = requestAnimationFrame(frame)
    })
    window.finishFrames = () => {
      cancelAnimationFrame(id)
      return { intervals, elapsed: performance.now() - start }
    }
    return start
  })
  async function walk(z) {
    await page.keyboard.down('w')
    await page.waitForFunction(z => streetPose.z < z, z, { timeout: 85000 })
    await page.keyboard.up('w')
  }
  async function watch(ms, yaw, pitch) {
    await page.evaluate(([yaw, pitch]) => Object.assign(streetPose, { yaw, pitch }), [yaw, pitch])
    await page.waitForTimeout(ms)
    await page.evaluate(() => Object.assign(streetPose, { yaw: 0, pitch: .04 }))
  }
  await sample('residential')
  await walk(-53)
  await watch(quality === 'low' ? 14000 : 5000, Math.PI / 2, -.03)
  await sample('commercial')
  if (quality === 'low') {
    await walk(-125)
    await sample('station')
    await walk(-172)
    await sample('station bend')
    await walk(-227)
    await sample('separation')
    await watch(9000, .35, .2)
    await walk(-299)
    await sample('first bend')
    await walk(-357)
    await sample('east overlook')
    await watch(14000, -.8, .13)
    await walk(-421)
    await sample('second bend')
    await walk(-497)
    await sample('final terrace')
    const elapsed = await page.evaluate(start => performance.now() - start, started)
    await watch(Math.max(9000, 305000 - elapsed), 0, .14)
  } else {
    await walk(-122)
    await sample('station')
    // Representative sample of the crossing at the same preset after the connected street section.
    await page.keyboard.press('x')
    await page.evaluate(() => { streetPose.pitch = .055 })
    await walk(-227)
    await sample('separation')
    await walk(-300)
    await sample('first bend')
  }
  const { intervals, elapsed } = await page.evaluate(() => window.finishFrames())
  assert.deepEqual(errors, [])
  const sorted = intervals.toSorted((a, b) => a - b)
  const at = (p) => +sorted[Math.floor((sorted.length - 1) * p)].toFixed(2)
  const result = {
    quality, ...setup, chrome: browser.version(), firstObservedFrameMs, elapsedMs: Math.round(elapsed),
    fps: +(1000 * intervals.length / elapsed).toFixed(2),
    median: at(.5), p95: at(.95), p99: at(.99), samples,
  }
  const output = 'docs/screenshots/milestone-11.5/intel-' + quality + '.json'
  await writeFile(output, JSON.stringify(result, null, 2) + '\n')
  console.log(result)
} finally {
  await browser.close()
  await server.close()
}
