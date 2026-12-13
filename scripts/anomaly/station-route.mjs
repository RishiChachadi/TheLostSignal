import { writeFile } from 'node:fs/promises'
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
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: 'low' }))
    window.sounds = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        sounds.push(this)
      }
    }
  })
  const url = 'http://127.0.0.1:5181/?preview=anomaly'
  await page.goto(url)
  const ready = () =>
    page.waitForFunction(() => window.streetMotion && window.streetInfo?.render.calls > 0, null, {
      timeout: 90000,
    })
  await ready()
  const waitZ = async (z, dir = -1) =>
    page.waitForFunction(([z, dir]) => dir * (streetPose.z - z) > 0, [z, dir], { timeout: 70000 })
  const jump = async () => {
    await page.keyboard.press('Space')
    await page.waitForFunction(() => streetMotion.y > 0.19)
    await page.waitForFunction(() => streetMotion.grounded)
    assert.equal(await page.evaluate(() => streetMotion.y), 0)
  }
  await page.keyboard.press('t')
  await page.keyboard.press('m')
  await page.keyboard.down('w')
  await waitZ(-116)
  await jump()
  await waitZ(-149)
  await page.evaluate(() => {
    const stream = document.querySelector('canvas').captureStream(24)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 2000000 })
    const chunks = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    window.clip = () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop())
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        recorder.stop()
      })
    recorder.start()
  })
  await waitZ(-189)
  await page.keyboard.up('w')
  await page.waitForTimeout(730)
  await page.keyboard.down('s')
  await waitZ(-149, 1)
  await page.keyboard.up('s')
  const clip = await page.evaluate(() => window.clip())
  await writeFile(folder + 'round-trip.webm', Buffer.from(clip, 'base64'))
  console.log('Recorded a round trip')
  await page.keyboard.down('w')
  await waitZ(-166)
  await jump()
  await waitZ(-188)
  await jump()
  await waitZ(-211.45)
  await page.waitForTimeout(500)
  await page.keyboard.up('w')
  const end = await page.evaluate(() => streetPose.z)
  console.log('Upper stop', end)
  assert.ok(end >= -211.541 && end < -211.45)
  await page.keyboard.down('s')
  await waitZ(-201.1, 1)
  await page.keyboard.up('s')
  await page.evaluate(() => (streetPose.yaw = -Math.PI / 2))
  await page.keyboard.press('e')
  await page.waitForFunction(() =>
    localStorage.getItem('lost-signal:anomaly-preview:v1')?.includes('anomaly-last-departure'),
  )
  await page.evaluate(() => (streetPose.yaw = 0))
  await page.keyboard.down('s')
  await waitZ(-96, 1)
  console.log('Returned through the gate')
  await page.keyboard.up('s')
  await page.keyboard.press('Escape')
  await page.waitForFunction(
    () =>
      !window.streetMotion &&
      sounds.length === 1 &&
      sounds[0].state === 'closed' &&
      streetInfo.memory.textures === 0,
  )
  await page.getByText('The last departure').waitFor()
  console.log('Return and audio cleanup passed', await page.evaluate(() => streetInfo.memory))
  assert.deepEqual(errors, [])
  await page.close()
  const touch = await browser.newPage({
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 820, height: 500 },
  })
  touch.on('pageerror', (e) => errors.push(e.message))
  await touch.addInitScript(() =>
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: 'low' })),
  )
  await touch.goto(url)
  await touch.getByRole('button', { name: 'T', exact: true }).tap({ timeout: 90000 })
  await touch.waitForFunction(() => streetPose.z === -97)
  await touch.evaluate(() => (streetPose.z = -167))
  const stick = await touch.locator('.move-stick').boundingBox()
  const session = await touch.context().newCDPSession(touch)
  const fingers = [{ x: stick.x + stick.width / 2, y: stick.y + 7, id: 1 }]
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers })
  await touch.waitForFunction(
    () => streetPose.z < -168 && Number(document.querySelector('#comfort').style.opacity) > 0.9,
  )
  const button = await touch.locator('.touch-jump').boundingBox()
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [...fingers, { x: button.x + 12, y: button.y + 12, id: 2 }],
  })
  await touch.waitForFunction(() => streetMotion.y > 0.18)
  await touch.waitForFunction(() => streetPose.z < -185 && streetMotion.grounded)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch.getByRole('button', { name: 'R', exact: true }).tap()
  await touch.waitForFunction(() => streetPose.z === 0.89)
  assert.deepEqual(errors, [])
  console.log('Touch and reduced motion passed')
} finally {
  await browser.close()
  await server.close()
}
