import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const folder = 'docs/screenshots/milestone-11.4/'
const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errors.push(m.text())
  })
  page.on('request', (req) => {
    if (!req.url().startsWith('http://127.0.0.1:5181/') && !req.url().startsWith('data:')) errors.push(req.url())
  })
  await page.addInitScript(() => {
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: 'high' }))
    window.audio = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        audio.push(this)
      }
    }
  })
  await page.goto('http://127.0.0.1:5181/?preview=anomaly')
  const ready = () =>
    page.waitForFunction(
      () => window.streetPose && window.streetInfo?.render.triangles > 10000,
      {},
      { timeout: 120000 },
    )
  await ready()
  await page.waitForLoadState('networkidle')
  const stats = () =>
    page.evaluate(() => ({
      memory: streetInfo.memory,
      render: streetInfo.render,
      programs: streetInfo.programs.length,
    }))
  const capture = async (name, x, z, yaw, pitch) => {
    if (x != null) await page.evaluate((p) => Object.assign(streetPose, p), { x, z, yaw, pitch })
    await page.waitForTimeout(420)
    await page.screenshot({ path: folder + name + '.png' })
  }
  await page.keyboard.press('h')
  await page.keyboard.press('x')
  const hero = ['hero-high', -0.96, -222, 0.109, 0.079]
  for (const v of [
    ['opening', 0.48, -207, 0, 0.054],
    ['reveal', 0.57, -216, 0.15, 0.134],
    hero,
    ['suspended', -0.81, -232, 0.518, 0.371],
    ['listener', 0.53, -272.33, -1.381, -0.077],
    ['family', 7.91, -342.65, -1.473, 0.013],
    ['ocean', -7.08, -378.13, 1.58, -0.02],
    ['reading', -5.83, -484.64, 1.457, -0.08],
    ['first', 0.43, -301, 0.113, -0.21],
    ['alternate', -0.64, -325, 0, 0.03],
    ['lights', 1, -361, 0.656, 0.13],
    ['second', 0.36, -422, 0.01, -0.21],
    ['overlook', 0.13, -474, 0.095, 0.08],
    ['threshold', 0.08, -495, 0, 0.177],
    ['cinematic', -0.49, -238, 0.194, 0.139],
  ]) {
    await capture(...v)
    if (process.argv.includes('--hero') && v === hero) break
  }
  console.log(await stats(), errors)
  if (!process.argv.includes('--hero')) {
    await page.keyboard.press('1')
    await page.waitForTimeout(2500)
    await capture('hero-low', ...hero.slice(1))
    console.log(await stats())
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
