import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { ARTIFACT_KEY } from '../src/game/artifacts/discoveries'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { SETTINGS_KEY } from '../src/game/state/settings'
import { aim, aimAt, enterWithDrag, forwardUntil, installDragMode, readPose } from './receiver-controls'

const m08CaptureDir = 'docs/screenshots/milestone-08'
const captureM08 = process.env.M08_CAPTURE === '1'

async function m08Shot(page: Page, name: string) {
  if (!captureM08) return
  await mkdir(m08CaptureDir, { recursive: true })
  await page.screenshot({ path: `${m08CaptureDir}/${name}.png` })
}

async function readResourceState(page: Page) {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="diagnostics"]')
    const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    return {
      world: el?.getAttribute('data-world') ?? '',
      geometries: Number(el?.getAttribute('data-geometries') ?? 0),
      textures: Number(el?.getAttribute('data-textures') ?? 0),
      usedJSHeapSize: mem?.usedJSHeapSize ?? null,
    }
  })
}

async function seedResolvedReceiver(page: Page) {
  await page.addInitScript(([settingsKey, txKey, anomalyKey]) => {
    if (sessionStorage.getItem('m08-seeded')) return
    sessionStorage.setItem('m08-seeded', '1')
    localStorage.setItem(settingsKey, JSON.stringify({ debug: true, quality: 'low' }))
    localStorage.setItem(txKey, JSON.stringify(['001']))
    localStorage.setItem(anomalyKey, JSON.stringify({ 'anomaly-001': 'resolved' }))
  }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY])
}

async function navigateToReceiverPortal(page: Page) {
  await forwardUntil(page, ({ x }) => x >= -2.9)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.0)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.15)
  await aimAt(page, 3.25, 1.7, 8.4)
  await forwardUntil(page, ({ z }) => z >= 8.4)
  await aimAt(page, 3.25, 1.35, 10.12)
  await expect(page.locator('.prompt')).toHaveText('EEnter Memory Tide')
}

