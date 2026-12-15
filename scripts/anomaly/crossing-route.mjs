import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const folder = process.env.ANOMALY_EVIDENCE_DIR ? process.env.ANOMALY_EVIDENCE_DIR + '/' : 'docs/screenshots/milestone-11.4/'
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
    window.targets = new Set()
    const gl = WebGL2RenderingContext.prototype
    const create = gl.createFramebuffer, remove = gl.deleteFramebuffer
    gl.createFramebuffer = function () {
      const f = create.call(this)
      if (f) targets.add(f)
      return f
    }
    gl.deleteFramebuffer = function (f) {
      targets.delete(f)
      return remove.call(this, f)
    }
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        this.track = this.createMediaStreamDestination()
        this.oscillators = 0
        sounds.push(this)
      }
      createGain() {
        const node = super.createGain()
        if (!this.master) {
          this.master = node
          node.connect(this.track)
        }
        return node
      }
      createOscillator() {
        this.oscillators++
        return super.createOscillator()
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
  const mode = process.argv[2] || 'all'
  if (mode === 'all' || mode === 'film') {
    await page.keyboard.press('h')
    await page.keyboard.press('x')
    await page.keyboard.press('m')
    await page.waitForFunction(() => sounds[0]?.state === 'running' && sounds[0].oscillators > 10)
    await page.waitForTimeout(800)
    await page.evaluate(() => {
      const stream = document.querySelector('canvas').captureStream(24)
      stream.addTrack(sounds[0].track.stream.getAudioTracks()[0])
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 2000000 })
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
    await page.keyboard.down('w')
    for (const z of [-225, -299, -323]) {
      await waitZ(z)
      await jump()
    }
    await page.keyboard.up('w')
    const clip = await page.evaluate(() => window.clip())
    await writeFile(folder + 'crossing.webm', Buffer.from(clip, 'base64'))
    console.log('Recorded approach and first turn')
    await page.keyboard.down('s')
    await waitZ(-282, 1)
    await page.keyboard.up('s')
    await page.keyboard.press('m')
    await page.waitForFunction(() => sounds.every((ctx) => ctx.state === 'closed'))
    console.log('Returned through first turn')
  }
  if (mode === 'all' || mode === 'audio') {
    await page.keyboard.press('x')
    await page.evaluate(() => Object.assign(streetPose, { x: 0, z: -402 }))
    await page.keyboard.press('m')
    const count = () => page.evaluate(() => sounds.at(-1).oscillators)
    await page.keyboard.down('w')
    await waitZ(-420)
    await jump()
    await waitZ(-442)
    await jump()
    await page.keyboard.up('w')
    await page.waitForTimeout(7300)
    const idle = await count()
    await page.waitForTimeout(2900)
    assert.equal(await count(), idle)
    await page.keyboard.down('s')
    await waitZ(-402, 1)
    await page.keyboard.up('s')
    assert.ok((await count()) > idle)
    console.log('Second turn, stillness and return', idle, await count())
    await page.keyboard.press('m')
    await page.waitForFunction(() => sounds.every((ctx) => ctx.state === 'closed'))
  }
  if (mode === 'all' || mode === 'cleanup') {
    await page.keyboard.press('c')
    await page.waitForFunction(() => streetPose.z < -48)
    await page.keyboard.press('r')
    await page.waitForFunction(() => streetPose.z === 0.89)
    const memory = () => page.evaluate(() => ({ ...streetInfo.memory, targets: targets.size }))
    // Three keeps scratch, source and destination framebuffers for the canvas lifetime.
    const baseline = await page.evaluate(() => targets.size)
    assert.equal(baseline, 3)
    const cycles = []
    for (let i = 0; i < 3; i++) {
      if (i) {
        await page.keyboard.press('Enter')
        await ready()
      }
      await page.keyboard.press('x')
      await page.keyboard.press('m')
      await page.evaluate(() => Object.assign(streetPose, { x: 0.53, z: -272.33, yaw: -1.381, pitch: -0.077 }))
      await page.waitForTimeout(1300)
      await page.waitForFunction(() => sounds.filter((ctx) => ctx.state === 'running').length === 1)
      await page.keyboard.press('e')
      await page.waitForFunction(() =>
        localStorage.getItem('lost-signal:anomaly-preview:v1')?.includes('anomaly-records'),
      )
      cycles.push(await memory())
      await page.keyboard.press('Escape')
      await page.waitForTimeout(500)
      console.log('Release', await memory())
      await page.waitForFunction((base) => !window.streetMotion && sounds.every((ctx) => ctx.state === 'closed')
        && streetInfo.memory.textures === 0 && streetInfo.memory.geometries <= 1 && targets.size === base, baseline)
      await page.getByText('Side B', { exact: true }).waitFor()
      console.log('Cycle', i, cycles[i], 'exit', await memory())
    }
    assert.deepEqual(cycles[1], cycles[2])
    await page.keyboard.press('Enter')
    await ready()
    await page.keyboard.press('2')
    await page.waitForFunction((base) => targets.size === base + 1, baseline)
    await page.keyboard.press('x')
    await page.waitForTimeout(1400)
    assert.equal((await memory()).targets, baseline + 1)
    await page.keyboard.press('Escape')
    await page.waitForFunction((base) => targets.size === base && streetInfo.memory.textures === 0, baseline)
    console.log('Standard mirror released', await memory())
    await page.reload()
    await ready()
    await page.keyboard.press('Escape')
    await page.getByText('Side B', { exact: true }).waitFor()
    console.log('Archive survived reload')
  }
  assert.deepEqual(errors, [])
  await page.close()
  if (mode !== 'all' && mode !== 'touch') {
    console.log('Desktop checks passed')
  } else {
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
    await touch.getByRole('button', { name: 'X', exact: true }).tap({ timeout: 90000 })
    await touch.waitForFunction(() => streetPose.z === -207)
    await touch.evaluate(() => (streetPose.z = -300))
    const stick = await touch.locator('.move-stick').boundingBox()
    const session = await touch.context().newCDPSession(touch)
    const fingers = [{ x: stick.x + stick.width / 2, y: stick.y + 7, id: 1 }]
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers })
    await touch.waitForFunction(
      () => streetPose.z < -301 && Number(document.querySelector('#comfort').style.opacity) > 0.9,
    )
    const button = await touch.locator('.touch-jump').boundingBox()
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [...fingers, { x: button.x + 12, y: button.y + 12, id: 2 }],
    })
    await touch.waitForFunction(() => streetMotion.y > 0.18)
    await touch.waitForFunction(() => streetPose.z < -321 && streetMotion.grounded)
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touch.getByRole('button', { name: 'R', exact: true }).tap()
    await touch.waitForFunction(() => streetPose.z === 0.89)
    assert.deepEqual(errors, [])
    console.log('Touch and reduced motion passed')
  }
} finally {
  await browser.close()
  await server.close()
}
