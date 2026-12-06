import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { SETTINGS_KEY } from '../src/game/state/settings'

async function readPose(page: Page) {
  const text = await page.getByTestId('diagnostics').textContent()
  const match = text?.match(/X (-?[\d.]+) · Z (-?[\d.]+) · Y (-?[\d.]+)Yaw (-?[\d.]+) · Pitch (-?[\d.]+)/)
  if (!match) throw new Error(`Unrecognised diagnostics: ${text}`)
  const [, x, z, y, yaw, pitch] = match.map(Number)
  return { x, y, z, yaw, pitch }
}

async function aim(page: Page, yaw: number, pitch = 0) {
  const pose = await readPose(page)
  const angle = pose.yaw - yaw
  let dx = Math.atan2(Math.sin(angle), Math.cos(angle)) / (0.0024 * 1.55)
  let dy = (pose.pitch - pitch) / (0.0024 * 1.55)
  const view = page.viewportSize() ?? { width: 960, height: 600 }
  const cx = Math.round(view.width / 2)
  const cy = Math.round(view.height / 2)
  const maxDx = Math.round(view.width * 0.4)
  const maxDy = Math.round(view.height * 0.38)
  while (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
    const x = Math.round(Math.max(-maxDx, Math.min(maxDx, dx)))
    const y = Math.round(Math.max(-maxDy, Math.min(maxDy, dy)))
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + x, cy + y)
    await page.mouse.up()
    dx -= x
    dy -= y
  }
  await expect.poll(async () => {
    const { yaw: currentYaw, pitch: currentPitch } = await readPose(page)
    const angle = currentYaw - yaw
    return Math.max(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))), Math.abs(currentPitch - pitch))
  }, { timeout: 8000 }).toBeLessThan(0.025)
}

async function aimAt(page: Page, x: number, y: number, z: number) {
  const pose = await readPose(page)
  await aim(page, Math.atan2(pose.x - x, pose.z - z), Math.atan2(y - 1.7, Math.hypot(x - pose.x, z - pose.z)))
}

async function forwardUntil(page: Page, condition: (pose: Awaited<ReturnType<typeof readPose>>) => boolean) {
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => condition(await readPose(page)), {
      timeout: 8000, intervals: [40, 60, 100],
    }).toBe(true)
  } finally {
    await page.keyboard.up('KeyW')
  }
  // Allow the debug output to publish the final pose after the key is released.
  await page.waitForTimeout(300)
}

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

async function approachReceiver(page: Page) {
  await forwardUntil(page, ({ x }) => x >= -2.9)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.36)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -3.81)
  await aimAt(page, -5.07, 1.16, -1.33)
  await expect(page.locator('.prompt')).toContainText('Receiver')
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
    const audit = { closed: 0, recovered: [] as string[] }
    Object.assign(window, { radioAudit: audit })
    const NativeContext = window.AudioContext
    window.AudioContext = class extends NativeContext {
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
  const audio = panel.getByRole('button', { name: 'Enable radio audio' })
  await audio.click()
  await expect(panel.getByRole('button', { name: 'Mute radio audio' })).toBeVisible()
  await panel.getByRole('button', { name: 'Mute radio audio' }).click()
  await panel.getByRole('button', { name: 'Enable radio audio' }).click()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'radioAudit').closed)).toBe(1)
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('.prompt')).toContainText('Receiver')
  await page.keyboard.press('KeyE')
  await expect(frequency).toHaveValue('336')
  await panel.getByRole('button', { name: 'Enable radio audio' }).click()
  await expect(panel.getByRole('button', { name: 'Mute radio audio' })).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'radioAudit').closed)).toBe(2)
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
  await forwardUntil(page, ({ z }) => z >= 2.5)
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