test('connects Receiver to Memory Tide with jumping, ceilings, elevation, persistence, photography, and multi-world reset', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })

  await installDragMode(page)
  await seedResolvedReceiver(page)
  await page.goto('/')
  await enterWithDrag(page)
  await m08Shot(page, 'receiver-hero')

  // Verify jumping in Receiver cannot cross the north observation parapet.
  await forwardUntil(page, ({ x }) => x >= -2.9)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -1.0)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -0.2)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.4)
  const beforeJumpZ = (await readPose(page)).z
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await page.waitForTimeout(350)
  await page.keyboard.up('KeyW')
  expect((await readPose(page)).z).toBeGreaterThan(-4.85)
  expect(beforeJumpZ).toBeLessThan(-4.2)

  // Navigate through the already-open bulkhead to the flooded threshold portal.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.0)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.15)
  await aimAt(page, 3.25, 1.7, 8.4)
  await forwardUntil(page, ({ z }) => z >= 8.4)
  await aimAt(page, 3.25, 1.35, 10.12)
  await expect(page.locator('.prompt')).toHaveText('EEnter Memory Tide')
  await m08Shot(page, 'receiver-passage')
  await page.keyboard.press('KeyE')
  if (captureM08) {
    await page.locator('.transition-scrim').waitFor({ state: 'visible', timeout: 2000 }).catch(() => {})
    await m08Shot(page, 'transition')
  }

  // Verify arrival in World 01 Memory Tide at arrival elevation y = 0.36 (+ 1.70 eye = 2.06).
  await expect.poll(async () => (await readResourceState(page)).world).toBe('memory-tide')
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.06, 1)
  await m08Shot(page, 'memory-tide')

  // Walk south down 0.18 m stepwell stairs cleanly into open courtyard (before plinth minZ = -0.9).
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -2.5)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)

  // Verify sheer 0.42 m east terrace blocks walking alone, then jump cleanly onto it.
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 4.0)
  expect((await readPose(page)).x).toBeLessThanOrEqual(4.15)
  expect((await readPose(page)).y).toBeCloseTo(1.7, 1)

  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await expect.poll(async () => (await readPose(page)).y, { timeout: 3000 }).toBeGreaterThan(2.05)
  await m08Shot(page, 'memory-tide-jump')
  await page.keyboard.up('KeyW')
  await expect.poll(async () => (await readPose(page)).x).toBeGreaterThan(4.45)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.12, 1)

  // Return west while keeping x >= 1.9 clear of the plinth, align to z >= 0.2, then jump onto central plinth.
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 2.6)
  expect((await readPose(page)).y).toBeCloseTo(1.7, 1)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 0.2)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 1.85)
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await expect.poll(async () => (await readPose(page)).x).toBeLessThan(1.3)
  await page.keyboard.up('KeyW')
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.1, 1)
  await aimAt(page, 0, 0.62, 0.5)
  await expect(page.locator('.prompt')).toHaveText('ECarved Stepwell Plinth')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('Warm sandstone steps descending into shallow water.')

  // Test low west colonnade ceiling beam (bottomY = 2.08 -> max eye Y <= 1.99 on jump).
  await aimAt(page, -6.2, 1.7, 0)
  await forwardUntil(page, ({ x }) => x <= -5.8)
  await page.keyboard.press('Space')
  let maxEyeYUnderBeam = 0
  for (let i = 0; i < 8; i++) {
    maxEyeYUnderBeam = Math.max(maxEyeYUnderBeam, (await readPose(page)).y)
    await page.waitForTimeout(45)
  }
  expect(maxEyeYUnderBeam).toBeLessThanOrEqual(2.01)

  // Move out into the open courtyard, then test Photography Mode and unobstructed Space jump on exit.
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -3.0)
  await page.keyboard.press('KeyP')
  const photoBar = page.getByRole('region', { name: 'Photography mode' })
  await expect(photoBar).toContainText('MEMORY TIDE')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    photoBar.getByRole('button', { name: 'Capture photo' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^the-lost-signal-memory-tide-\d{8}-\d{6}\.png$/)
  await photoBar.getByRole('button', { name: 'Exit photography' }).click()
  await page.keyboard.press('Space')
  await expect.poll(async () => (await readPose(page)).y).toBeGreaterThan(1.85)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)

  // Reload directly inside Memory Tide and verify world + World 00/01 archive persistence.
  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('WORLD 01 / MEMORY TIDE')).toBeVisible()
  await expect(page.locator('.archive-transmission')).toHaveCount(2)
  await expect(page.getByText('Sandstone plinth logged beside still water.')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await enterWithDrag(page)
  expect((await readResourceState(page)).world).toBe('memory-tide')

  // Return via North Threshold Portal to Receiver passage-return spawn.
  await aimAt(page, 0, 2.06, -9.0)
  await forwardUntil(page, ({ z }) => z <= -8.4)
  await aimAt(page, 0, 1.38, -10.12)
  await expect(page.locator('.prompt')).toHaveText('EReturn to The Receiver')
  await m08Shot(page, 'return-portal')
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await readResourceState(page)).world).toBe('receiver')
  const returnPose = await readPose(page)
  expect(returnPose.x).toBeCloseTo(3.25, 1)
  expect(returnPose.z).toBeCloseTo(8.6, 1)
  expect(returnPose.y).toBeCloseTo(1.7, 1)
  await m08Shot(page, 'receiver-returned')

  // Travel back once more, then Reset Progress from Settings inside Memory Tide -> restores World 00 entry.
  await aimAt(page, 3.25, 1.35, 10.12)
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await readResourceState(page)).world).toBe('memory-tide')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Reset Progress' }).click()
  await page.getByRole('button', { name: 'Confirm progress reset' }).click()
  for (const key of [TRANSMISSION_KEY, ANOMALY_KEY, ARTIFACT_KEY, PROGRESS_KEY]) {
    expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull()
  }
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  expect((await readResourceState(page)).world).toBe('receiver')
  expect(errors).toEqual([])
})

test('handles failed and interrupted lazy world transitions without corrupting state', async ({ page }) => {
  await installDragMode(page)
  await seedResolvedReceiver(page)
  await page.goto('/')
  await enterWithDrag(page)
  await navigateToReceiverPortal(page)

  // Block lazy chunk load for Memory Tide -> inspect failure recovery UI.
  let failRoute = true
  await page.route('**/assets/world-*.js', (route) => {
    if (failRoute) return route.abort('failed')
    return route.continue()
  })
  await page.keyboard.press('KeyE')
  const errorAlert = page.getByRole('alert')
  await expect(errorAlert).toBeVisible()
  await expect(errorAlert).toContainText('Threshold unreachable')

  // Unblock and retry -> succeeds cleanly.
  failRoute = false
  await errorAlert.getByRole('button', { name: 'Retry transition' }).click()
  await expect.poll(async () => (await readResourceState(page)).world).toBe('memory-tide')

  // Now test interrupting return transition via Escape mid-load -> pauses cleanly in active world.
  await page.route('**/assets/world-*.js', async (route) => {
    await new Promise((r) => setTimeout(r, 900))
    await route.continue()
  })
  await aimAt(page, 0, 1.38, -10.12)
  await expect(page.locator('.prompt')).toHaveText('EReturn to The Receiver')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'The Receiver' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').currentWorldId, PROGRESS_KEY)).toBe('memory-tide')
})

