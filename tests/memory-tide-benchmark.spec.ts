import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { PROGRESS_KEY } from '../src/game/state/progress'
import { SETTINGS_KEY, type Quality } from '../src/game/state/settings'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import { aim, aimAt, enterWithDrag, forwardUntil, readPose } from './receiver-controls'

const lowDurationMs = Number(process.env.MEMORY_TIDE_BENCHMARK_LOW_MS ?? 300_000)
if (!Number.isFinite(lowDurationMs) || lowDurationMs <= 0) {
  throw new Error('MEMORY_TIDE_BENCHMARK_LOW_MS must be a positive number of milliseconds.')
}

const evidenceDir = process.env.MEMORY_TIDE_EVIDENCE_DIR ?? 'docs/screenshots/milestone-09'
const captureVisuals = process.env.M09_CAPTURE === '1'

interface FrameCapture {
  start: number
  firstFrame: number
  end: number
  frames: number[]
  marks: { title: string; offsetMs: number; calls?: number; triangles?: number; heap?: number | null }[]
  longTasks: { offsetMs: number; durationMs: number }[]
  stop: () => void
}

async function seedMemoryTide(page: Page, quality: Quality) {
  await page.addInitScript(([settingsKey, txKey, anomalyKey, progressKey, q]) => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
    if (sessionStorage.getItem('m09-bench-seeded')) return
    sessionStorage.setItem('m09-bench-seeded', '1')
    localStorage.setItem(settingsKey, JSON.stringify({ debug: true, quality: q }))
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
  }, [SETTINGS_KEY, TRANSMISSION_KEY, ANOMALY_KEY, PROGRESS_KEY, quality])
}

async function startCapture(page: Page) {
  await page.evaluate(() => {
    const start = performance.now()
    const capture: FrameCapture = { start, firstFrame: start, end: start, frames: [], marks: [], longTasks: [], stop: () => {} }
    let request = 0
    let previous = 0
    const record = (now: number) => {
      if (previous) capture.frames.push(Math.round((now - previous) * 10))
      else capture.firstFrame = now
      previous = now
      request = requestAnimationFrame(record)
    }
    const observer = new PerformanceObserver((list) => {
      for (const { startTime, duration } of list.getEntries()) {
        capture.longTasks.push({ offsetMs: Math.round(startTime - start), durationMs: Math.round(duration) })
      }
    })
    observer.observe({ type: 'longtask' })
    capture.stop = () => {
      capture.end = performance.now()
      observer.disconnect()
      cancelAnimationFrame(request)
    }
    request = requestAnimationFrame(record)
    Object.assign(window, { memoryTideCapture: capture })
  })
}

async function mark(page: Page, title: string) {
  await page.evaluate((title) => {
    const capture: FrameCapture = Reflect.get(window, 'memoryTideCapture')
    const diag = (document.querySelector('[data-testid="diagnostics"]') as HTMLElement | null)?.innerText ?? ''
    const stat = diag.match(/([\d,]+)\s+draw calls\s*·\s*([\d,]+)\s+triangles/)
    const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    capture.marks.push({
      title,
      offsetMs: Math.round(performance.now() - capture.start),
      calls: stat ? Number(stat[1].replaceAll(',', '')) : undefined,
      triangles: stat ? Number(stat[2].replaceAll(',', '')) : undefined,
      heap: mem?.usedJSHeapSize ?? null,
    })
  }, title)
}

function summarize(frames: number[]) {
  const sorted = [...frames].sort((a, b) => a - b)
  const quantile = (p: number) => (sorted[Math.ceil(sorted.length * p) - 1] ?? 0) / 10
  return {
    frames: frames.length,
    medianMs: quantile(0.5),
    p95Ms: quantile(0.95),
    p99Ms: quantile(0.99),
    maxMs: quantile(1),
    over25Ms: sorted.filter((v) => v > 250).length,
    over50Ms: sorted.filter((v) => v > 500).length,
  }
}

