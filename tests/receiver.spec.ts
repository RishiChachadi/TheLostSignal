import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { ARTIFACT_KEY } from '../src/game/artifacts/discoveries'
import { SETTINGS_KEY } from '../src/game/state/settings'
import {
  aim, aimAt, approachArtifact, approachReceiver, enterWithDrag, forwardUntil, installDragMode, openArtifact, readPose,
} from './receiver-controls'

test('looks while walking with pointer lock and handles resize, pause, reset and settings', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await expect.poll(() => page.evaluate(() => document.pointerLockElement instanceof HTMLCanvasElement)).toBe(true)
  await page.evaluate(() => document.exitPointerLock())
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await expect(page.getByLabel('Graphics quality')).toHaveValue('low')
  await page.getByLabel('Graphics quality').selectOption({ label: 'High' })
  await expect(page.getByLabel('Graphics quality')).toHaveValue('high')
  await page.getByLabel('Graphics quality').selectOption({ label: 'Medium' })
  await page.getByLabel('Look sensitivity').press('ArrowRight')
  await expect(page.getByLabel('Look sensitivity')).toHaveValue('1.05')
  await page.getByLabel('Show debug information').check()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()

  const initial = await readPose(page)
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => (await readPose(page)).x).toBeGreaterThan(-5.95)
    const beforeTurn = await readPose(page)
    await page.mouse.move(550, 370, { steps: 4 })
    await expect.poll(async () => {
      const pose = await readPose(page)
      return pose.x > beforeTurn.x + 0.12 && Math.abs(pose.z - beforeTurn.z) > 0.05
        && Math.abs(pose.yaw - initial.yaw) > 0.06 && Math.abs(pose.pitch - initial.pitch) > 0.05 && pose.y === initial.y
    }).toBe(true)
    const turned = await readPose(page)
    await expect.poll(async () => {
      const pose = await readPose(page)
      return pose.x > turned.x + 0.12 && pose.yaw === turned.yaw && pose.pitch === turned.pitch
    }).toBe(true)
    expect(await page.evaluate(() => document.pointerLockElement instanceof HTMLCanvasElement)).toBe(true)
  } finally {
    await page.keyboard.up('KeyW')
  }
  await page.setViewportSize({ width: 1024, height: 640 })
  await expect.poll(() => page.locator('canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).width)).toBe(1024)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull()
  await page.getByRole('button', { name: 'Reset Position' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('diagnostics')).toContainText('X -7.35 · Z 3.47')
  await expect(page.getByTestId('diagnostics')).toContainText('Yaw -1.57 · Pitch 0.00')

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  await page.reload()
  const settings = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SETTINGS_KEY)
  expect(settings).toEqual({ sensitivity: 1.05, quality: 'standard', debug: true })
  expect(errors).toEqual([])
})

test('shows loading feedback while the application bundle is delayed', async ({ page }) => {
  test.skip(previewArtifacts)
  let continueLoading!: () => void
  const bundleReady = new Promise<void>((resolve) => { continueLoading = resolve })
  await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
    await bundleReady
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  try {
    await expect(page.getByRole('status')).toHaveText('Establishing signal…')
  } finally {
    continueLoading()
  }
  await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
})

test('starts and reaches the receiver with missing and corrupt material images', async ({ page }) => {
  test.skip(previewArtifacts)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'warning' || (message.type() === 'error' && !message.text().includes('404'))) {
      errors.push(message.text())
    }
  })

  const requested = new Set<string>()
  let releaseMissing!: () => void
  const missingResponse = new Promise<void>((resolve) => { releaseMissing = resolve })
  await page.route(/\/assets\/[^/]+-albedo-[^/]+\.webp$/, async (route) => {
    const path = new URL(route.request().url()).pathname
    requested.add(path)
    if (path.includes('cast-albedo')) {
      await missingResponse
      await route.fulfill({ status: 404 })
    } else {
      await route.fulfill({ status: 200, contentType: 'image/webp', body: 'corrupt image data' })
    }
  })
  await installDragMode(page)
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await enterWithDrag(page)
    await expect.poll(() => requested.size).toBe(5)
  } finally {
    releaseMissing()
  }
  await approachReceiver(page)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('slider', { name: 'Frequency' })).toBeVisible()
  expect(errors).toEqual([])
})

