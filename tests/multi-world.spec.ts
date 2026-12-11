import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { ARTIFACT_KEY } from '../src/game/artifacts/discoveries'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { SETTINGS_KEY } from '../src/game/state/settings'
import { aim, aimAt, enterWithDrag, forwardUntil, installDragMode, readPose } from './receiver-controls'

const m09CaptureDir = 'docs/screenshots/milestone-09'
const captureTransitions = process.env.M09_TRANSITIONS === '1'

async function shotIfRequested(page: Page, name: string) {
  if (!captureTransitions) return
  await mkdir(m09CaptureDir, { recursive: true })
  await page.screenshot({ path: `${m09CaptureDir}/${name}.png` })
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

async function seedResolvedReceiver(page: Page, quality: 'low' | 'standard' | 'high' = 'low') {
  await page.addInitScript(([settingsKey, txKey, anomalyKey, q]) => {
    if (sessionStorage.getItem('m09-seeded')) return
    sessionStorage.setItem('m09-seeded', '1')
    localStorage.setItem(settingsKey, JSON.stringify({ debug: true, quality: q }))
    localStorage.setItem(txKey, JSON.stringify(['001']))
    localStorage.setItem(anomalyKey, JSON.stringify({ 'anomaly-001': 'resolved' }))
  }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY, quality])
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

async function walkToReturnPortal(page: Page) {
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -20.2)
  await aimAt(page, 0, 2.75, -22.25)
  await expect(page.locator('.prompt')).toHaveText('EReturn to The Receiver')
}