async function shot(page: Page, name: string, hideUi = true) {
  if (!captureVisuals) return
  await mkdir(evidenceDir, { recursive: true })
  await page.waitForTimeout(250)
  await page.screenshot({
    path: `${evidenceDir}/${name}.png`,
    style: hideUi ? '.debug, .touch-pause, .entry-controls, .reticle, .prompt, .notice { visibility: hidden }' : undefined,
  })
}

async function walkthroughMemoryTide(page: Page, quality: Quality) {
  const label = quality === 'standard' ? 'medium' : quality
  await mark(page, 'Hero overlook and north terrace')
  await aimAt(page, 0, 3.14, -16.6)
  await forwardUntil(page, ({ z }) => z >= -16.7)
  await aimAt(page, -8.1, 3.14, -16.6)
  await forwardUntil(page, ({ x }) => x <= -7.8)
  await aimAt(page, -8.1, 3.14, -14.7)
  await forwardUntil(page, ({ z }) => z >= -14.9)
  await aim(page, Math.PI - 0.36, -0.07)
  if (captureVisuals) await shot(page, `comparison-${label}`)
  if (quality === 'standard') {
    await shot(page, 'hero')
    await aim(page, Math.PI + 0.35, -0.16)
    await shot(page, 'terraces')
  }

  await mark(page, 'Boat bay and shallow basin water ripples')
  await aimAt(page, -8.3, 1.7, -9.6)
  await forwardUntil(page, ({ z }) => z >= -9.6)
  if (quality === 'standard') {
    await aim(page, Math.PI - 0.14, -0.22)
    await shot(page, 'water-reflection')
  }
  await aimAt(page, -9.2, 0.25, -8.2)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('shallow current')
  await page.waitForTimeout(900)
  if (quality === 'standard') await shot(page, 'paper-boat')

  // Splash in basin & look down for player ripples + submerged paving
  await forwardUntil(page, ({ z }) => z >= -7.8)
  await aim(page, Math.PI, -0.92)
  if (quality === 'standard') await shot(page, 'submerged-paving')
  await aim(page, Math.PI - 0.15, -0.46)
  if (quality === 'standard') await shot(page, 'player-ripples')

  await mark(page, 'Pavilion stairs and 2F upper overlook')
  await aimAt(page, 0, 1.7, -7.2)
  await forwardUntil(page, ({ x }) => x >= -0.3)
  await aimAt(page, 0, 2.42, 0)
  await forwardUntil(page, ({ z }) => z >= -0.2)
  await aimAt(page, 0, 2.42, 3.5)
  await forwardUntil(page, ({ z }) => z >= 3.25)
  await aimAt(page, 2.8, 2.42, 3.45)
  await forwardUntil(page, ({ x }) => x >= 2.15)
  for (let attempt = 0; attempt < 4; attempt++) {
    const pose = await readPose(page)
    if (pose.x >= 2.55 && pose.x <= 3.02) break
    await aimAt(page, 2.8, 2.42, 3.45)
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(140)
    await page.keyboard.up('KeyW')
    await page.waitForTimeout(280)
  }
  await aimAt(page, 2.8, 5.3, -3.5)
  await forwardUntil(page, ({ z }) => z <= -3.3)
  await aim(page, Math.PI / 2, -0.04)
  if (quality === 'standard') await shot(page, 'frieze-roof')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 3.6)

  await mark(page, 'East colonnade and gathering alcove')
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
  if (quality === 'standard') {
    await aim(page, Math.PI / 2)
    await forwardUntil(page, ({ x }) => x <= 14.9)
    await aimAt(page, 17.5, 1.48, 0)
    await shot(page, 'gathering-area')
    await forwardUntil(page, ({ x }) => x >= 16.4)
  }
  await aimAt(page, 17.5, 1.68, -0.55)
  await expect(page.locator('.prompt')).toHaveText('EGathering Bench')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('Warm stone after afternoon rain.')

  await mark(page, 'Departure threshold, reverse panorama, and pavilion closeups')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 18.0)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= 0.25)
  if (quality === 'standard') {
    await aimAt(page, 0, 2.85, 22.15)
    await shot(page, 'departure')
  }
  await aimAt(page, 0, 2.75, 22.15)
  await forwardUntil(page, ({ z }) => z >= 20.4)
  await aimAt(page, 0, 2.75, 22.15)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toContainText('opens in the next chapter')

  // Reverse view facing north across basin & two-storey pavilion + Return portal
  await aim(page, 0, -0.05)
  await forwardUntil(page, ({ z }) => z <= 18.8)
  if (quality === 'standard') {
    await shot(page, 'reverse')
    await page.keyboard.press('KeyP')
    await shot(page, 'photo-mode', false)
    await page.getByRole('button', { name: 'Exit photography' }).click()
  }

  // Approach pavilion pillar + frieze close-up & north return portal
  await aimAt(page, 0, 2.5, 10.5)
  await forwardUntil(page, ({ z }) => z <= 10.2)
  await aimAt(page, 0, 2.5, 0)
  await forwardUntil(page, ({ z }) => z <= 0)
  if (quality === 'standard') {
    await aim(page, -0.5, 0.04)
    await shot(page, 'pillar')
  }
  await aimAt(page, 0, 2.5, -10.2)
  await forwardUntil(page, ({ z }) => z <= -10.2)
  if (quality === 'standard') {
    await aim(page, Math.PI, -0.06)
    await shot(page, 'pavilion')
  }
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -17.6)
  await aimAt(page, 0, 2.85, -22.25)
  if (quality === 'standard') await shot(page, 'return-portal')
}

