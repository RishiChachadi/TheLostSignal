import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { ANOMALY_KEY } from '../src/game/anomalies/anomaly'
import { TRANSMISSION_KEY } from '../src/game/signal/transmissions'
import type { Quality } from '../src/game/state/settings'
import {
  aim, aimAt, approachArtifact, approachReceiver, enterWithDrag, forwardUntil, installDragMode, openArtifact, readPose,
} from './receiver-controls'

const lowDurationMs = Number(process.env.RECEIVER_BENCHMARK_LOW_MS ?? 288_000)
if (!Number.isFinite(lowDurationMs) || lowDurationMs <= 0) {
  throw new Error('RECEIVER_BENCHMARK_LOW_MS must be a positive number of milliseconds.')
}

interface FrameCapture {
  start: number
  firstFrame: number
  end: number
  frames: number[]
  marks: { title: string; offsetMs: number }[]
  longTasks: { offsetMs: number; durationMs: number }[]
  stop: () => void
}

async function startCapture(page: Page) {
  await page.evaluate(() => {
    const start = performance.now()
    const capture: FrameCapture = { start, firstFrame: start, end: start, frames: [], marks: [], longTasks: [], stop: () => {} }
    let request = 0
    let previous = 0
    const record = (now: number) => {
      // Store tenths of a millisecond to keep the raw frame series small.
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
    Object.assign(window, { receiverCapture: capture })
  })
}

async function mark(page: Page, title: string) {
  await page.evaluate((title) => {
    const capture: FrameCapture = Reflect.get(window, 'receiverCapture')
    capture.marks.push({ title, offsetMs: Math.round(performance.now() - capture.start) })
  }, title)
}

function summarize(frames: number[]) {
  const sorted = [...frames].sort((a, b) => a - b)
  const quantile = (p: number) => (sorted[Math.ceil(sorted.length * p) - 1] ?? 0) / 10
  return {
    frames: frames.length, medianMs: quantile(0.5), p95Ms: quantile(0.95), p99Ms: quantile(0.99),
    maxMs: quantile(1), over25Ms: sorted.filter((value) => value > 250).length,
    over50Ms: sorted.filter((value) => value > 500).length,
  }
}

async function finishCapture(page: Page, quality: Quality, startup: { entryReadyMs: number; transferBytes: number }, laps: number, complete: boolean) {
  const result = await page.evaluate(() => {
    const capture: FrameCapture = Reflect.get(window, 'receiverCapture')
    capture.stop()
    const canvas = document.querySelector('canvas')!
    const gl = canvas.getContext('webgl2')!
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const textures = resources.filter(({ name }) => name.endsWith('.webp'))
    const models = resources.filter(({ name }) => name.endsWith('.glb') || name.endsWith('.gltf'))
    const propDecode = performance.getEntriesByName('static-prop-decode').map((entry) => ({
      startMs: Math.round(entry.startTime), durationMs: Math.round(entry.duration * 10) / 10,
    }))
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const antialias = gl.getContextAttributes()?.antialias
    const samples = gl.getParameter(gl.SAMPLES)
    return { frames: capture.frames, marks: capture.marks, longTasks: capture.longTasks,
      elapsedMs: Math.round(capture.end - capture.start), firstFrameOffsetMs: capture.firstFrame - capture.start,
      renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], antialias, samples,
      propDecode,
      settledResources: {
        transferBytes: resources.reduce((total, entry) => total + entry.transferSize, 0),
        textures: textures.length,
        models: models.length,
        modelBytes: models.reduce((total, entry) => total + entry.decodedBodySize, 0),
        lastModelResponseMs: Math.round(Math.max(0, ...models.map((entry) => entry.responseEnd))),
        textureBytes: textures.reduce((total, entry) => total + entry.decodedBodySize, 0),
        lastTextureResponseMs: Math.round(Math.max(0, ...textures.map((entry) => entry.responseEnd))),
      },
    }
  })
  expect(result.renderer).toContain('Intel(R) HD Graphics 4400')

  let cumulative = result.firstFrameOffsetMs
  const offsets = result.frames.map((frame) => (cumulative += frame / 10))
  const between = (start: number, end: number) =>
    result.frames.filter((_, index) => offsets[index] >= start && offsets[index] < end)
  const phases = result.marks.map(({ title, offsetMs }, index) => ({
    title, offsetMs, ...summarize(between(offsetMs, result.marks[index + 1]?.offsetMs ?? result.elapsedMs)),
  }))
  const minutes = Array.from({ length: Math.ceil(result.elapsedMs / 60_000) }, (_, index) => ({
    fromSeconds: index * 60, ...summarize(between(index * 60_000, (index + 1) * 60_000)),
  }))
  const { frames, ...metadata } = result
  const label = quality === 'standard' ? 'medium' : quality
  const filename = complete ? label : `${label}-partial`
  const output = process.env.RECEIVER_EVIDENCE_DIR ?? 'docs/screenshots/milestone-07'
  await mkdir(output, { recursive: true })
  await writeFile(`${output}/${filename}.json`, JSON.stringify({
    ...metadata, quality: label, laps, browser: page.context().browser()?.version(),
    viewport: page.viewportSize(), emulatedDpr: 1.5, startup,
    overall: summarize(frames), phases, minutes,
  }, null, 2) + '\n')
  await writeFile(`${output}/${filename}-frames.json`, JSON.stringify({ units: '0.1 ms', frames }) + '\n')
}

