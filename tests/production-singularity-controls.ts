import { expect, type Page } from '@playwright/test'
import { aimAt, readPose } from './receiver-controls'
import { walk, hallX, hallZ, dialX } from '../src/game/worlds/singularity/horizon'

export async function goTo(page: Page, x: number, z: number, tolerance = .65) {
  const from = await readPose(page)
  const dx = x - from.x
  const dz = z - from.z
  const length = Math.hypot(dx, dz)
  if (length < tolerance) return
  await aimAt(page, x, 1.7, z)
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => {
      const p = await readPose(page)
      return ((p.x - x) * dx + (p.z - z) * dz) / length
    }, { timeout: Math.max(8000, length * 580 + 3000), intervals: [60, 90, 120] }).toBeGreaterThanOrEqual(-tolerance)
  } catch (error) {
    throw new Error('Walk to ' + x + ', ' + z + ' stopped at ' + JSON.stringify(await readPose(page)), { cause: error })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await page.waitForTimeout(260)

}

export async function followWalk(page: Page, backward = false, sample?: (s: number) => Promise<void>) {
  const stations = [6, 18, 30, 42, 53, 65, 76, 84, 96, 108, 120]
  if (backward) stations.reverse()
  for (const station of stations) {
    const [x, , z] = walk(station)
    await goTo(page, x, z)
    await sample?.(station)
  }
}

export async function reachObservatory(page: Page) {
  await goTo(page, -5.7, 12.8, .38)
  await goTo(page, -2.55, 12.8, .28)
}

export async function inspectTransit(page: Page) {
  await goTo(page, hallX - 3, hallZ, .36)
  await goTo(page, dialX + 2.55, hallZ, .38)
  await aimAt(page, dialX, 1.8, hallZ)
  await expect(page.locator('.prompt')).toContainText('Inspect the transit instrument')
  await page.keyboard.press('KeyE')
  await expect(page.getByText('Begin the last experiment')).toBeVisible({ timeout: 12_000 })
}