async function enduranceLap(page: Page) {
  // Scenic loop splitting long spans into short waypoints (<10 m each) so every leg finishes under 4.5s
  await aimAt(page, 0, 3.14, -16.6)
  await forwardUntil(page, ({ z }) => z >= -16.8)
  await aimAt(page, -8.2, 3.14, -16.6)
  await forwardUntil(page, ({ x }) => x <= -8.0)
  await aimAt(page, -8.2, 1.7, -9.6)
  await forwardUntil(page, ({ z }) => z >= -9.6)
  await aimAt(page, -15.8, 2.78, -9.6)
  await forwardUntil(page, ({ x }) => x <= -15.6)
  await aimAt(page, -15.8, 2.78, 0)
  await forwardUntil(page, ({ z }) => z >= 0)
  await aimAt(page, -15.8, 2.78, 9.6)
  await forwardUntil(page, ({ z }) => z >= 9.4)
  await aimAt(page, -8.5, 1.7, 9.6)
  await forwardUntil(page, ({ x }) => x >= -8.6)
  await aimAt(page, -8.5, 1.7, 0)
  await forwardUntil(page, ({ z }) => z <= 0.2)
  await aimAt(page, -8.2, 1.7, -9.6)
  await forwardUntil(page, ({ z }) => z <= -9.4)
  await aimAt(page, -8.2, 3.14, -16.6)
  await forwardUntil(page, ({ z }) => z <= -16.5)
  await aimAt(page, 0, 3.14, -16.6)
  await forwardUntil(page, ({ x }) => x >= -0.3)
  await aimAt(page, 0, 3.14, -19.2)
  await forwardUntil(page, ({ z }) => z <= -19.0)
}

test.use({ deviceScaleFactor: 1.5, trace: 'off' })

