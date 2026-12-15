import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const folder = (process.env.ANOMALY_EVIDENCE_DIR || 'docs/screenshots/milestone-11.5') + '/'
const requested = process.argv.slice(2)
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
  await page.goto('http://127.0.0.1:5181/?preview=anomaly', { timeout: 90000 })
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
  const urban = [0, .89, -.018, .103]
  const crossing = [-.96, -222, .109, .079]
  for (const view of [
    ['residential-high', ...urban],
    ['residential-reverse', -.52, -33, Math.PI, .10],
    ['residential-detail', -.91, -4.12, 2.018, -.074],
    ['commercial', 0, -48.97, 0, .03],
    ['record-exterior', .54, -51.14, 1.177, .143],
    ['record-a', -.83, -52.15, 1.302, -.106],
    ['record-b', -1.6, -54.15, 1.896, -.142],
    ['family', 2.057, -57.65, 1.47, .429],
    ['ocean', -1.34, -56.04, -1.47, .471],
    ['cosmic', -6.27, -68.19, 1.553, -.061],
    ['road', .27, -50.316, .762, -.292],
    ['station-entrance', .31, -95.83, .044, .167],
    ['station-platform', -.63, -122, .165, .107],
    ['station-detail', .93, -127.8, -1.23, -.33],
    ['station-curve', -.25, -146, .12, .10],
    ['station-return', 0, -191, Math.PI, -.09],
    ['separation', .48, -207, 0, .054],
    ['crossing-high', ...crossing],
    ['suspended', -.81, -232, .518, .371],
    ['lattice', 1, -361, .656, .13],
    ['first-turn', .43, -301, .113, -.21],
    ['opening', -.49, -238, .194, .139],
    ['terrace', .13, -474, .095, .08],
    ['threshold', .08, -495, 0, .177],
  ]) if (!requested.length || requested.includes(view[0])) await capture(...view)
  if (!requested.length) for (const [key, preset] of [['2', 'standard'], ['1', 'low']]) {
    await page.keyboard.press(key)
    await page.waitForTimeout(2300)
    await capture('residential-' + preset, ...urban)
    await capture('crossing-' + preset, ...crossing)
    console.log(preset, await stats())
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
