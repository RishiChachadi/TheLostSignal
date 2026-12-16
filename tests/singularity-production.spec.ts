import { expect, test, type Page } from '@playwright/test'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { aim, aimAt, enterWithDrag, installDragMode, readPose } from './receiver-controls'
import { followWalk, goTo, inspectTransit, reachObservatory } from './production-singularity-controls'
import { recordProductionSegment } from './production-singularity-film'
import { seatPoint, walk } from '../src/game/worlds/singularity/horizon'
import { openRooms } from '../src/game/worlds/singularity/labs'
import type { Quality } from '../src/game/state/settings'

const folder = process.env.SINGULARITY_PRODUCTION_EVIDENCE
const bench = process.env.SINGULARITY_PRODUCTION_BENCH
const production = process.env.ARTIFACT_PREVIEW !== '1'

async function capture(page: Page, name: string) {
  if (folder && !bench) {
    await mkdir(folder, { recursive: true })
    await page.screenshot({ path: folder + '/' + name + '.png', style: '.debug { visibility: hidden !important }' })
  }
}

async function seed(page: Page, quality: Quality, world = 'singularity') {
  await installDragMode(page, quality)
  await page.addInitScript(({ key, world }) => {
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, JSON.stringify({
      version: 1, currentWorldId: world, currentSpawnId: world === 'anomaly' ? 'dial-return' : 'arrival',
      unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage', 'anomaly', ...(world === 'anomaly' ? [] : ['singularity'])],
      worldDiscoveries: {}, returnSpawns: {},
    }))
  }, { key: PROGRESS_KEY, world })
}

async function visitLabs(page: Page, record: boolean) {
  await goTo(page, -3, -10, .4)
  for (const [index, room] of openRooms.entries()) {
    await goTo(page, -8.7, room.door, .33)
    await goTo(page, -16.5, room.door, .4)
    await goTo(page, [-22.9, -19.42, -19.4][index], [-9.5, -2.2, 8.9][index], .25)
    await aimAt(page, [-23, -21.2, -20.9][index], 1.04, [-11, -2.2, 8.9][index])
    await expect(page.locator('.prompt')).toContainText(room.label)
    await page.keyboard.press('KeyE')
    const panel = page.getByRole('dialog', { name: room.title })
    await panel.getByRole('button', { name: 'Quick demo' }).click()
    await capture(page, room.id)
    if (record) {
      const discovery = panel.getByRole('button', { name: 'Inspect anomalous record' })
      await discovery.click({ timeout: 15_000 })
      await expect(panel).toContainText('fictional observation')
    }
    await panel.getByRole('button', { name: 'Step away' }).click()
    await goTo(page, -16.0, room.door, .31)
    await goTo(page, -8.7, room.door, .39)
  }
}

async function activateAudio(page: Page) {
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Station ambience and interaction sounds').check()
  await page.getByLabel('Chapter ambience volume').fill('0.65')
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
}

async function installAudioTracker(page: Page) {
  await page.addInitScript(() => {
    const contexts: AudioContext[] = []
    let max = 0
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        contexts.push(this)
        max = Math.max(max, contexts.filter(ctx => ctx.state !== 'closed').length)
      }
    }
    Object.defineProperty(window, 'testContexts', { value: () => [max, contexts.filter(ctx => ctx.state !== 'closed').length] })
  })
}

const audioCounts = (page: Page) => page.evaluate(() => Reflect.get(window, 'testContexts')() as number[])
const diagnostics = (page: Page) => page.getByTestId('diagnostics')