test.describe('Memory Tide hardware benchmark', () => {
  test.skip(process.env.MEMORY_TIDE_BENCHMARK !== '1', 'Run explicitly on the target Intel graphics hardware.')

  for (const quality of ['low', 'standard', 'high'] as const) {
    test(`records Memory Tide frame pacing at ${quality}`, async ({ page }) => {
      test.setTimeout(420_000)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (['warning', 'error'].includes(message.type())) errors.push(message.text())
      })

      await seedMemoryTide(page, quality)
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
      const startup = await page.evaluate(() => ({
        entryReadyMs: Math.round(performance.now()),
        transferBytes: performance.getEntriesByType('resource').reduce(
          (sum, entry) => sum + (entry as PerformanceResourceTiming).transferSize, 0),
      }))
      await enterWithDrag(page)
      await expect.poll(async () => page.getByTestId('diagnostics').getAttribute('data-world')).toBe('memory-tide')
      await startCapture(page)

      let laps = 0
      let complete = false
      try {
        await walkthroughMemoryTide(page, quality)
        if (quality === 'low') {
          await mark(page, 'Extended courtyard endurance traversal')
          const elapsed = () => page.evaluate(() => {
            const capture: FrameCapture = Reflect.get(window, 'memoryTideCapture')
            return performance.now() - capture.start
          })
          while (await elapsed() < lowDurationMs) {
            await enduranceLap(page)
            laps++
          }
        }
        complete = true
      } finally {
        const result = await page.evaluate(() => {
          const capture: FrameCapture = Reflect.get(window, 'memoryTideCapture')
          capture.stop()
          const canvas = document.querySelector('canvas')!
          const gl = canvas.getContext('webgl2')!
          const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
          const textures = resources.filter(({ name }) => name.endsWith('.webp'))
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
          const diag = document.querySelector('[data-testid="diagnostics"]')
          return {
            frames: capture.frames,
            marks: capture.marks,
            longTasks: capture.longTasks,
            elapsedMs: Math.round(capture.end - capture.start),
            firstFrameOffsetMs: capture.firstFrame - capture.start,
            renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
            buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            geometries: Number(diag?.getAttribute('data-geometries') ?? 0),
            texturesInGpu: Number(diag?.getAttribute('data-textures') ?? 0),
            usedJSHeapSize: mem?.usedJSHeapSize ?? null,
            settledResources: {
              transferBytes: resources.reduce((total, entry) => total + entry.transferSize, 0),
              textures: textures.length,
              textureBytes: textures.reduce((total, entry) => total + entry.decodedBodySize, 0),
            },
          }
        })
        expect(result.renderer).toContain('Intel(R) HD Graphics 4400')

        let cumulative = result.firstFrameOffsetMs
        const offsets = result.frames.map((frame) => (cumulative += frame / 10))
        const between = (start: number, end: number) =>
          result.frames.filter((_, index) => offsets[index] >= start && offsets[index] < end)
        const phases = result.marks.map(({ title, offsetMs, calls, triangles, heap }, index) => ({
          title,
          offsetMs,
          calls,
          triangles,
          heap,
          ...summarize(between(offsetMs, result.marks[index + 1]?.offsetMs ?? result.elapsedMs)),
        }))
        const minutes = Array.from({ length: Math.ceil(result.elapsedMs / 60_000) }, (_, index) => ({
          fromSeconds: index * 60,
          ...summarize(between(index * 60_000, (index + 1) * 60_000)),
        }))
        const { frames, ...metadata } = result
        const label = quality === 'standard' ? 'medium' : quality
        const prefix = complete ? `benchmark-${label}` : `benchmark-${label}-partial`
        await mkdir(evidenceDir, { recursive: true })
        await writeFile(`${evidenceDir}/${prefix}.json`, JSON.stringify({
          ...metadata,
          quality: label,
          laps,
          browser: page.context().browser()?.version(),
          viewport: page.viewportSize(),
          emulatedDpr: 1.5,
          startup,
          overall: summarize(frames),
          phases,
          minutes,
        }, null, 2) + '\n')
        await writeFile(`${evidenceDir}/${prefix}-frames.json`, JSON.stringify({ units: '0.1 ms', frames }) + '\n')
      }

      if (quality === 'low') {
        expect(await page.evaluate(() => {
          const capture: FrameCapture = Reflect.get(window, 'memoryTideCapture')
          return capture.end - capture.start
        })).toBeGreaterThanOrEqual(lowDurationMs - 1000)
      }
      expect(errors).toEqual([])
      expect(await readPose(page)).toBeTruthy()
    })
  }

  test('captures Memory Tide mobile HUD and touch screenshot cleanly', async ({ browser }) => {
    test.skip(!captureVisuals)
    const context = await browser.newContext({
      baseURL: 'http://127.0.0.1:4179',
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    try {
      const page = await context.newPage()
      await seedMemoryTide(page, 'low')
      await page.goto('/')
      await page.getByRole('button', { name: 'Enter Signal' }).tap()
      await expect(page.getByRole('button', { name: 'Jump' })).toBeVisible()
      await page.waitForTimeout(500)
      await shot(page, 'mobile', false)
    } finally {
      await context.close()
    }
  })
})