for (const missing of [true, false]) {
  test(`keeps the receiver playable with a ${missing ? 'missing' : 'corrupt'} prop model`, async ({ page }) => {
    test.skip(previewArtifacts)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'warning' || (message.type() === 'error' && !message.text().includes('404'))) {
        errors.push(message.text())
      }
    })

    await page.route(/\/assets\/receiver-headphones-[^/]+\.glb$/, (route) => route.fulfill(missing
      ? { status: 404 }
      : { status: 200, contentType: 'model/gltf-binary', body: 'invalid GLB' }))
    await installDragMode(page)
    const downloaded = page.waitForResponse((response) => response.url().endsWith('.glb'))
    await page.goto('/')
    await enterWithDrag(page)
    expect((await downloaded).status()).toBe(missing ? 404 : 200)
    await approachReceiver(page)
    await page.keyboard.press('KeyE')
    await expect(page.getByRole('slider', { name: 'Frequency' })).toBeVisible()
    expect(await page.evaluate(() => performance.getEntriesByName('static-prop-decode').length)).toBe(0)
    expect(errors).toEqual([])
  })
}

test('turns while strafing along a corridor wall without releasing pointer lock', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ debug: true })), SETTINGS_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  const initial = await readPose(page)
  await page.keyboard.down('KeyA')
  try {
    await expect.poll(async () => (await readPose(page)).z).toBeLessThan(3.12)
    await page.mouse.move(25, 175, { steps: 4 })
    await expect.poll(async () => {
      const pose = await readPose(page)
      return pose.yaw > initial.yaw + 0.1 && pose.x < initial.x - 0.13
        && pose.z >= 3.02 && pose.z < 3.12 && pose.y === initial.y
    }).toBe(true)
    expect(await page.evaluate(() => document.pointerLockElement instanceof HTMLCanvasElement)).toBe(true)
  } finally {
    await page.keyboard.up('KeyA')
  }
})

async function verifyInspection(page: Page, name: string, message: string) {
  const prompt = page.locator('.prompt')
  await expect(prompt).toHaveText(`E${name}`)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText(message)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await expect(prompt).toBeHidden()
  await page.keyboard.press('KeyE')
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(prompt).toHaveText(`E${name}`)
  await expect(page.getByRole('status')).toBeHidden()
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText(message)
}

const captureDirectory = process.env.RECEIVER_CAPTURE === '1'
  ? `docs/screenshots/milestone-${process.env.RECEIVER_MILESTONE ?? '05'}`
  : undefined

async function screenshot(page: Page, name: string) {
  if (!captureDirectory) return
  await mkdir(captureDirectory, { recursive: true })
  await page.screenshot({ path: `${captureDirectory}/${name}.png`, style: '.debug { visibility: hidden }' })
}

async function frameSample(page: Page) {
  return page.evaluate(async () => {
    const intervals = await new Promise<number[]>((resolve) => {
      const samples: number[] = []
      let previous = 0
      function sample(now: number) {
        if (previous) samples.push(now - previous)
        previous = now
        if (samples.length < 140) requestAnimationFrame(sample)
        else resolve(samples.slice(20).sort((a, b) => a - b))
      }
      requestAnimationFrame(sample)
    })
    const canvas = document.querySelector('canvas')!
    const gl = canvas.getContext('webgl2')!
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { medianMs: (intervals[59] + intervals[60]) / 2, p95Ms: intervals[113],
      frames: intervals.length, buffer: [canvas.width, canvas.height],
      renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) }
  })
}