test('revisits both dials and keeps one canvas and audio context through production transitions', async ({ page }) => {
  test.skip(!production)
  test.setTimeout(105_000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await seed(page, 'low', 'anomaly')
  await installAudioTracker(page)
  await page.goto('/')
  await enterWithDrag(page)
  await activateAudio(page)
  const cycles: Record<string, { geometries: string | null, textures: string | null }[]> = {
    singularity: [], anomaly: [],
  }
  const sampleResources = async (world: 'singularity' | 'anomaly') => {
    // The shared canvas publishes the preceding frame's counters and R3F
    // schedules GL context loss after unmount. Sample after both settle.
    await page.waitForTimeout(750)
    const hud = diagnostics(page)
    cycles[world].push({
      geometries: await hud.getAttribute('data-geometries'), textures: await hud.getAttribute('data-textures'),
    })
  }
  for (let i = 0; i < 3; i++) {
    await aim(page, -.01, .4)
    await goTo(page, .35, -500.88, .2)
    await aim(page, 0, .35)
    await expect(page.locator('.prompt')).toContainText('Cross into The Singularity')
    await page.keyboard.press('e')
    await expect(diagnostics(page)).toHaveAttribute('data-world', 'singularity', { timeout: 25_000 })
    await expect(page.locator('canvas')).toHaveCount(1)
    await expect.poll(() => audioCounts(page)).toEqual([1, 1])
    await sampleResources('singularity')
    await aimAt(page, -5.7, 1.53, 23.42)
    await expect(page.locator('.prompt')).toContainText('Return to The Anomaly')
    await page.keyboard.press('e')
    await expect(diagnostics(page)).toHaveAttribute('data-world', 'anomaly', { timeout: 20_000 })
    await expect.poll(() => audioCounts(page)).toEqual([1, 1])
    await expect(page.locator('canvas')).toHaveCount(1)
    await sampleResources('anomaly')
  }
  for (const visits of Object.values(cycles)) {
    expect(visits[2]).toEqual(visits[1])
    expect(Number(visits[2].geometries)).toBeGreaterThan(0)
    expect(Number(visits[2].textures)).toBeGreaterThan(0)
  }
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Station ambience and interaction sounds').uncheck()
  await expect.poll(() => audioCounts(page)).toEqual([1, 0])
  if (folder) {
    await mkdir(folder, { recursive: true })
    await writeFile(folder + '/transition-resources.json', JSON.stringify({
      cycles, audioContexts: await audioCounts(page), errors,
    }, null, 2) + '\n')
  }
  expect(errors).toEqual([])
})

test('runs the production laboratory, seat and hall route', async ({ page }) => {
  test.skip(!production || (Boolean(bench) && !['low', 'standard', 'high'].includes(bench ?? '')))
  test.setTimeout(580_000)
  const quality = bench as Quality | undefined ?? 'low'
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  if (quality === 'high') await page.setViewportSize({ width: 1920, height: 1080 })
  else if (bench) await page.setViewportSize({ width: 1280, height: 720 })
  await seed(page, quality)
  await page.goto('/')
  await enterWithDrag(page)
  await activateAudio(page)
  const renderer = await page.locator('canvas').evaluate(canvas => {
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2')!
    const ext = gl.getExtension('WEBGL_debug_renderer_info')!
    return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) as string
  })
  if (bench) {
    expect(renderer).toMatch(/Intel/)
    await page.evaluate(() => {
      const samples: number[] = []
      let previous: number | undefined
      let handle = 0
      const start = performance.now()
      function tick(now: number) {
        if (previous !== undefined) samples.push(now - previous)
        previous = now
        handle = requestAnimationFrame(tick)
      }
      handle = requestAnimationFrame(tick)
      Reflect.set(window, 'finishBenchmark', () => {
        cancelAnimationFrame(handle)
        const ms = performance.now() - start
        samples.sort((a, b) => a - b)
        const p = (fraction: number) => +samples[Math.floor((samples.length - 1) * fraction)].toFixed(2)
        return { ms, frames: samples.length, fps: +(samples.length * 1000 / ms).toFixed(2), median: p(.50), p95: p(.95), p99: p(.99) }
      })
    })
  }
  const start = Date.now()
  const views: Record<string, string> = {}
  await reachObservatory(page)
  await visitLabs(page, !bench)
  await goTo(page, -3, 5.6, .36)
  await goTo(page, -3, -3.9, .35)
  await goTo(page, 8.4, -3.9, .35)
  await goTo(page, 16.4, -3.9, .40)
  await followWalk(page, false, async station => {
    if (station === 30) {
      await aimAt(page, 1.2, 7.4, -5)
      views.observatory = await diagnostics(page).innerText()
    }
    if (station === 84) {
      const [x, , z] = walk(84, -1.22)
      await goTo(page, x, z, .25)
      await aimAt(page, seatPoint[0], .53, seatPoint[2])
      await expect(page.locator('.prompt')).toContainText('meridian bench')
      await page.keyboard.press('e')
      await expect(page.getByRole('button', { name: 'Stand up' })).toBeVisible()
      if (!bench) {
        await page.getByRole('button', { name: 'Photo', exact: true }).click()
        const photo = page.waitForEvent('download')
        await page.getByRole('button', { name: 'Capture photo' }).click()
        expect((await photo).suggestedFilename()).toMatch(/the-lost-signal-singularity/)
        await page.getByRole('button', { name: 'Exit photography' }).click()
      }
      await page.getByRole('button', { name: 'Stand up' }).click()
      // Seated look does not publish a walking pose. Wait for its first
      // diagnostics update before computing the next relative mouse drag.
      const seatedYaw = Math.atan2(seatPoint[0] - 9, seatPoint[2] + 147)
      await expect.poll(async () => Math.abs((await readPose(page)).yaw - seatedYaw)).toBeLessThan(.02)
      await aimAt(page, 9, 29, -147)
      views.disk = await diagnostics(page).innerText()
    }
  })
  await inspectTransit(page)
  await page.getByRole('button', { name: 'Begin the last experiment' }).click()
  await expect(page.getByRole('dialog')).toContainText('Step away to keep exploring')
  await page.getByRole('button', { name: 'Step away' }).click()
  await aimAt(page, 15, 6.51, -47.9)
  views.hall = await diagnostics(page).innerText()
  if (bench) {
    await goTo(page, 47, -47.9)
    await goTo(page, 54, -47.9)
    await followWalk(page, true)
    if (quality === 'low') {
      await goTo(page, 18, -3.9)
      await followWalk(page, false)
      if (Date.now() - start < 300_000) await page.waitForTimeout(300_000 - (Date.now() - start))
    }
    const metrics = await page.evaluate(() => Reflect.get(window, 'finishBenchmark')())
    const dir = folder ?? 'docs/screenshots/milestone-12.4'
    await mkdir(dir, { recursive: true })
    const file = dir + '/' + quality + '-native.json'
    await writeFile(file + '.tmp', JSON.stringify({ quality, renderer, browser: page.context().browser()?.version(), metrics, views, errors }, null, 2) + '\n')
    await rename(file + '.tmp', file)
    console.log(quality, metrics)
    if (quality === 'low') expect(metrics.fps).toBeGreaterThanOrEqual(50)
  } else {
    await page.reload()
    await page.getByRole('button', { name: 'Read the archive' }).click()
    await expect(page.getByText('Fictional anomaly', { exact: true })).toHaveCount(3)
  }
  expect(errors).toEqual([])
})

