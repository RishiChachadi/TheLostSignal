import { expect, type Page } from '@playwright/test'
import { SETTINGS_KEY, type Quality } from '../src/game/state/settings'

export async function readPose(page: Page) {
  const text = await page.getByTestId('diagnostics').innerText()
  const match = text?.match(/X (-?[\d.]+) · Z (-?[\d.]+) · Y (-?[\d.]+)\s+Yaw (-?[\d.]+) · Pitch (-?[\d.]+)(?:\s|$)/)
  if (!match) throw new Error(`Unrecognised diagnostics: ${text}`)
  const [, x, z, y, yaw, pitch] = match.map(Number)
  return { x, y, z, yaw, pitch }
}

export async function aim(page: Page, yaw: number, pitch = 0) {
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

export async function aimAt(page: Page, x: number, y: number, z: number) {
  const pose = await readPose(page)
  await aim(page, Math.atan2(pose.x - x, pose.z - z), Math.atan2(y - pose.y, Math.hypot(x - pose.x, z - pose.z)))
}

export async function forwardUntil(page: Page, condition: (pose: Awaited<ReturnType<typeof readPose>>) => boolean) {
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

export async function approachReceiver(page: Page) {
  await forwardUntil(page, ({ x }) => x >= -2.9)
  await aim(page, 0)
  // Leave stopping room for the pose overlay's 250 ms reporting interval.
  await forwardUntil(page, ({ z }) => z <= -1.08)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -3.81)
  await aimAt(page, -5.07, 1.16, -1.33)
  await expect(page.locator('.prompt')).toContainText('Receiver')
}

export async function enterWithDrag(page: Page) {
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  await expect(page.getByTestId('diagnostics')).toBeVisible()
}

export async function installDragMode(page: Page, quality: Quality = 'low') {
  await page.addInitScript(({ key, quality }) => {
    localStorage.setItem(key, JSON.stringify({ debug: true, quality }))
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
  }, { key: SETTINGS_KEY, quality })
}

export async function approachArtifact(page: Page, name: string, point: [number, number, number]) {
  await aimAt(page, ...point)
  await expect(page.locator('.prompt')).toHaveText(`E${name}`)
}

export async function openArtifact(page: Page, name: string) {
  await page.keyboard.press('KeyE')
  const panel = page.getByRole('region', { name })
  await expect(panel.getByRole('heading', { name })).toBeFocused()
  return panel
}