test('visits the receiver, cabinet and exit through first-person traversal', async ({ page }) => {
  test.setTimeout(150_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ sensitivity: 1, quality: 'low', debug: true }))
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
    const audit = { created: 0, closed: 0, recovered: [] as string[] }
    Object.assign(window, { radioAudit: audit })
    const NativeContext = window.AudioContext
    window.AudioContext = class extends NativeContext {
      constructor(options?: AudioContextOptions) {
        super(options)
        audit.created++
      }

      override async close() {
        await super.close()
        audit.closed++
      }
    }
    window.addEventListener('signal-recovered', (event) => audit.recovered.push((event as CustomEvent).detail.transmission.id))

  }, SETTINGS_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.locator('.prompt')).toBeHidden()
  await expect(page.getByRole('status')).toBeHidden()
  const explorationSample = captureDirectory ? frameSample(page) : undefined
  await approachReceiver(page)
  await screenshot(page, 'idle')
  const exploration = await explorationSample

  await page.keyboard.press('KeyE')
  const panel = page.getByRole('region', { name: 'Receiver controls' })
  await expect(panel).toBeVisible()
  await expect(page.getByTestId('diagnostics')).toBeHidden()
  await page.keyboard.press('KeyW')
  const frequency = panel.getByRole('slider', { name: 'Frequency' })
  const gain = panel.getByRole('slider', { name: 'Gain' })
  await expect(frequency).toBeFocused()
  await expect(frequency).toHaveValue('320')
  await page.waitForTimeout(900)
  await screenshot(page, 'tuning')
  await page.mouse.move(325, 230)
  await page.mouse.down()
  await page.mouse.move(349, 230, { steps: 4 })
  await page.mouse.up()
  await expect(frequency).toHaveValue('336')
  await expect(frequency).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(frequency).toHaveValue('344')
  await page.keyboard.press('ArrowLeft')
  await expect(frequency).toHaveValue('336')
  await page.mouse.click(397, 354)
  await expect(gain).toHaveValue('105')
  await expect(gain).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(gain).toHaveValue('100')
  const openAudioContexts = () => page.evaluate(() => {
    const audit = Reflect.get(window, 'radioAudit')
    return audit.created - audit.closed
  })
  const audio = panel.getByRole('button', { name: 'Enable radio audio' })
  await audio.click()
  await expect(panel.getByRole('button', { name: 'Mute radio audio' })).toBeVisible()
  await panel.getByRole('button', { name: 'Mute radio audio' }).click()
  await panel.getByRole('button', { name: 'Enable radio audio' }).click()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect.poll(openAudioContexts).toBe(0)
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('.prompt')).toContainText('Receiver')
  await page.keyboard.press('KeyE')
  await expect(frequency).toHaveValue('336')
  await panel.getByRole('button', { name: 'Enable radio audio' }).click()
  await expect(panel.getByRole('button', { name: 'Mute radio audio' })).toBeVisible()
  await expect.poll(openAudioContexts).toBe(1)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await expect.poll(openAudioContexts).toBe(0)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.keyboard.press('KeyE')
  for (let step = 0; step < 13; step++) await frequency.press('ArrowRight')
  await expect(frequency).toHaveValue('440')
  await expect(panel.getByRole('status')).toHaveText('Carrier detected')
  await screenshot(page, 'partial')
  const tuning = captureDirectory ? await frameSample(page) : undefined
  await gain.press('End')
  await frequency.press('ArrowRight')
  await expect(panel.getByRole('status')).toHaveText('Overload · lower gain')
  for (let step = 0; step < 30; step++) await gain.press('ArrowLeft')
  await expect(panel.getByRole('status')).toHaveText('Transmission 001 recovered · saved to Archive', { timeout: 9000 })
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'radioAudit').recovered)).toEqual(['001'])
  await screenshot(page, 'recovered')
  await panel.getByRole('button', { name: 'Read transcript' }).click()
  await expect(panel.locator('#receiver-transcript')).toContainText('ORIGIN: EARTH')
  if (captureDirectory) {
    await writeFile(`${captureDirectory}/performance.json`,
      JSON.stringify({ chrome: page.context().browser()?.version(), quality: 'Low', exploration, tuning }, null, 2) + '\n')
  }
  await panel.getByRole('button', { name: 'Leave receiver' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('.prompt')).toContainText('Receiver')
  await page.keyboard.press('KeyE')
  await expect(panel.getByRole('status')).toHaveText('Transmission 001 recovered · saved to Archive')
  await expect(panel.getByRole('button', { name: 'Read transcript' })).toBeVisible()
  await panel.getByRole('button', { name: 'Leave receiver' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()

  // Walk to the observation bay and confirm observing prevents transformation.
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -0.2)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, -0.35, 0.05)
  await page.waitForTimeout(4300)
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), ANOMALY_KEY)).toBeNull()
  await screenshot(page, 'original-staircase')

  // Turn away and walk south so both poses remain outside the frustum.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.65)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.0)
  await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}')['anomaly-001'], ANOMALY_KEY), { timeout: 5000 }).toBe('transformed')
  const activation = captureDirectory ? await frameSample(page) : undefined

  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 0.48)
  await aimAt(page, -0.22, 1.2, 3.87)
  await verifyInspection(page, 'Archive Cabinet', 'Transmission 001 is logged. External reference mismatch outside the observation bay.')

  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 2.75)
  await aimAt(page, 3.25, 1.29, 4.17)
  await verifyInspection(page, 'Exit', 'The bulkhead remains sealed. Something beyond the observation bay has shifted.')

  // Return to the exact same observation bay pose to view and discover the transformed staircase.
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.25)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.2)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 0.25)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, -0.35, 0.05)
  await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}')['anomaly-001'], ANOMALY_KEY), { timeout: 5000 }).toBe('discovered')
  await screenshot(page, 'transformed-staircase')

  // Return to the exit, open the unlocked bulkhead, and explore the transitional passage.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.2)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.8)
  await aimAt(page, 3.25, 1.29, 4.17)
  await expect(page.locator('.prompt')).toHaveText('EOpen Exit')
  await screenshot(page, 'unlocked-exit')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText('Bulkhead unsealed.')
  await page.waitForTimeout(1200)
  await screenshot(page, 'open-passage')

  await aimAt(page, 3.25, 1.7, 8.0)
  await forwardUntil(page, ({ z }) => z >= 7.8)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(1200)
  await page.keyboard.up('KeyW')
  const endPose = await readPose(page)
  expect(endPose.z).toBeGreaterThan(8.0)
  expect(endPose.z).toBeLessThanOrEqual(9.95)
  const postTransform = captureDirectory ? await frameSample(page) : undefined

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  const anomalyRecord = page.locator('.archive-transmission', { hasText: 'ANOMALY 001' })
  await anomalyRecord.scrollIntoViewIfNeeded()
  await expect(anomalyRecord).toContainText('STRUCTURAL INCONSISTENCY DETECTED')
  await expect(anomalyRecord).toContainText('REFERENCE GEOMETRY: INVALID')
  await screenshot(page, 'archive-entry')
  await page.getByRole('button', { name: 'Back' }).click()

  // Reset Position preserves Transmission 001 and Anomaly 001 discoveries.
  await page.getByRole('button', { name: 'Reset Position' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('diagnostics')).toContainText('X -7.35 · Z 3.47')
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}')['anomaly-001'], ANOMALY_KEY)).toBe('resolved')

  if (captureDirectory) {
    await writeFile(`${captureDirectory}/performance.json`,
      JSON.stringify({ chrome: page.context().browser()?.version(), quality: 'Low', exploration, tuning, activation, postTransform }, null, 2) + '\n')
  }

  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.locator('.archive-transmission').first()).toContainText('SIGNAL STILL ACTIVE')
  await expect(page.locator('.archive-transmission', { hasText: 'ANOMALY 001' })).toContainText('CAUSE: UNKNOWN')
  await expect(page.getByText('The south bulkhead stands open onto a flooded concrete passage.')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  await approachReceiver(page)
  await page.keyboard.press('KeyE')
  await expect(panel.getByRole('status')).toHaveText('Transmission 001 recovered · saved to Archive')
  await expect(panel.getByRole('button', { name: 'Read transcript' })).toBeVisible()
  expect(errors).toEqual([])
})