async function walkthrough(page: Page, sustained: boolean) {
  await mark(page, 'Approach receiver')
  await approachReceiver(page)
  await page.keyboard.press('KeyE')
  const panel = page.getByRole('region', { name: 'Receiver controls' })
  const frequency = panel.getByRole('slider', { name: 'Frequency' })
  const gain = panel.getByRole('slider', { name: 'Gain' })
  await mark(page, 'Tune receiver and recover transmission')
  await panel.getByRole('button', { name: 'Enable radio audio' }).click()
  await panel.getByRole('button', { name: 'Tuning hint' }).click()
  for (let step = 0; step < 15; step++) {
    await frequency.press('ArrowRight')
    await page.waitForTimeout(145)
  }
  await expect(frequency).toHaveValue('440')
  await expect(panel.getByRole('status')).toHaveText('Carrier detected')
  await gain.press('End')
  await frequency.press('ArrowRight')
  await expect(panel.getByRole('status')).toHaveText('Overload · lower gain')
  for (let step = 0; step < 30; step++) {
    await gain.press('ArrowLeft')
    if (sustained) await page.waitForTimeout(170)
  }
  await expect(panel.getByRole('status')).toContainText('Transmission 001 recovered')
  await panel.getByRole('button', { name: 'Read transcript' }).click()
  await expect(panel.locator('#receiver-transcript')).toContainText('ORIGIN: EARTH')
  await panel.getByRole('button', { name: 'Leave receiver' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()

  await mark(page, 'Inspect deck and shuffle')
  await approachArtifact(page, 'The Impossible Deck', [-4.57, 0.877, -1.16])
  const deck = await openArtifact(page, 'The Impossible Deck')
  await deck.getByRole('button', { name: 'Shuffle deck', exact: true }).click()
  for (let attempt = 0; attempt < (sustained ? 12 : 3); attempt++) {
    await deck.getByRole('button', { name: 'Reshuffle' }).click()
    await page.waitForTimeout(480)
  }
  await expect(deck.getByRole('status')).toContainText('First five cards')
  await deck.getByRole('button', { name: 'Return to exploration' }).click()

  await mark(page, 'Observe original staircase')
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= -0.2)
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, -0.35, 0.05)
  await page.waitForTimeout(4300)
  expect(await page.evaluate((key) => localStorage.getItem(key), ANOMALY_KEY)).toBeNull()

  await mark(page, 'Break sightline and activate anomaly')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  const anomaly = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}')['anomaly-001'], ANOMALY_KEY)
  await expect.poll(anomaly).toBe('transformed')
  await mark(page, 'Observe and discover transformed staircase')
  await aim(page, 0)
  await forwardUntil(page, ({ z }) => z <= -4.15)
  await aim(page, -0.35, 0.05)
  await expect.poll(anomaly).toBe('discovered')
  if (sustained) await page.waitForTimeout(20_000)

  await mark(page, 'Find exit and traverse passage')
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -1.2)
  await aim(page, -Math.PI / 2)
  await forwardUntil(page, ({ x }) => x >= 3.2)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= 2.8)
  await aimAt(page, 3.25, 1.29, 4.17)
  await expect(page.locator('.prompt')).toHaveText('EOpen Exit')
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText('Bulkhead unsealed.')
  await aimAt(page, 3.25, 1.7, 8.0)
  await forwardUntil(page, ({ z }) => z >= 8.0)
  await expect.poll(anomaly).toBe('resolved')
}

async function passageLap(page: Page) {
  await aimAt(page, 3.25, 1.7, -1.05)
  await forwardUntil(page, ({ z }) => z <= -0.9)
  await aim(page, Math.PI / 2)
  await forwardUntil(page, ({ x }) => x <= -3.2)
  await aimAt(page, 3.35, 1.7, -1.2)
  await forwardUntil(page, ({ x }) => x >= 3.1)
  await aimAt(page, 3.25, 1.7, 8.0)
  await forwardUntil(page, ({ z }) => z >= 8)
  expect((await readPose(page)).z).toBeLessThanOrEqual(9.95)
}

test.use({ deviceScaleFactor: 1.5, trace: 'off' })

test.describe('Receiver hardware benchmark', () => {
  test.skip(process.env.RECEIVER_BENCHMARK !== '1', 'Run explicitly on the target Intel graphics hardware.')

  for (const quality of ['low', 'standard', 'high'] as const) {
    test(`records native frame pacing at ${quality}`, async ({ page }) => {
      test.setTimeout(420_000)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (['warning', 'error'].includes(message.type())) errors.push(message.text())
      })
      await installDragMode(page, quality)
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
      const startup = await page.evaluate(() => ({
        entryReadyMs: Math.round(performance.now()),
        transferBytes: performance.getEntriesByType('resource').reduce(
          (sum, entry) => sum + (entry as PerformanceResourceTiming).transferSize, 0),
      }))
      expect(await page.evaluate((key) => localStorage.getItem(key), TRANSMISSION_KEY)).toBeNull()
      await enterWithDrag(page)
      await startCapture(page)
      let laps = 0
      let complete = false
      try {
        await walkthrough(page, quality === 'low')
        if (quality === 'low') {
          await mark(page, 'Repeat workstation and passage traversals')
          const elapsed = () => page.evaluate(() => {
            const capture: FrameCapture = Reflect.get(window, 'receiverCapture')
            return performance.now() - capture.start
          })
          while (await elapsed() < lowDurationMs) {
            await passageLap(page)
            laps++
          }
        }
        expect(errors).toEqual([])
        complete = true
      } finally {
        await finishCapture(page, quality, startup, laps, complete)
      }
    })
  }
})