test.describe('production touch', () => {
  test.use({ viewport: { width: 412, height: 775 }, hasTouch: true, isMobile: true })
  test('uses touch look and Inspect to return through the sheltered dial', async ({ page }) => {
    test.skip(!production)
    await seed(page, 'low')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Enter Signal' }).tap()
    await expect(diagnostics(page)).toHaveAttribute('data-world', 'singularity')
    const cdp = await page.context().newCDPSession(page)
    try {
      // Turn 180 degrees at the arrival point with three touch swipes.
      for (let swipe = 0; swipe < 3; swipe++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 55, y: 310 }] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 337, y: 310 }] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await expect(page.locator('.prompt')).toContainText('Return to The Anomaly')
      await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
      await expect(diagnostics(page)).toHaveAttribute('data-world', 'anomaly', { timeout: 25_000 })
      await expect(page.locator('canvas')).toHaveCount(1)
    } finally {
      await cdp.detach()
    }
  })
})

test('records the production dial crossing and walk to transit readiness', async ({ page }) => {
  const destination = process.env.SINGULARITY_PRODUCTION_FILM
  test.skip(!production || !destination, 'Opt-in production recording')
  test.setTimeout(170_000)
  await seed(page, 'low', 'anomaly')
  await page.goto('/')
  await enterWithDrag(page)
  await goTo(page, .35, -500.88, .22)
  await aim(page, 0, .35)
  await expect(page.locator('.prompt')).toContainText('Cross into The Singularity')
  await page.addStyleTag({ content: '.debug { opacity: 0 !important }' })
  await recordProductionSegment(page, destination!, async () => {
    await page.waitForTimeout(800)
    await page.keyboard.press('KeyE')
    await expect(page.locator('canvas')).toHaveAttribute('aria-label', 'First-person view of The Singularity', { timeout: 25_000 })
    await expect(diagnostics(page)).toHaveAttribute('data-world', 'singularity')
    await reachObservatory(page)
    await goTo(page, -2.55, -3.9)
    await aimAt(page, 7, 6, -16)
    await page.waitForTimeout(750)
    await goTo(page, 8.4, -3.9, .35)
    await goTo(page, 16.4, -3.9, .4)
    await followWalk(page, false, async station => {
      if (station === 30) await aimAt(page, 1.2, 7.4, -5)
      if (station === 96) await aimAt(page, 9, 29, -147)
    })
    await inspectTransit(page)
    await page.getByRole('button', { name: 'Begin the last experiment' }).click()
    await expect(page.getByRole('dialog')).toContainText('Step away to keep exploring')
    await page.waitForTimeout(2600)
    await page.getByRole('button', { name: 'Step away' }).click()
    await page.waitForTimeout(1500)
  })
})
