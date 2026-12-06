import { expect, test, type Page } from '@playwright/test'
import { SETTINGS_KEY } from '../src/game/state/settings'

async function readPose(page: Page) {
  const text = await page.getByTestId('diagnostics').textContent()
  const match = text?.match(/X (-?[\d.]+) · Z (-?[\d.]+)Yaw (-?[\d.]+) · Pitch (-?[\d.]+)/)
  if (!match) throw new Error(`Unrecognised diagnostics: ${text}`)
  const [, x, z, yaw, pitch] = match.map(Number)
  return { x, z, yaw, pitch }
}

async function aim(page: Page, yaw: number, pitch = 0) {
  const pose = await readPose(page)
  const angle = pose.yaw - yaw
  let dx = Math.atan2(Math.sin(angle), Math.cos(angle)) / (0.0024 * 1.55)
  let dy = (pose.pitch - pitch) / (0.0024 * 1.55)
  while (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
    const x = Math.round(Math.max(-390, Math.min(390, dx)))
    const y = Math.round(Math.max(-230, Math.min(230, dy)))
    await page.mouse.move(480, 290)
    await page.mouse.down()
    await page.mouse.move(480 + x, 290 + y)
    await page.mouse.up()
    dx -= x
    dy -= y
  }
  await expect.poll(async () => {
    const { yaw: currentYaw, pitch: currentPitch } = await readPose(page)
    return Math.abs(Math.atan2(Math.sin(currentYaw - yaw), Math.cos(currentYaw - yaw))) < 0.017
      && Math.abs(currentPitch - pitch) < 0.017
  }).toBe(true)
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

test('enters with real pointer lock and handles movement, resize, pause, reset and persisted settings', async ({ page }) => {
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
  await expect(page.getByLabel('Resolution quality')).toHaveValue('low')
  await page.getByLabel('Resolution quality').selectOption('standard')
  await page.getByLabel('Look sensitivity').press('ArrowRight')
  await expect(page.getByLabel('Look sensitivity')).toHaveValue('1.05')
  await page.getByLabel('Show debug information').check()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()

  await page.keyboard.down('ArrowUp')
  try {
    await expect.poll(async () => (await readPose(page)).x).toBeGreaterThan(-5.75)
  } finally {
    await page.keyboard.up('ArrowUp')
  }
  await page.mouse.move(525, 305)
  await expect.poll(async () => (await readPose(page)).yaw).not.toBe(-1.57)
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

test('visits the receiver, cabinet and exit through first-person traversal', async ({ page }) => {
  test.setTimeout(60_000)
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ sensitivity: 1, quality: 'low', debug: true }))
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
  }, SETTINGS_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
  await forwardUntil(page, ({ x }) => x >= -2.9)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.36)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -3.81)
  await aimAt(page, -5.07, 1.16, -1.33)
  await expect(page.locator('.prompt')).toContainText('Receiver')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText('Carrier detected. Source unresolved.')

  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.65)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.5)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 0.48)
  await aimAt(page, -0.22, 1.2, 3.87)
  await expect(page.locator('.prompt')).toContainText('Archive Cabinet')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('empty folders')

  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 2.75)
  await aimAt(page, 3.25, 1.29, 4.17)
  await expect(page.locator('.prompt')).toContainText('Exit')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText('The next transmission has not yet been recovered.')
})

test('supports touch movement and pause', async ({ browser }) => {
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
    const controls = await context.newCDPSession(page)
    await controls.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: stick.x + stick.width / 2, y: stick.y + 12 }],
    })
    await expect.poll(async () => (await readPose(page)).x).toBeGreaterThan(-6.7)
    await controls.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    const view = (await page.locator('.drag-look').boundingBox())!
    const x = view.width * 0.45
    const y = view.height * 0.4
    await controls.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await controls.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 80, y: y + 24 }] })
    await controls.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(async () => (await readPose(page)).yaw).toBeLessThan(-1.65)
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
