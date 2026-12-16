import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { walk, hallX, hallZ, dialX } from '../src/game/worlds/singularity/horizon'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { aim, aimAt, approachReceiver, enterWithDrag, forwardUntil, installDragMode, readPose } from './receiver-controls'

async function installColdSave(page: Page) {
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
}

const evidence = process.env.ANOMALY_EVIDENCE_DIR
async function capture(page: Page, name: string) {
  if (!evidence) return
  await mkdir(evidence, { recursive: true })
  await page.screenshot({
    path: evidence + '/' + name + '.png',
    style: '.prompt, .reticle, .entry-controls, .debug, .touch-pause, .notice { visibility: hidden !important }',
  })
}

test('connects the restored Cold Storage tunnel and Anomaly in both directions', async ({ page }) => {
  test.setTimeout(250_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  await installColdSave(page)
  await page.addInitScript(() => {
    const live = new Set<WebGLFramebuffer>()
    const webgl = WebGL2RenderingContext.prototype
    const create = webgl.createFramebuffer, remove = webgl.deleteFramebuffer
    webgl.createFramebuffer = function () {
      const buffer = create.call(this)
      if (buffer) live.add(buffer)
      return buffer
    }
    webgl.deleteFramebuffer = function (buffer) {
      if (buffer) live.delete(buffer)
      remove.call(this, buffer)
    }
    const contexts: AudioContext[] = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        contexts.push(this)
      }
    }
    Reflect.set(window, 'chapterResources', () => ({
      framebuffers: live.size,
      audioContexts: contexts.filter(context => context.state !== 'closed').length,
    }))
  })
  await page.goto('/?preview=anomaly&gravity=lab')
  await enterWithDrag(page)
  const diagnostics = page.getByTestId('diagnostics')
  await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage')
  await aim(page, -Math.PI / 2)
  await capture(page, 'cold-departure')
  await page.keyboard.down('KeyW')
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly', { timeout: 30_000 })
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(550)
  await capture(page, 'production-arrival')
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
  await capture(page, 'return-passage')
  await page.keyboard.press('KeyE')
  await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage', { timeout: 30_000 })
  expect((await readPose(page)).z).toBeCloseTo(12.7, 1)
  expect((await readPose(page)).yaw).toBeCloseTo(Math.PI / 2, 1)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Station ambience and interaction sounds').check()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  const samples = []
  const worldCounts = async () => ({
    geometries: Number(await diagnostics.getAttribute('data-geometries')),
    textures: Number(await diagnostics.getAttribute('data-textures')),
    ...await page.evaluate(() => Reflect.get(window, 'chapterResources')() as {
      framebuffers: number; audioContexts: number
    }),
  })
  for (let i = 0; i < 9; i++) {
    await aim(page, -Math.PI / 2)
    let start = Date.now()
    await page.keyboard.down('KeyW')
    await expect(diagnostics).toHaveAttribute('data-world', 'anomaly', { timeout: 30_000 })
    await page.keyboard.up('KeyW')
    const toAnomaly = Date.now() - start
    await page.waitForTimeout(900)
    const street = await worldCounts()
    await aim(page, Math.PI)
    start = Date.now()
    await page.keyboard.down('KeyW')
    await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage', { timeout: 30_000 })
    await page.keyboard.up('KeyW')
    const toColdStorage = Date.now() - start
    await page.waitForTimeout(900)
    samples.push({ street, cold: await worldCounts(), toAnomaly, toColdStorage })
  }
  for (const { street, cold } of samples.slice(3)) {
    expect(street.audioContexts).toBe(1)
    expect(cold.audioContexts).toBe(1)
    expect(street).toEqual(samples[3].street)
    expect(cold).toEqual(samples[3].cold)
  }
  if (evidence) await writeFile(evidence + '/transition-cycles.json', JSON.stringify(samples, null, 2) + '\n')
  expect(errors).toEqual([])
})