test('supports simultaneous thumbstick movement and touch look, then pause and resume', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179', viewport: { width: 430, height: 800 }, isMobile: true, hasTouch: true,
  })
  try {
    const page = await context.newPage()
    await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ debug: true })), SETTINGS_KEY)
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await expect(page.getByTestId('diagnostics')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull()
    const stick = (await page.locator('.move-stick').boundingBox())!
    const stickTouch = { x: stick.x + stick.width / 2, y: stick.y + 12, id: 1 }
    const controls = await context.newCDPSession(page)
    await controls.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stickTouch] })
    await expect.poll(async () => (await readPose(page)).x).toBeGreaterThan(-6.7)
    const beforeTurn = await readPose(page)
    const view = (await page.locator('.drag-look').boundingBox())!
    const lookTouch = { x: view.width * 0.45, y: view.height * 0.4, id: 2 }
    await controls.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stickTouch, lookTouch] })
    await controls.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [stickTouch, { ...lookTouch, x: lookTouch.x + 80, y: lookTouch.y + 24 }],
    })
    await expect.poll(async () => {
      const pose = await readPose(page)
      return pose.x > beforeTurn.x + 0.15 && pose.yaw < beforeTurn.yaw - 0.2
        && pose.pitch < beforeTurn.pitch - 0.05 && pose.y === beforeTurn.y
    }).toBe(true)
    await controls.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.getByRole('button', { name: 'Pause', exact: true }).tap()
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).tap()
    await expect(page.getByRole('button', { name: 'Inspect' })).toBeDisabled()
  } finally {
    await context.close()
  }
})