test('connects Receiver to Memory Tide M09 with full route, boat ripples, gathering archive, ceiling clamp, photography, and reset', async ({ page }) => {
  test.setTimeout(240_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })

  await installDragMode(page)
  await seedResolvedReceiver(page)
  await page.goto('/')
  await enterWithDrag(page)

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
  await page.keyboard.press('KeyE')
  await shotIfRequested(page, 'transition')

  // Verify arrival in World 01 Memory Tide at arrival elevation y = 1.44 (+ 1.70 eye = 3.14).
  await expect.poll(async () => (await readResourceState(page)).world).toBe('memory-tide')
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(3.14, 1)

  // Walk South into open colonnade aisle (z ~ -16.6), West to NW boat stair (x ~ -8.0), and down 0.18 m steps without jumping.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -16.8)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -7.8)
  await aimAt(page, -8.3, 1.7, -9.6)
  await forwardUntil(page, ({ z }) => z >= -9.6)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)

  // Release the folded Paper Boat beside the NW bay -> triggers wake & saves discovery.
  await aimAt(page, -9.2, 0.25, -8.2)
  await expect(page.locator('.prompt')).toHaveText('ERelease Paper Boat')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('shallow current')
  await expect(page.locator('.prompt')).toHaveText('EPaper Boat')

  // Verify optional 0.40 m sheer stone plinth [-12.0, 0.40, -2.5] blocks walking alone, then jump cleanly onto it.
  await aimAt(page, -10.4, 1.7, -2.5)
  await forwardUntil(page, ({ z }) => z >= -3.0)
  await aimAt(page, -12.0, 1.7, -2.5)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(650)
  await page.keyboard.up('KeyW')
  expect((await readPose(page)).x).toBeGreaterThanOrEqual(-11.2)
  expect((await readPose(page)).y).toBeCloseTo(1.7, 1)

  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await page.waitForTimeout(550)
  await page.keyboard.up('KeyW')
  expect((await readPose(page)).x).toBeLessThan(-11.45)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.1, 1)

  // Step back east into basin, align z ~ 0, ascend West ghat stair to West colonnade y = 1.08 -> test ceiling lintel bottomY = 3.18.
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -10.6)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -0.4)
  await aimAt(page, -16.4, 2.78, 0)
  await forwardUntil(page, ({ x }) => x <= -16.4)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.78, 1)

  await page.keyboard.press('Space')
  let maxEyeYUnderBeam = 0
  for (let i = 0; i < 8; i++) {
    maxEyeYUnderBeam = Math.max(maxEyeYUnderBeam, (await readPose(page)).y)
    await page.waitForTimeout(45)
  }
  expect(maxEyeYUnderBeam).toBeLessThanOrEqual(3.11)

  // Cross West stepping stones -> Pavilion 1F center nave (x ~ 0, z ~ 0) -> South stair foot -> interior 1F->2F stairs -> East Colonnade Gathering Bench.
  await aimAt(page, 0, 2.42, 0)
  await forwardUntil(page, ({ x }) => x >= -0.35)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.42, 1)
  await aimAt(page, 0, 2.42, 3.5)
  await forwardUntil(page, ({ z }) => z >= 3.25)
  await aimAt(page, 2.8, 2.42, 3.45)
  await forwardUntil(page, ({ x }) => x >= 2.15)
  // Center cleanly in stair entry [2.55..3.02] accounting for 250ms debug HUD cadence
  for (let attempt = 0; attempt < 4; attempt++) {
    const pose = await readPose(page)
    if (pose.x >= 2.55 && pose.x <= 3.02) break
    await aimAt(page, 2.8, 2.42, 3.45)
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(140)
    await page.keyboard.up('KeyW')
    await page.waitForTimeout(280)
  }
  // Climb interior 1F -> 2F stairs along exact centerline X = 2.80 without jumping!
  await aimAt(page, 2.8, 5.3, -3.5)
  await forwardUntil(page, ({ z }) => z <= -3.3)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(5.3, 1)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 3.6)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.42, 1)

  // Exit Pavilion cleanly down South stair ([0, 3.6] -> [0, 7.2]) -> open East basin ([9.0, 7.2] -> [9.0, 0]) -> East ghat stair -> Gathering Bench.
  await aimAt(page, 0, 2.42, 3.6)
  await forwardUntil(page, ({ x }) => x <= 0.35)
  await aimAt(page, 0, 1.7, 7.2)
  await forwardUntil(page, ({ z }) => z >= 7.0)
  await aimAt(page, 9.0, 1.7, 7.0)
  await forwardUntil(page, ({ x }) => x >= 8.8)
  await aimAt(page, 9.0, 1.7, 0)
  await forwardUntil(page, ({ z }) => z <= 0.35)
  await aimAt(page, 16.4, 2.78, 0)
  await forwardUntil(page, ({ x }) => x >= 16.4)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.78, 1)
  await aimAt(page, 17.5, 1.68, -0.55)
  await expect(page.locator('.prompt')).toHaveText('EGathering Bench')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('Warm stone after afternoon rain.')

  // Approach the arch within inspection range. Leave room for the 250 ms pose report cadence before the walk-through zone.
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 18.0)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 0.25)
  await aimAt(page, 0, 2.75, 22.15)
  await forwardUntil(page, ({ z }) => z >= 19.95)
  await expect(page.getByTestId('diagnostics')).toHaveAttribute('data-world', 'memory-tide')
  await aimAt(page, 0, 2.75, 22.15)
  await expect(page.locator('.prompt')).toHaveText('EEnter Cold Storage')

  // Test Photography Mode in open courtyard & unobstructed Space jump afterward.
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= 17.5)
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
  await expect.poll(async () => (await readPose(page)).y).toBeGreaterThan(3.25)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(3.14, 1)

  // Reload directly inside Memory Tide and verify World 00/01 Archive persistence.
  await page.reload()
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.getByText('WORLD 01 / MEMORY TIDE')).toBeVisible()
  await expect(page.locator('.archive-transmission')).toHaveCount(2)
  await expect(page.getByText(/Paper boat launched across the basin/i)).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await enterWithDrag(page)
  expect((await readResourceState(page)).world).toBe('memory-tide')

  // Walk North along central Pavilion axis -> Return Portal -> Receiver passage-return spawn.
  await aimAt(page, 0, 2.5, 10.5)
  await forwardUntil(page, ({ z }) => z <= 10.2)
  await aimAt(page, 0, 2.5, 0)
  await forwardUntil(page, ({ z }) => z <= 0)
  await aimAt(page, 0, 2.5, -10.2)
  await forwardUntil(page, ({ z }) => z <= -10.2)
  await walkToReturnPortal(page)
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await readResourceState(page)).world).toBe('receiver')
  const returnPose = await readPose(page)
  expect(returnPose.x).toBeCloseTo(3.25, 1)
  expect(returnPose.z).toBeCloseTo(8.6, 1)
  expect(returnPose.y).toBeCloseTo(1.7, 1)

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
  await expect(page.getByTestId('diagnostics')).toHaveAttribute('data-world', 'receiver')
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
  await page.unroute('**/assets/world-*.js')

  // Reload directly in Memory Tide so Receiver's lazy chunk & decoded textures are cold, then verify slow-load Escape interruption.
  await page.reload()
  await enterWithDrag(page)
  await walkToReturnPortal(page)
  await page.route('**/assets/world-*.js', async (route) => {
    await new Promise((r) => setTimeout(r, 1100))
    await route.continue()
  })
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'The Receiver' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').currentWorldId, PROGRESS_KEY)).toBe('memory-tide')
})