test('walks all four Anomaly districts in production and restores a safe anchor from rotated gravity', async ({ page }) => {
  test.setTimeout(780_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'warning' || message.type() === 'error') errors.push(message.text())
  })
  const fresh = process.env.ANOMALY_FRESH_JOURNEY === '1'
  if (fresh) await installDragMode(page)
  else await installColdSave(page)
  await page.goto('/')
  await enterWithDrag(page)
  const started = Date.now()
  const diagnostics = page.getByTestId('diagnostics')
  if (fresh) {
    await completeEarlyWorlds(page)
    await aimAt(page, 25, 1.7, 12.7)
  } else await aim(page, -Math.PI / 2)
  await page.keyboard.down('KeyW')
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly', { timeout: 30_000 })
  await page.keyboard.up('KeyW')
  const arrived = Date.now()

  async function north(z: number) {
    const pose = await readPose(page)
    await aim(page, Math.atan2(pose.x, pose.z - z + 3))
    await page.keyboard.down('KeyW')
    try {
      await expect.poll(async () => (await readPose(page)).z, {
        timeout: 85_000, intervals: [120, 180, 250],
      }).toBeLessThan(z)
    } finally {
      await page.keyboard.up('KeyW')
    }
    await page.waitForTimeout(280)
  }

  await aim(page, 0)
  await north(-52.3)
  await aimAtListener()
  await expect(page.locator('.prompt')).toContainText('Side B')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.notice')).toContainText('The street is silent')
  await aim(page, 0)
  await north(-152)
  await north(-172)
  await jump()
  await north(-207)
  await north(-217)
  await north(-302)
  await jump()
  await north(-424)
  await jump()
  await north(-482)
  await north(-500.7)
  await aim(page, -.12, .35)
  if (fresh) {
    await expect(page.locator('.prompt')).toContainText('Cross into The Singularity')
    await capture(page, 'anomaly-dial')
    await page.keyboard.press('KeyE')
    await expect(diagnostics).toHaveAttribute('data-world', 'singularity', { timeout: 30_000 })
    await expect.poll(async () => (await readPose(page)).z).toBeCloseTo(21.9, 1)
    await capture(page, 'singularity-arrival')
    await reachLastExperiment(page)
    await expect(page.getByRole('dialog', { name: 'The Last Experiment' })).toContainText('The scale ended')
    await page.getByRole('button', { name: 'Begin the last experiment' }).click()
    await expect(page.getByRole('dialog')).toContainText('Step away to keep exploring')
    await capture(page, 'readiness')
    await page.getByRole('button', { name: 'Step away' }).click()
    const save = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), PROGRESS_KEY)
    expect(save.unlockedWorlds).toEqual(['receiver', 'memory-tide', 'cold-storage', 'anomaly', 'singularity'])
    expect(save.worldDiscoveries.anomaly).toContain('anomaly-threshold')
    expect(save.worldDiscoveries.singularity).toBeUndefined()
    await page.reload()
    await enterWithDrag(page)
    await expect.poll(async () => (await readPose(page)).z).toBeCloseTo(21.9, 1)
    await aimAt(page, -5.7, 1.53, 23.4)
    await expect(page.locator('.prompt')).toContainText('Return to The Anomaly')
    await page.keyboard.press('KeyE')
    await expect(diagnostics).toHaveAttribute('data-world', 'anomaly', { timeout: 30_000 })
    await expect.poll(async () => (await readPose(page)).z).toBeCloseTo(-498.7, 1)
    await capture(page, 'reverse-transition')
    expect(errors).toEqual([])
    return
  }
  // The distant reading is still available outside the close crossing range.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -499)
  await aim(page, -.12, .35)
  await expect(page.locator('.prompt')).toContainText('The quiet dial')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.notice')).toContainText('There is no reply')
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(2000)
  await page.keyboard.up('KeyW')
  expect((await readPose(page)).z).toBeGreaterThan(-502.2)
  await expect.poll(async () => (await readPose(page)).z).toBeLessThan(-501.6)
  await capture(page, 'production-threshold')
  const reachedEnd = Date.now()
  if (evidence) await writeFile(evidence + '/production-route.json', JSON.stringify({
    start: fresh ? 'fresh Receiver save' : 'restored Cold Storage return spawn',
    startToSealedDialMs: reachedEnd - started,
    anomalyArrivalToSealedDialMs: reachedEnd - arrived,
  }, null, 2) + '\n')
  await page.keyboard.press('KeyP')
  await expect(page.getByRole('region', { name: 'Photography mode' })).toBeVisible()
  const [photo] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Capture photo' }).click(),
  ])
  expect(photo.suggestedFilename()).toMatch(/^the-lost-signal-anomaly-/)
  await page.keyboard.press('KeyP')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByRole('heading', { name: 'Side B' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The quiet dial' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.keyboard.press('Space')
  // The saved arrival survives reload even after the airborne foot pose is discarded.
  await page.reload()
  await enterWithDrag(page)
  await expect(diagnostics).toHaveAttribute('data-world', 'anomaly')
  await expect.poll(async () => (await readPose(page)).z).toBeCloseTo(10.4, 1)
  const progress = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), PROGRESS_KEY)
  expect(progress.worldDiscoveries.anomaly).toEqual(['anomaly-records', 'anomaly-threshold'])
  if (fresh) {
    await aim(page, Math.PI)
    await page.keyboard.down('KeyW')
    await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage', { timeout: 25_000 })
    await page.keyboard.up('KeyW')
    await returnToEarlierWorlds(page)
  }
  expect(errors).toEqual([])

  async function aimAtListener() {
    const { x, z, y } = await readPose(page)
    await aim(page, Math.atan2(x + 3.566, z + 53.1), Math.atan2(1.5 - y, Math.hypot(x + 3.566, z + 53.1)))
  }
  async function jump() {
    await page.keyboard.press('Space')
    await expect.poll(async () => (await readPose(page)).y, { intervals: [40, 60, 90] }).toBeGreaterThan(1.83)
    await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)
  }
})