test('can read the archive and retry after losing WebGL', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByRole('heading', { name: 'Archive' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
  await page.locator('canvas').evaluate((canvas) => {
    (canvas as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await expect(page.getByRole('heading', { name: 'Signal interrupted' })).toBeVisible()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('Empty folders and a blank transmission log.')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Retry graphics' }).click()
  await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
})

test('supports desktop and touch photography mode with local PNG download and HUD hiding', async ({ page, browser }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (/^https?:$/.test(url.protocol) && url.origin !== 'http://127.0.0.1:4179') externalRequests.push(url.origin)
  })
  await installDragMode(page)
  await page.goto('/')
  await enterWithDrag(page)
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  await expect(page.locator('.reticle')).toBeVisible()

  await page.keyboard.press('KeyP')
  const bar = page.getByRole('region', { name: 'Photography mode' })
  await expect(bar).toBeVisible()
  await expect(page.getByTestId('diagnostics')).toBeHidden()
  await expect(page.locator('.reticle')).toBeHidden()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    bar.getByRole('button', { name: 'Capture photo' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^the-lost-signal-receiver-\d{8}-\d{6}\.png$/)
  await expect(bar.getByRole('status')).toContainText('Saved photograph locally.')
  await bar.getByRole('button', { name: 'Exit photography' }).click()
  await expect(bar).toBeHidden()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  await expect(page.locator('.reticle')).toBeVisible()

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Photography mode' }).click()
  await expect(bar).toBeVisible()
  await page.keyboard.press('KeyP')
  await expect(bar).toBeHidden()
  expect(externalRequests).toEqual([])

  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const touchPage = await context.newPage()
    await touchPage.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ debug: true })), SETTINGS_KEY)
    await touchPage.goto('/')
    await touchPage.getByRole('button', { name: 'Enter Signal' }).tap()
    await touchPage.getByRole('button', { name: 'Photo', exact: true }).tap()
    const touchBar = touchPage.getByRole('region', { name: 'Photography mode' })
    await expect(touchBar).toBeVisible()
    await expect(touchPage.locator('.reticle')).toBeHidden()
    await expect(touchPage.getByTestId('diagnostics')).toBeHidden()
    const [touchDownload] = await Promise.all([
      touchPage.waitForEvent('download'),
      touchBar.getByRole('button', { name: 'Capture photo' }).tap(),
    ])
    expect(touchDownload.suggestedFilename()).toMatch(/^the-lost-signal-receiver-.*\.png$/)
    await touchBar.getByRole('button', { name: 'Exit photography' }).tap()
    await expect(touchBar).toBeHidden()
    await expect(touchPage.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  } finally {
    await context.close()
  }
})

test('opens and adjusts the instrument with touch and leaves without movement', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 960, height: 600 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ debug: true })), SETTINGS_KEY)
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await expect(page.getByTestId('diagnostics')).toBeVisible()
    await approachReceiver(page)
    await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
    const panel = page.getByRole('region', { name: 'Receiver controls' })
    await page.setViewportSize({ width: 430, height: 800 })
    const gain = panel.getByRole('slider', { name: 'Gain' })
    const bounds = (await gain.boundingBox())!
    await page.touchscreen.tap(bounds.x + bounds.width * 0.75, bounds.y + bounds.height / 2)
    await expect(gain).not.toHaveValue('100')
    if (captureDirectory) await page.waitForTimeout(900)
    await screenshot(page, 'touch')
    await panel.getByRole('button', { name: 'Tuning hint' }).tap()
    await expect(panel.getByText(/Sweep slowly/)).toBeVisible()
    // A short CSS viewport also represents a zoomed landscape display.
    await page.setViewportSize({ width: 240, height: 180 })
    const frequency = panel.getByRole('slider', { name: 'Frequency' })
    await frequency.scrollIntoViewIfNeeded()
    await expect(frequency).toBeInViewport({ ratio: 0.95 })
    const previousFrequency = await frequency.inputValue()
    await frequency.tap()
    await expect(frequency).not.toHaveValue(previousFrequency)
    await gain.scrollIntoViewIfNeeded()
    await expect(gain).toBeInViewport({ ratio: 0.95 })
    const previousGain = await gain.inputValue()
    await gain.tap()
    await expect(gain).not.toHaveValue(previousGain)
    await panel.getByRole('button', { name: 'Leave receiver' }).tap()
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  } finally {
    await context.close()
  }
})