test('supports mobile touch jump button, narrow diagnostics clearance, reduced motion, and avoids stray HTML button jumps', async ({ browser }) => {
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

    // Ensure narrow mobile diagnostics bar never overlaps top-right Pause button
    const diagBox = await page.getByTestId('diagnostics').boundingBox()
    const pauseBox = await page.getByRole('button', { name: 'Pause', exact: true }).boundingBox()
    expect(diagBox).not.toBeNull()
    expect(pauseBox).not.toBeNull()
    expect(diagBox!.x + diagBox!.width).toBeLessThan(pauseBox!.x)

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
  test.skip(process.env.MULTI_WORLD_CYCLES !== '1' && process.env.RECEIVER_BENCHMARK !== '1' && process.env.MEMORY_TIDE_BENCHMARK !== '1')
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

    await walkToReturnPortal(page)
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

  const evidenceDir = process.env.MEMORY_TIDE_EVIDENCE_DIR ?? 'docs/screenshots/milestone-09'
  await mkdir(evidenceDir, { recursive: true })
  await writeFile(`${evidenceDir}/transition-cycles.json`, JSON.stringify({
    cycles,
    audioAudit,
  }, null, 2) + '\n')
})

test('crosses Receiver and Memory Tide thresholds continuously via walkZone with atmospheric veil and accessible KeyE preserved', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })

  await installDragMode(page, 'standard')
  await seedResolvedReceiver(page, 'standard')
  await page.goto('/')
  await enterWithDrag(page)

  // Accessible KeyE prompt remains intact right before the walkZone threshold (z ~ 8.4)
  await navigateToReceiverPortal(page)

  // Step forward continuously past z >= 9.55 WITHOUT pressing KeyE -> atmospheric warm-emergence transition
  await page.keyboard.down('KeyW')
  try {
    await page.locator('[data-testid="diagnostics"][data-world="memory-tide"]').waitFor({ state: 'visible', timeout: 8000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect(page.locator('.transition-card')).toHaveCount(0)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(3.14, 1)

  // Turn North and walk directly through the concrete return vestibule (z <= -21.70) WITHOUT pressing KeyE
  await walkToReturnPortal(page)
  await page.keyboard.down('KeyW')
  try {
    await page.locator('[data-testid="diagnostics"][data-world="receiver"]').waitFor({ state: 'visible', timeout: 8000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect(page.locator('.transition-card')).toHaveCount(0)
  const returnPose = await readPose(page)
  expect(returnPose.x).toBeCloseTo(3.25, 1)
  expect(returnPose.z).toBeCloseTo(8.6, 1)

  // Walk South once more across the threshold to confirm walkThresholdLock resets cleanly
  await aimAt(page, 3.25, 1.35, 10.12)
  await page.keyboard.down('KeyW')
  try {
    await page.locator('[data-testid="diagnostics"][data-world="memory-tide"]').waitFor({ state: 'visible', timeout: 8000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  expect(errors).toEqual([])
})

test('validates central pavilion staircase ascent/descent, 2F guardrails, underside ceiling clamp, and pillar bounds on desktop and touch', async ({ browser }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })

    await page.addInitScript(([settingsKey, txKey, anomalyKey, progressKey]) => {
      Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
      localStorage.setItem(settingsKey, JSON.stringify({ debug: true, quality: 'low' }))
      localStorage.setItem(txKey, JSON.stringify(['001']))
      localStorage.setItem(anomalyKey, JSON.stringify({ 'anomaly-001': 'resolved' }))
      localStorage.setItem(progressKey, JSON.stringify({
        version: 1,
        currentWorldId: 'memory-tide',
        currentSpawnId: 'arrival',
        unlockedWorlds: ['receiver', 'memory-tide'],
        worldDiscoveries: {},
        returnSpawns: { receiver: 'passage-return' },
      }))
    }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY, PROGRESS_KEY])

    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await expect(page.getByTestId('diagnostics')).toBeVisible()

    // Verify mobile diagnostics clears both Photo and Pause buttons in Memory Tide
    const diagBox = await page.getByTestId('diagnostics').boundingBox()
    const photoBox = await page.getByRole('button', { name: 'Photo', exact: true }).boundingBox()
    expect(diagBox).not.toBeNull()
    expect(photoBox).not.toBeNull()
    expect(diagBox!.x + diagBox!.width).toBeLessThan(photoBox!.x)

    // Touch-walk from arrival south down the north central ghats & stepping stones onto Pavilion 1F, then climb 2F stairs via thumbstick!
    const stick = (await page.locator('.move-stick').boundingBox())!
    const view = (await page.locator('.drag-look').boundingBox())!
    const cdp = await context.newCDPSession(page)
    let touchId = 10
    const holdStickForward = async (condition: (pose: Awaited<ReturnType<typeof readPose>>) => boolean, timeout = 20_000) => {
      const id = ++touchId
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: stick.x + stick.width / 2, y: stick.y + 10, id }],
      })
      try {
        await expect.poll(async () => condition(await readPose(page)), { timeout, intervals: [50, 80] }).toBe(true)
      } catch (err) {
        throw new Error(`${(err as Error).message}\nLast pose: ${JSON.stringify(await readPose(page))}`)
      } finally {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await page.waitForTimeout(260)
      }
    }
    const touchAim = async (yaw: number) => {
      const cx = Math.round(view.width * 0.5)
      const cy = Math.round(view.height * 0.4)
      for (let attempt = 0; attempt < 12; attempt++) {
        const pose = await readPose(page)
        const angle = pose.yaw - yaw
        const diff = Math.atan2(Math.sin(angle), Math.cos(angle))
        if (Math.abs(diff) < 0.03) break
        const dx = diff / (0.0024 * 1.55)
        const step = Math.round(Math.max(-130, Math.min(130, dx)))
        const id = ++touchId
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id }] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + step, y: cy, id }] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await page.waitForTimeout(280)
      }
      await expect.poll(async () => {
        const current = (await readPose(page)).yaw - yaw
        return Math.abs(Math.atan2(Math.sin(current), Math.cos(current)))
      }, { timeout: 5000 }).toBeLessThan(0.08)
    }

    const alignRange = async (axis: 'x' | 'z', min: number, max: number) => {
      for (let attempt = 0; attempt < 8; attempt++) {
        const pose = await readPose(page)
        const val = pose[axis]
        if (val >= min && val <= max) break
        const yaw = axis === 'x'
          ? (val < min ? -Math.PI / 2 : Math.PI / 2)
          : (val < min ? Math.PI : 0)
        await touchAim(yaw)
        const id = ++touchId
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: stick.x + stick.width / 2, y: stick.y + 10, id }],
        })
        await page.waitForTimeout(140)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await page.waitForTimeout(260)
      }
    }

    await touchAim(Math.PI)
    await holdStickForward(({ z }) => z >= 2.2)
    await alignRange('z', 2.9, 3.5)
    await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.42, 1)

    // Turn east along south 1F aisle (midway between stair foot Z = 2.87 and pillar Z = 3.60) to align with X = 2.80
    await touchAim(-Math.PI / 2)
    await holdStickForward(({ x }) => x >= 2.2)
    await alignRange('x', 2.55, 3.02)
    await touchAim(0)
    // Verify touch climb all the way to 2F (eye Y = 5.30 -> floor 3.60)
    await holdStickForward(({ z }) => z <= -2.85)
    await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(5.3, 1)
    await alignRange('z', -3.45, -2.9)

    // Verify 2F South U-turn guardrail prevents walking off into the stairwell via wide West gallery
    await touchAim(Math.PI / 2)
    await holdStickForward(({ x }) => x <= 1.1)
    await touchAim(Math.PI)
    await holdStickForward(({ z }) => z >= 2.3)
    await alignRange('z', 3.05, 3.45)
    await touchAim(-Math.PI / 2)
    await holdStickForward(({ x }) => x >= 2.3)
    await alignRange('x', 2.55, 3.02)
    await touchAim(0)
    const guardrailTouchId = ++touchId
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: stick.x + stick.width / 2, y: stick.y + 10, id: guardrailTouchId }],
    })
    await page.waitForTimeout(650)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(260)
    const guardrailPose = await readPose(page)
    expect(guardrailPose.z).toBeGreaterThanOrEqual(2.95)
    expect(guardrailPose.y).toBeCloseTo(5.3, 1)

    // Return around West gallery to North stairwell entrance & descend smoothly down to 1F south hall
    await touchAim(Math.PI / 2)
    await holdStickForward(({ x }) => x <= 1.1)
    await touchAim(0)
    await holdStickForward(({ z }) => z <= -2.3)
    await alignRange('z', -3.45, -2.9)
    await touchAim(-Math.PI / 2)
    await holdStickForward(({ x }) => x >= 2.2)
    await alignRange('x', 2.55, 3.02)
    await touchAim(Math.PI)
    await holdStickForward(({ z }) => z >= 3.0)
    await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(2.42, 1)

    // Step under 2F South deck lip (Z >= 2.40, footprint maxZ >= 2.67 > 2.60) & test touch jump clamps cleanly at 3.28 underside (eye <= 3.18)
    await touchAim(0)
    await holdStickForward(({ z }) => z <= 2.72)
    if ((await readPose(page)).z < 2.4) {
      await touchAim(Math.PI)
      await holdStickForward(({ z }) => z >= 2.4)
    }
    await expect.poll(async () => (await readPose(page)).z).toBeGreaterThanOrEqual(2.38)
    await page.getByRole('button', { name: 'Jump' }).dispatchEvent('pointerdown', { pointerId: 3, button: 0 })
    let maxEye = 0
    for (let i = 0; i < 8; i++) {
      maxEye = Math.max(maxEye, (await readPose(page)).y)
      await page.waitForTimeout(45)
    }
    expect(maxEye).toBeLessThanOrEqual(3.2)
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})