test('returns from The Anomaly to the earlier worlds along the ordinary paths', async ({ page }) => {
  test.setTimeout(140_000)
  await installDragMode(page)
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({
    version: 1,
    currentWorldId: 'anomaly',
    currentSpawnId: 'arrival',
    unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage', 'anomaly'],
    worldDiscoveries: {},
    returnSpawns: {},
  })), PROGRESS_KEY)
  await page.goto('/')
  await enterWithDrag(page)
  await aim(page, Math.PI)
  await page.keyboard.down('KeyW')
  await expect(page.getByTestId('diagnostics')).toHaveAttribute('data-world', 'cold-storage', { timeout: 25000 })
  await page.keyboard.up('KeyW')
  await returnToEarlierWorlds(page)
})

async function completeEarlyWorlds(page: Page) {
  const diagnostics = page.getByTestId('diagnostics')
  await approachReceiver(page)
  await page.keyboard.press('KeyE')
  const panel = page.getByRole('region', { name: 'Receiver controls' })
  const frequency = panel.getByRole('slider', { name: 'Frequency' })
  await expect(frequency).toHaveValue('320')
  for (let i = 0; i < 16; i++) await frequency.press('ArrowRight')
  await expect(panel.getByRole('status')).toHaveText('Transmission 001 recovered · saved to Archive', { timeout: 10_000 })
  await panel.getByRole('button', { name: 'Leave receiver' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -.2)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.65)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.2)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= .25)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, -.35, .05)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('lost-signal:anomalies:v1') ?? '{}')['anomaly-001'])).toBe('discovered')

  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.2)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.8)
  await aimAt(page, 3.25, 1.29, 4.17)
  await expect(page.locator('.prompt')).toContainText('Open Exit')
  await page.keyboard.press('KeyE')
  await aimAt(page, 3.25, 1.7, 9.6)
  await forwardUntil(page, ({ z }) => z >= 8.4)
  await aimAt(page, 3.25, 1.35, 10.12)
  await page.keyboard.press('KeyE')
  await expect(diagnostics).toHaveAttribute('data-world', 'memory-tide')

  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -16.8)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -7.8)
  await aimAt(page, -8.3, 1.7, -9.6)
  await forwardUntil(page, ({ z }) => z >= -9.6)
  await aimAt(page, -9.2, .25, -8.2)
  await expect(page.locator('.prompt')).toContainText('Release Paper Boat')
  await page.keyboard.press('KeyE')
  // Take the south path around the pavilion and approach the east colonnade.
  await aimAt(page, -8.5, 1.7, 7)
  await forwardUntil(page, ({ z }) => z >= 6.8)
  await aimAt(page, 9, 1.7, 7.1)
  await forwardUntil(page, ({ x }) => x >= 8.8)
  await aimAt(page, 9, 1.7, 0)
  await forwardUntil(page, ({ z }) => z <= .35)
  await aimAt(page, 16.4, 2.78, 0)
  await forwardUntil(page, ({ x }) => x >= 16.4)
  await aimAt(page, 17.5, 1.68, -.55)
  await expect(page.locator('.prompt')).toContainText('Gathering Bench')
  await page.keyboard.press('KeyE')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 18)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= .25)
  await aimAt(page, 0, 2.75, 22.15)
  await forwardUntil(page, ({ z }) => z >= 19.95)
  await aimAt(page, 0, 2.75, 22.15)
  await page.keyboard.press('KeyE')
  await expect(diagnostics).toHaveAttribute('data-world', 'cold-storage')

  await aimAt(page, -13.7, 4.2, -2.6)
  await forwardUntil(page, ({ x }) => x >= -15)
  await aimAt(page, -13.7, 4.2, -2.7)
  await expect(page.locator('.prompt')).toContainText('Inspect Frozen Reel')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.prompt')).toContainText('Start Restoration Deck')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.notice')).toContainText('Take 04 is saved', { timeout: 10_000 })
  await aimAt(page, -10.8, 4.8, .7)
  await forwardUntil(page, ({ x }) => x >= -10.6)
  await aimAt(page, -6, 4.8, 3.6)
  await forwardUntil(page, ({ x }) => x >= -6.2)
  await aimAt(page, 5.4, 4.8, 2.4)
  await forwardUntil(page, ({ x }) => x >= 5.1)
  await aimAt(page, 5.4, 1.5, 11.2)
  await forwardUntil(page, ({ z }) => z >= 13.5)
  await aimAt(page, 5.9, 1.4, 15.2)
  await forwardUntil(page, ({ z }) => z >= 15)
  await aimAt(page, 5.9, .7, 16.5)
  await expect(page.locator('.prompt')).toContainText('Sit on Observation Bench')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('region', { name: 'Observation bench' })).toBeVisible()
  await page.keyboard.press('KeyE')
  await aimAt(page, 5.45, 1.7, 12.62)
  await forwardUntil(page, ({ z }) => z <= 12.79)
}