test('migrates M04.1 saves, persists transformed reloads, and supports progress reset with confirmation', async ({ page }) => {
  await page.addInitScript(([settingsKey, txKey]) => {
    localStorage.setItem(settingsKey, JSON.stringify({ debug: true }))
    localStorage.setItem(txKey, JSON.stringify(['001']))
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
  }, [SETTINGS_KEY, TRANSMISSION_KEY])
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  // At spawn facing east/south in corridor, wait through normality + unobserved hold.
  await aim(page, Math.PI)
  await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}')['anomaly-001'], ANOMALY_KEY), { timeout: 8000 }).toBe('transformed')

  // Reloading restores transformed state without corrupting Transmission 001.
  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.locator('.archive-transmission')).toContainText('ORIGIN: EARTH')
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()

  // Cancel reset preserves progress; confirming erases transmission and anomaly progress.
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Reset Progress' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]'), TRANSMISSION_KEY)).toEqual(['001'])

  await page.getByRole('button', { name: 'Reset Progress' }).click()
  await page.getByRole('button', { name: 'Confirm progress reset' }).click()
  expect(await page.evaluate((k) => localStorage.getItem(k), TRANSMISSION_KEY)).toBeNull()
  expect(await page.evaluate((k) => localStorage.getItem(k), ANOMALY_KEY)).toBeNull()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('Empty folders and a blank transmission log.')).toBeVisible()
})

test('completes anomaly discovery and exit passage with touch controls and reduced motion', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 430, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await page.addInitScript(([settingsKey, txKey, anomalyKey]) => {
      localStorage.setItem(settingsKey, JSON.stringify({ debug: true }))
      localStorage.setItem(txKey, JSON.stringify(['001']))
      localStorage.setItem(anomalyKey, JSON.stringify({ 'anomaly-001': 'transformed' }))
    }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY])
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await page.getByRole('button', { name: 'Pause', exact: true }).tap()
    await page.getByRole('button', { name: 'Read the archive' }).tap()
    // Accessible discovery fallback without needing camera look.
    await page.getByRole('button', { name: 'Log exterior observation' }).tap()
    await expect(page.locator('.archive-transmission', { hasText: 'ANOMALY 001' })).toContainText('REFERENCE GEOMETRY: INVALID')
    await page.getByRole('button', { name: 'Back' }).tap()
    await page.getByRole('button', { name: 'Resume' }).tap()

    await forwardUntil(page, ({ x }) => x >= -2.9)
    await aim(page, 0)
    await forwardUntil(page, ({ z }) => z <= 0.1)
    await aim(page, -Math.PI / 2)
    await forwardUntil(page, ({ x }) => x >= 3.2)
    await aim(page, Math.PI)
    await forwardUntil(page, ({ z }) => z >= 2.8)
    await aimAt(page, 3.25, 1.29, 4.17)
    await expect(page.locator('.prompt')).toHaveText('Open Exit')
    await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
    await expect(page.getByRole('status')).toHaveText('Bulkhead unsealed.')
    await aimAt(page, 3.25, 1.7, 6.5)
    await forwardUntil(page, ({ z }) => z >= 6.0)
    expect((await readPose(page)).z).toBeGreaterThanOrEqual(6.0)
  } finally {
    await context.close()
  }
})

const milestone06Directory = 'docs/screenshots/milestone-06'
const captureArtifacts = process.env.M06_CAPTURE === '1'
const previewArtifacts = process.env.ARTIFACT_PREVIEW === '1'

async function artifactCapture(page: Page, name: string, directory = milestone06Directory) {
  if (!captureArtifacts) return
  await mkdir(directory, { recursive: true })
  await page.screenshot({ path: `${directory}/${name}.png`, style: '.debug { visibility: hidden }' })
}

