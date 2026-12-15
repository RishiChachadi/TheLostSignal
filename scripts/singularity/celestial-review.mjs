import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const output = 'docs/screenshots/milestone-12.1/celestial'
const native = process.env.SINGULARITY_NATIVE === '1'
const args = native ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const server = await createServer({ server: { host: '127.0.0.1', port: 5187, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args }).catch(async error => {
  await server.close()
  throw error
})
const context = await browser.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' })
const page = await context.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
await mkdir(output, { recursive: true })
const url = 'http://127.0.0.1:5187/?preview=singularity&stage=celestial&audit=1'
try {
  await page.goto(url)
  await page.waitForFunction(() => window.singularityAudit?.info.render.calls === 1, null, { timeout: 30000 })
  async function pose(x, z, yOffset = 0) {
    await page.evaluate(([x, z, yOffset]) => {
      const dx = 9 - x
      const dz = -147 - z
      Object.assign(singularityAudit.player, {
        x, z, yaw: Math.atan2(-dx, -dz),
        pitch: Math.atan2(10.3, Math.hypot(dx, dz)) + yOffset,
      })
    }, [x, z, yOffset])
  }
  async function capture(name) {
    await page.keyboard.press('p')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save photograph' }).click()
    await (await download).saveAs(`${output}/${name}.png`)
    await page.getByRole('button', { name: 'Close photo mode' }).click()
  }
  const samples = []
  for (const [quality, preset] of ['low', 'standard', 'high'].entries()) {
    await page.getByLabel('Quality').selectOption(preset)
    await page.getByRole('button', { name: /Enter preview|Resume/ }).click()
    await page.waitForTimeout(500)
    samples.push(await page.evaluate(async (preset) => {
      const { context: gl, info } = singularityAudit
      const frames = []
      let start
      let previous
      await new Promise(resolve => requestAnimationFrame(function sample(time) {
        start ??= time
        if (previous !== undefined) frames.push(time - previous)
        previous = time
        if (time - start >= 2500) resolve()
        else requestAnimationFrame(sample)
      }))
      frames.sort((a, b) => a - b)
      const at = p => +frames[Math.floor((frames.length - 1) * p)].toFixed(2)
      return {
        preset, renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        fps: +(1000 * frames.length / (previous - start)).toFixed(2),
        median: at(.5), p95: at(.95), p99: at(.99), ...info.memory, ...info.render,
      }
    }, preset))
    await capture(preset)
    if (quality < 2) await page.getByRole('button', { name: 'Pause' }).click()
  }
  await pose(-62, -13)
  await capture('oblique')
  await pose(5, -66)
  await capture('close')
  await pose(-10, 99, 0.035)
  await capture('wide')
  assert.deepEqual(errors, [])
  await writeFile(`${output}/measurements-${native ? 'native' : 'software'}.json`,
    JSON.stringify({ chrome: browser.version(), samples }, null, 2) + '\n')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.keyboard.press('p')
  const cdp = await context.newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push(Buffer.from(data, 'base64'))
    void cdp.send('Page.screencastFrameAck', { sessionId })
  })
  await pose(-47, 3)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 960, maxHeight: 540 })
  const start = Date.now()
  while (Date.now() - start < 4500) {
    const t = Math.min(1, (Date.now() - start) / 4500)
    await pose(-47 + 56 * t, 3 - 20 * t)
    await page.waitForTimeout(35)
  }
  await cdp.send('Page.stopScreencast')
  if (frames.length > 1) {
    const { encodeFilm } = await import('./film.mjs')
    await encodeFilm(frames, `${output}/laboratory.webm`, 4500)
  }
} finally {
  await browser.close()
  await server.close()
}