async function returnToEarlierWorlds(page: Page) {
  const diagnostics = page.getByTestId('diagnostics')
  await aimAt(page, 5.4, 1.7, 12.7)
  await forwardUntil(page, ({ x }) => x <= 5.62)
  await aimAt(page, 5.4, 4.94, 2.4)
  await forwardUntil(page, ({ z }) => z <= 2.7)
  await aimAt(page, -10.3, 4.94, .85)
  await forwardUntil(page, ({ x }) => x <= -10.1)
  await aimAt(page, -12.2, 4.94, .51)
  await forwardUntil(page, ({ x }) => x <= -12.2)
  await aimAt(page, -16.5, 4.94, -1.1)
  await forwardUntil(page, ({ x }) => x <= -16.3)
  await aimAt(page, -20, 4.94, -1.1)
  await page.keyboard.down('KeyW')
  try {
    await expect(diagnostics).toHaveAttribute('data-world', 'memory-tide', { timeout: 12000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  for (const z of [10.2, 0, -10.2]) {
    await aimAt(page, 0, 2.5, z)
    await forwardUntil(page, pose => pose.z <= z)
  }
  await aimAt(page, 0, 3.14, -22)
  await forwardUntil(page, ({ z }) => z <= -20.2)
  await page.keyboard.press('KeyE')
  await expect(diagnostics).toHaveAttribute('data-world', 'receiver')
}


// Navigation uses real drag look and movement on the shipped build. The existing
// user-facing diagnostics supply read-only pose feedback to the driver.
async function reachLastExperiment(page: Page) {
  async function go(x: number, z: number, tolerance = .82) {
    const from = await readPose(page)
    const dx = x - from.x, dz = z - from.z
    const length = Math.hypot(dx, dz)
    if (length < tolerance) return
    await aimAt(page, x, 1.7, z)
    try {
      await forwardUntil(page, p => ((p.x - x) * dx + (p.z - z) * dz) / length >= -tolerance)
    } catch (error) {
      throw new Error('Stalled on the route to ' + x + ', ' + z + ' at ' + JSON.stringify(await readPose(page)), { cause: error })
    }
  }
  await go(-5.7, 12.8, .42)
  await go(-2.55, 12.8, .32)
  await go(-2.55, -3.9, .27)
  await aimAt(page, 8, 7.6, -15)
  await capture(page, 'observatory')
  await go(8, -3.9, .29)
  await go(22, -3.9, .35)
  await capture(page, 'event-horizon-walk')
  for (const distance of [34, 45, 57, 69, 81, 91, 101, 111, 120]) {
    const [x, , z] = walk(distance)
    await go(x, z)
  }
  await go(hallX - 3, hallZ, .35)
  await capture(page, 'last-experiment')
  await go(dialX + 2.6, hallZ, .38)
  await aimAt(page, dialX, 1.8, hallZ)
  await expect(page.locator('.prompt')).toContainText('Inspect the transit instrument')
  await page.keyboard.press('KeyE')
  await expect(page.getByText('Begin the last experiment')).toBeVisible({ timeout: 12_000 })
}

test('opens the production Archive with one copy of each imported record and preserves the saved world', async ({ page }) => {
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, JSON.stringify({
      version: 1, currentWorldId: 'cold-storage', currentSpawnId: 'arrival',
      unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage'],
      worldDiscoveries: { 'cold-storage': ['cold-restoration-bench'] }, returnSpawns: {},
    }))
    localStorage.setItem('lost-signal:singularity-preview:v1', JSON.stringify({
      version: 1, worldDiscoveries: { singularity: ['singularity-clock-agreement', 'singularity-detector-edge',
        'singularity-clock-agreement', 'singularity-twin-traces', 'unknown'] },
    }))
  }, PROGRESS_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('Fictional anomaly', { exact: true })).toHaveCount(3)
  await capture(page, 'archive')
  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('Fictional anomaly', { exact: true })).toHaveCount(3)
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), PROGRESS_KEY)
  expect(saved.currentWorldId).toBe('cold-storage')
  expect(saved.worldDiscoveries['cold-storage']).toEqual(['cold-restoration-bench'])
  expect(saved.unlockedWorlds).not.toContain('singularity')
})