test('connects Memory Tide to Cold Storage M10 with restoration, 18-step stair traversal, seated overlook, photography, and 10-cycle stability', async ({ page }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })

  const quality = process.env.COLD_STORAGE_TEST_HIGH === '1' ? 'high' : 'low'
  await installDragMode(page, quality)
  await page.addInitScript(([settingsKey, txKey, anomalyKey, progressKey, q]) => {
    localStorage.setItem(settingsKey, JSON.stringify({ debug: true, quality: q }))
    if (!localStorage.getItem(txKey)) localStorage.setItem(txKey, JSON.stringify(['001']))
    if (!localStorage.getItem(anomalyKey)) localStorage.setItem(anomalyKey, JSON.stringify({ 'anomaly-001': 'resolved' }))
    if (!localStorage.getItem(progressKey)) {
      localStorage.setItem(progressKey, JSON.stringify({
        version: 1,
        currentWorldId: 'memory-tide',
        currentSpawnId: 'departure-return',
        unlockedWorlds: ['receiver', 'memory-tide'],
        worldDiscoveries: { 'memory-tide': ['boat-released', 'memory-courtyard-fragment'] },
        returnSpawns: { receiver: 'passage-return' },
      }))
    }
  }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY, PROGRESS_KEY, quality])

  await page.goto('/')
  await enterWithDrag(page)
  await expect(page.getByTestId('diagnostics')).toHaveAttribute('data-world', 'memory-tide')

  // Walk South through Cold Storage Threshold (z >= 21.45)
  await aimAt(page, 0, 2.75, 22.15)
  await page.keyboard.down('KeyW')
  try {
    await page.locator('[data-testid="diagnostics"][data-world="cold-storage"]').waitFor({ state: 'visible', timeout: 10_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(4.94, 1)

  // Restoration Workstation interaction in Room 02
  await aimAt(page, -13.7, 4.2, -2.6)
  await forwardUntil(page, ({ x }) => x >= -15.0)
  await aimAt(page, -13.7, 4.2, -2.7)
  await expect(page.locator('.prompt')).toContainText('Inspect Frozen Reel')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.prompt')).toContainText('Start Restoration Deck')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.prompt')).toContainText('Restoration in Progress')
  const hasRestored = () => page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    return Boolean(save.worldDiscoveries?.['cold-storage']?.includes('cold-restoration-bench'))
  }, PROGRESS_KEY)
  expect(await hasRestored()).toBe(false)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('.prompt')).toContainText('Inspect Frozen Reel')
  expect(await hasRestored()).toBe(false)
  await page.keyboard.press('KeyE')
  await expect(page.locator('.prompt')).toContainText('Start Restoration Deck')
  await page.keyboard.press('KeyE')
  await expect(page.locator('.notice')).toContainText('Take 04 is saved', { timeout: 10000 })
  expect(await hasRestored()).toBe(true)

  // Walk onto Terrace -> South Rail boundary check -> East onto 18-step Exterior Staircase -> Lower Overlook
  await aimAt(page, -10.8, 4.8, 0.7)
  await forwardUntil(page, ({ x }) => x >= -10.6)
  await aimAt(page, -6.0, 4.8, 3.6)
  await forwardUntil(page, ({ x }) => x >= -6.2)
  await aimAt(page, 5.4, 4.8, 2.4)
  await forwardUntil(page, ({ x }) => x >= 5.1)
  await aimAt(page, 5.4, 1.5, 11.2)
  await forwardUntil(page, ({ z }) => z >= 13.5)
  await expect.poll(async () => (await readPose(page)).y).toBeCloseTo(1.7, 1)

  // Sit on Observation Bench -> verify seated overlook HUD & Stand up via KeyE
  await aimAt(page, 5.9, 1.4, 15.2)
  await forwardUntil(page, ({ z }) => z >= 15.0)
  await aimAt(page, 5.9, 0.7, 16.5)
  await expect(page.locator('.prompt')).toContainText('Sit on Observation Bench')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('region', { name: 'Observation bench' })).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('region', { name: 'Observation bench' })).toHaveCount(0)

  // Take local photograph in Cold Storage
  await page.keyboard.press('KeyP')
  await expect(page.getByRole('region', { name: 'Photography mode' })).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Capture photo' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^the-lost-signal-cold-storage-/)
  await page.keyboard.press('KeyP')

  // Reload and verify Cold Storage progress & discoveries persist
  await page.reload()
  await enterWithDrag(page)
  await expect(page.getByTestId('diagnostics')).toHaveAttribute('data-world', 'cold-storage')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Read the archive' }).click()
  await expect(page.locator('.archive')).toContainText('World 02 · Cold Storage')
  await expect(page.locator('.archive')).toContainText('Restoration bench active')
  await expect(page.getByRole('heading', { name: 'Recovered reel · take 04' })).toBeVisible()
  const recoveredAudio = page.locator('audio[aria-label="Play recovered reel Take 04"]')
  await expect(recoveredAudio).toHaveAttribute('preload', 'none')
  expect(await recoveredAudio.evaluate(async (element: HTMLAudioElement) => {
    await element.play()
    element.pause()
    return element.duration
  })).toBeCloseTo(10.85, 1)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()

  // 10 repeated Memory Tide <-> Cold Storage transition cycles via walkZone / Inspect
  const samples: { world: string; geometries: number; textures: number; transitionMs: number }[] = []
  const readCounts = async () => page.evaluate(() => {
    const el = document.querySelector('[data-testid="diagnostics"]')
    return {
      world: el?.getAttribute('data-world') ?? '',
      geometries: Number(el?.getAttribute('data-geometries') ?? 0),
      textures: Number(el?.getAttribute('data-textures') ?? 0),
    }
  })

  // Move to Return to Memory Tide portal at X = -20.1, Z = -1.1 via Reset Position -> arrival
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Reset Position' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()

  for (let cycle = 0; cycle < 10; cycle++) {
    await aimAt(page, -20.6, 4.4, -1.1)
    const toMemoryTide = Date.now()
    await page.keyboard.press('KeyE')
    await page.locator('[data-testid="diagnostics"][data-world="memory-tide"]').waitFor({ state: 'visible', timeout: 10_000 })
    const memoryTideMs = Date.now() - toMemoryTide
    await page.waitForTimeout(420)
    samples.push({ ...await readCounts(), transitionMs: memoryTideMs })

    await aimAt(page, 0, 2.75, 22.15)
    await forwardUntil(page, ({ z }) => z >= 20.0)
    const toColdStorage = Date.now()
    await page.keyboard.press('KeyE')
    await page.locator('[data-testid="diagnostics"][data-world="cold-storage"]').waitFor({ state: 'visible', timeout: 10_000 })
    const coldStorageMs = Date.now() - toColdStorage
    await page.waitForTimeout(420)
    samples.push({ ...await readCounts(), transitionMs: coldStorageMs })
  }

  const csSamples = samples.filter((s) => s.world === 'cold-storage')
  const mtSamples = samples.filter((s) => s.world === 'memory-tide')
  expect(csSamples.at(-1)!.geometries).toBeLessThanOrEqual(csSamples[0].geometries + 2)
  expect(mtSamples.at(-1)!.geometries).toBeLessThanOrEqual(mtSamples[0].geometries + 2)
  expect(csSamples.at(-1)!.textures).toBeLessThanOrEqual(csSamples[1].textures + 1)
  expect(mtSamples.at(-1)!.textures).toBeLessThanOrEqual(mtSamples[1].textures + 1)
  expect(errors).toEqual([])
  if (process.env.COLD_STORAGE_TEST_EVIDENCE) {
    await mkdir(process.env.COLD_STORAGE_TEST_EVIDENCE, { recursive: true })
    await writeFile(`${process.env.COLD_STORAGE_TEST_EVIDENCE}/transition-cycles-${quality}.json`,
      JSON.stringify({ quality, samples, errors }, null, 2) + '\n')
  }
})