test('supports mobile touch jump button, reduced motion transitions, and avoids stray HTML button jumps', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await seedResolvedReceiver(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    const jumpBtn = page.getByRole('button', { name: 'Jump' })
    await expect(jumpBtn).toBeVisible()
    await m08Shot(page, 'mobile-jump')
    await jumpBtn.dispatchEvent('pointerdown', { pointerId: 1, button: 0 })
    await expect.poll(async () => (await readPose(page)).y).toBeGreaterThan(1.85)
    await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)

    // Focusing an HTML HUD control and pressing Space should not jump in 3D space.
    await page.getByRole('button', { name: 'Pause', exact: true }).focus()
    const yBeforeSpace = (await readPose(page)).y
    await page.keyboard.press('Space')
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).tap()
    expect((await readPose(page)).y).toBe(yBeforeSpace)
  } finally {
    await context.close()
  }
})

test('measures 10 repeated Receiver <-> Memory Tide transition cycles for GPU, heap, and audio stability', async ({ page }) => {
  test.skip(process.env.MULTI_WORLD_CYCLES !== '1' && process.env.RECEIVER_BENCHMARK !== '1')
  test.setTimeout(240_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })

  await installDragMode(page)
  await seedResolvedReceiver(page)
  await page.addInitScript(() => {
    const audit = { created: 0, closed: 0 }
    Object.assign(window, { multiWorldAudioAudit: audit })
    const Native = window.AudioContext
    window.AudioContext = class extends Native {
      constructor() { super(); audit.created++ }
      override async close() { await super.close(); audit.closed++ }
    }
  })

  await page.goto('/')
  await enterWithDrag(page)

  // Enable station audio so lifecycle crosses all 10 world cycles cleanly without duplicate AudioContexts.
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Station ambience and interaction sounds' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()

  await navigateToReceiverPortal(page)

  const cycles: Array<{
    cycle: number
    toMemoryTideMs: number
    toReceiverMs: number
    memoryTideResources: Awaited<ReturnType<typeof readResourceState>>
    receiverResources: Awaited<ReturnType<typeof readResourceState>>
  }> = []

  for (let cycle = 1; cycle <= 10; cycle++) {
    await aimAt(page, 3.25, 1.35, 10.12)
    await expect(page.locator('.prompt')).toHaveText('EEnter Memory Tide')
    const t0 = Date.now()
    await page.keyboard.press('KeyE')
    await expect.poll(async () => (await readResourceState(page)).world).toBe('memory-tide')
    const toMemoryTideMs = Date.now() - t0
    await page.waitForTimeout(320)
    const memoryTideResources = await readResourceState(page)

    await aimAt(page, 0, 1.38, -10.12)
    await expect(page.locator('.prompt')).toHaveText('EReturn to The Receiver')
    const t1 = Date.now()
    await page.keyboard.press('KeyE')
    await expect.poll(async () => (await readResourceState(page)).world).toBe('receiver')
    const toReceiverMs = Date.now() - t1
    await page.waitForTimeout(320)
    const receiverResources = await readResourceState(page)

    cycles.push({ cycle, toMemoryTideMs, toReceiverMs, memoryTideResources, receiverResources })
  }

  // Stabilized GPU geometry/texture counts across cycles 2..10 must show zero unbounded growth.
  const settledReceiverGeoms = cycles.slice(1).map((c) => c.receiverResources.geometries)
  const settledReceiverTextures = cycles.slice(1).map((c) => c.receiverResources.textures)
  const settledMemoryGeoms = cycles.slice(1).map((c) => c.memoryTideResources.geometries)
  const settledMemoryTextures = cycles.slice(1).map((c) => c.memoryTideResources.textures)
  expect(Math.max(...settledReceiverGeoms) - Math.min(...settledReceiverGeoms)).toBeLessThanOrEqual(2)
  expect(Math.max(...settledReceiverTextures) - Math.min(...settledReceiverTextures)).toBeLessThanOrEqual(2)
  expect(Math.max(...settledMemoryGeoms) - Math.min(...settledMemoryGeoms)).toBeLessThanOrEqual(2)
  expect(Math.max(...settledMemoryTextures) - Math.min(...settledMemoryTextures)).toBeLessThanOrEqual(2)

  // Every transition cleanly closes the previous world's AudioContext, leaving strictly 1 active graph.
  const audioAudit = await page.evaluate(() => Reflect.get(window, 'multiWorldAudioAudit')) as { created: number; closed: number }
  expect(audioAudit.created - audioAudit.closed).toBe(1)
  expect(audioAudit.closed).toBe(20)
  expect(errors).toEqual([])

  await mkdir('docs/screenshots/milestone-08', { recursive: true })
  await writeFile('docs/screenshots/milestone-08/transition-cycles.json', JSON.stringify({
    cycles,
    audioAudit,
  }, null, 2) + '\n')
})
