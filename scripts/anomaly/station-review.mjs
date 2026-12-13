import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const folder = 'docs/screenshots/milestone-11.3/'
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
      { timeout: 60000 },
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
  await page.keyboard.press('t')
  const hero = ['hero-high', -0.69, -122, 0.165, 0.107]
  for (const v of [
    ['entrance', 0, -95, 0, 0.108],
    ['concourse', 0, -102, 0, 0.04],
    ['ordinary', 0.42, -115, 0.171, 0.015],
    hero,
    ['curve', -0.98, -143, 0.272, 0.362],
    ['threshold', -0.44, -152, 0.216, 0.223],
    ['mid', -0.66, -169, 0.21, 0.14],
    ['vertical', 0.02, -185, 0.13, 0.034],
    ['city', -0.84, -191, 2.95, 0.55],
    ['board', 0.25, -200.8, -1.527, 0.021],
    ['end', 0.37, -206, -0.09, 0.084],
    ['cinematic', -0.56, -136, 0.277, 0.183],
  ])
    await capture(...v)
  console.log(await stats())
  await page.keyboard.press('1')
  await page.waitForTimeout(2300)
  await capture('hero-low', ...hero.slice(1))
  console.log(await stats(), errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