test('discovers all public personal artifacts and keeps old M05 progression intact', async ({ page }) => {
  test.skip(previewArtifacts)
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  await installDragMode(page)
  await page.goto('/')
  await page.evaluate(([tx, anomaly]) => {
    localStorage.setItem(tx, '["001"]')
    localStorage.setItem(anomaly, '{"anomaly-001":"resolved"}')
  }, [TRANSMISSION_KEY, ANOMALY_KEY])
  await page.reload()
  await enterWithDrag(page)

  const exploration = captureArtifacts ? frameSample(page) : undefined
  await approachReceiver(page)
  await aimAt(page, -4.94, 1, -0.9)
  await artifactCapture(page, 'workstation')
  await approachArtifact(page, 'The Impossible Deck', [-4.57, 0.877, -1.16])
  const deckPose = await readPose(page)
  const diagnostics = await page.getByTestId('diagnostics').innerText()
  await artifactCapture(page, 'physical-deck')
  const deck = await openArtifact(page, 'The Impossible Deck')
  await expect(deck.getByText('52! ≈ 8.066 × 10^67')).toBeVisible()
  await deck.getByRole('button', { name: 'Shuffle deck', exact: true }).press('Enter')
  await expect(deck.getByRole('status')).toContainText('First five cards')
  await expect(deck.locator('.playing-card')).toHaveCount(5)
  await artifactCapture(page, 'deck-shuffle')
  const inspection = captureArtifacts ? frameSample(page) : undefined
  for (let i = 0; i < (captureArtifacts ? 8 : 1); i++) {
    await deck.getByRole('button', { name: 'Reshuffle' }).click()
    if (captureArtifacts) await page.waitForTimeout(260)
  }
  if (exploration && inspection) {
    await writeFile(`${milestone06Directory}/performance.json`,
      JSON.stringify({ chrome: page.context().browser()?.version(), quality: 'Low',
        viewport: page.viewportSize(), diagnostics, exploration: await exploration, inspection: await inspection }, null, 2) + '\n')
  }
  await page.keyboard.down('KeyW')
  await page.keyboard.up('KeyW')
  await deck.getByRole('button', { name: 'Return to exploration' }).click()
  expect(await readPose(page)).toEqual(deckPose)
  await (await openArtifact(page, 'The Impossible Deck')).getByRole('button', { name: 'Return to exploration' }).click()

  await approachArtifact(page, 'The Receipt', [-4.62, 0.855, -1.66])
  const receipt = await openArtifact(page, 'The Receipt')
  await expect(receipt.getByText(/Destination outside serviceable spacetime/)).toBeVisible()
  await artifactCapture(page, 'receipt')
  await receipt.getByRole('button', { name: 'Return to exploration' }).click()

  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -0.91)
  await approachArtifact(page, 'Somewhere by the Sea', [-4.51, 0.851, -0.42])
  const postcard = await openArtifact(page, 'Somewhere by the Sea')
  await expect(postcard.getByRole('img')).toBeVisible()
  await artifactCapture(page, 'postcard')
  await postcard.getByRole('button', { name: 'Return to exploration' }).click()

  await approachArtifact(page, 'Things Worth Doing', [-5.56, 1.41, -0.46])
  const interests = await openArtifact(page, 'Things Worth Doing')
  await expect(interests.getByText('Formula 1', { exact: true })).toBeVisible()
  await artifactCapture(page, 'interests')
  await interests.getByRole('button', { name: 'Return to exploration' }).click()

  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.4)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.56)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 1.61)
  await approachArtifact(page, 'The Cultural Archive', [0.72, 1.49, 3.592])
  const culture = await openArtifact(page, 'The Cultural Archive')
  await expect(culture.getByText('How I Met Your Mother')).toBeVisible()
  await artifactCapture(page, 'cultural-archive')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeFocused()
  await page.getByRole('button', { name: 'Reset Position' }).click()
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).sort(), ARTIFACT_KEY))
    .toEqual(['001', '002', '004', '005', '006'])

  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  const records = page.getByRole('region', { name: 'Personal artifacts' })
  await expect(records.locator('summary')).toHaveCount(5)
  await records.getByText('The Cultural Archive', { exact: false }).press('Enter')
  await expect(records.getByText('Inception', { exact: true })).toBeVisible()
  await expect(page.getByText(/The south bulkhead stands open/)).toBeVisible()
  await records.scrollIntoViewIfNeeded()
  await artifactCapture(page, 'discovery-archive')

  // Exercise the HTML fallback here. The dedicated graphics test loses the real context.
  await page.getByRole('button', { name: 'Back' }).click()
  await page.locator('canvas').dispatchEvent('webglcontextlost', { cancelable: true })
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(records.locator('summary')).toHaveCount(5)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Retry graphics' }).click()
  await enterWithDrag(page)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Reset Progress' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).length, ARTIFACT_KEY)).toBe(5)
  await page.getByRole('button', { name: 'Reset Progress' }).click()
  await page.getByRole('button', { name: 'Confirm progress reset' }).click()
  for (const key of [ARTIFACT_KEY, TRANSMISSION_KEY, ANOMALY_KEY]) {
    expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).toBeNull()
  }
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(records).toHaveCount(0)
  expect(errors).toEqual([])
})

