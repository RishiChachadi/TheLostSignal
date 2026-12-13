import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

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
  await page.goto('http://127.0.0.1:5181/?preview=anomaly&gravity=lab')
  await page.waitForFunction(() => window.streetMotion)
  for (let i = 0; i < 2; i++) {
    for (const [key, sign] of [
      ['w', 1],
      ['s', -1],
    ]) {
      await page.keyboard.down(key)
      await page.waitForFunction((sign) => (sign === 1 ? streetPose.z < -14.3 : streetPose.z > -0.5), sign)
      await page.keyboard.up(key)
      await page.keyboard.press('Space')
      await page.waitForFunction(() => streetMotion.y > 0.2)
      await page.waitForFunction(() => streetMotion.grounded)
      assert.equal(await page.evaluate(() => streetMotion.y), 0)
    }
  }
  await page.keyboard.press('r')
  await page.waitForFunction(() => streetPose.z === 0)
  assert.deepEqual(errors, [])
  console.log('Lab passed')
} finally {
  await browser.close()
  await server.close()
}
