import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: 'low' })))
  await page.goto('http://127.0.0.1:5181/?preview=anomaly')
  await page.waitForFunction(() => window.streetInfo?.render.triangles > 10000, null, { timeout: 90000 })
  await page.keyboard.press('m')
  await page.evaluate(() => { streetPose.yaw = 0; streetPose.pitch = 0.04 })
  await page.keyboard.down('w')
  for (const [i, z] of [-1, -57, -127, -174, -223, -300, -358, -420, -502].entries()) {
    await page.waitForFunction(z => streetPose.z <= z, z, { timeout: 85000 })
    console.log(z, await page.evaluate(() => ({ pose: { ...streetPose }, ...streetInfo.render })))
    await page.screenshot({ path: '/tmp/signal-audit-' + i + '.png' })
  }
  await page.keyboard.up('w')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