test('uses touch to inspect and leave the deck with optional sound cleanup', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179', viewport: { width: 960, height: 600 }, isMobile: true, hasTouch: true,
  })
  try {
    const page = await context.newPage()
    await page.addInitScript((key) => {
      localStorage.setItem(key, JSON.stringify({ debug: true }))
      const audit = { created: 0, closed: 0, sources: 0 }
      Object.assign(window, { stationAudit: audit })
      const Native = window.AudioContext
      window.AudioContext = class extends Native {
        constructor() { super(); audit.created++ }
        override createBufferSource() { audit.sources++; return super.createBufferSource() }
        override async close() { await super.close(); audit.closed++ }
      }
    }, SETTINGS_KEY)
    const audit = () => page.evaluate(() => Reflect.get(window, 'stationAudit'))
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await approachReceiver(page)
    await aimAt(page, -4.57, 0.877, -1.16)
    await expect(page.locator('.prompt')).toHaveText('The Impossible Deck')
    await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
    const deck = page.getByRole('region', { name: 'The Impossible Deck' })
    await page.setViewportSize({ width: 430, height: 800 })
    await deck.getByRole('button', { name: 'Shuffle deck', exact: true }).tap()
    expect(await audit()).toEqual({ created: 0, closed: 0, sources: 0 })
    await deck.getByRole('button', { name: 'Return to exploration' }).tap()
    await page.getByRole('button', { name: 'Pause', exact: true }).tap()
    await page.getByRole('button', { name: 'Settings', exact: true }).tap()
    await page.getByRole('checkbox', { name: 'Station ambience and interaction sounds' }).tap()
    await page.getByRole('button', { name: 'Back' }).tap()
    await page.getByRole('button', { name: 'Resume' }).tap()
    await expect.poll(audit).toMatchObject({ created: 1, closed: 0 })
    await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
    await deck.getByRole('button', { name: 'Shuffle deck', exact: true }).tap()
    await expect.poll(audit).toEqual({ created: 1, closed: 0, sources: 3 })
    await artifactCapture(page, 'touch-deck')
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
    await expect.poll(audit).toMatchObject({ created: 1, closed: 1 })
  } finally {
    await context.close()
  }
})

test('ships notices and excludes private content and external requests from production', async ({ page }) => {
  test.skip(previewArtifacts)
  const paths = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile())
  const names = paths.map(({ name }) => name)
  expect(names).toContain('THIRD-PARTY-NOTICES.md')
  expect(names).toContain('REACT-THREE-FIBER-LICENSE.txt')
  expect(names).not.toContain('letter-preview.png')
  expect(names).not.toContain('PERSONAL_CONTENT.private.local')
  for (const entry of paths) {
    const contents = await readFile(`${entry.parentPath}/${entry.name}`, 'utf8')
    const draftFound = /To my future self|Somehow, make it all come together|The Letter|The Unfinished Attempt|\bJEE\b/.test(contents)
    expect(draftFound, entry.name).toBe(false)
  }
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (/^https?:$/.test(url.protocol) && url.origin !== 'http://127.0.0.1:4179') externalRequests.push(url.origin)
  })
  await page.addInitScript((key) => localStorage.setItem(key, '["999","007"]'), ARTIFACT_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByRole('heading', { name: 'Archive' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Personal artifacts' })).toHaveCount(0)
  expect(externalRequests).toEqual([])
})

test('previews the pending letter only on the development server', async ({ page }) => {
  test.skip(!previewArtifacts)
  await installDragMode(page)
  await page.goto('/')
  await enterWithDrag(page)
  await approachReceiver(page)
  await approachArtifact(page, 'The Letter', [-4.59, 0.859, -0.98])
  const letter = await openArtifact(page, 'The Letter')
  await expect(letter.getByText('LOCAL PREVIEW · AWAITING OWNER APPROVAL')).toBeVisible()
  await expect(letter.getByText('Have no regrets.')).toBeVisible()
  await artifactCapture(page, 'letter-preview', `${milestone06Directory}/private.local`)
})
