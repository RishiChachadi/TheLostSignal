import { expect, test } from '@playwright/test'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { aim, enterWithDrag, forwardUntil, installDragMode, readPose } from './receiver-controls'

test('connects the restored Cold Storage tunnel and Anomaly in both directions', async ({ page }) => {
  test.setTimeout(150_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  await installDragMode(page)
  await page.addInitScript((key) => {
    localStorage.setItem('lost-signal:anomaly-preview:v1', JSON.stringify({
      version: 1, worldDiscoveries: { anomaly: ['anomaly-family'] },
    }))
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      version: 1,
      currentWorldId: 'cold-storage',
      currentSpawnId: 'departure-return',
      unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage'],
      worldDiscoveries: { 'cold-storage': ['cold-restoration-bench', 'cold-mountain-overlook'] },
      returnSpawns: { receiver: 'passage-return' },
    }))
  }, PROGRESS_KEY)
  await page.goto('/?preview=anomaly&gravity=lab')
  await enterWithDrag(page)
  const diagnostics = page.getByTestId('diagnostics')
  await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage')
  await aim(page, -Math.PI / 2)
  await page.keyboard.down('KeyW')
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly', { timeout: 30_000 })
  await page.keyboard.up('KeyW')
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)
  await page.keyboard.press('KeyX')
  await page.keyboard.press('KeyT')
  await page.keyboard.press('KeyR')
  expect((await readPose(page)).z).toBeGreaterThan(8)
  const progress = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), PROGRESS_KEY)
  expect(progress.unlockedWorlds).toContain('anomaly')
  expect(progress.worldDiscoveries.anomaly).toBeUndefined()
  expect(progress.worldDiscoveries['cold-storage']).toContain('cold-restoration-bench')
  await page.reload()
  await enterWithDrag(page)
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 13.1)
  await expect(page.locator('.prompt')).toContainText('Return to Cold Storage')
  await page.keyboard.press('KeyE')
  await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage', { timeout: 30_000 })
  expect((await readPose(page)).z).toBeCloseTo(12.7, 1)
  expect((await readPose(page)).yaw).toBeCloseTo(Math.PI / 2, 1)
  expect(errors).toEqual([])
})
