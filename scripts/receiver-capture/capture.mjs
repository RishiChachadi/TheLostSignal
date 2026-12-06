import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build, preview } from 'vite'
import { chromium } from '@playwright/test'

const [label, ...requested] = process.argv.slice(2)
const views = ['workstation', 'vista', 'entrance', 'exit']
if (!['baseline', 'final'].includes(label) || requested.some((view) => !views.includes(view))) {
  throw new Error('Run from the project root: node scripts/receiver-capture/capture.mjs baseline|final [views...]')
}

const output = resolve('docs/screenshots/milestone-02', label)
const temp = await mkdtemp(join(tmpdir(), 'receiver-capture-'))
const nativeGl = process.env.PLAYWRIGHT_NATIVE_GL === '1'
const softwareGl = process.env.PLAYWRIGHT_SOFTWARE_GL === '1'
const metricsOnly = process.env.RECEIVER_METRICS_ONLY === '1'
const graphicsArgs = nativeGl ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
  : softwareGl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []
let server
let browser
try {
  await mkdir(output, { recursive: true })
  const entry = 'scripts/receiver-capture/index.html'
  await build({
    base: './', logLevel: 'warn',
    build: { outDir: temp, emptyOutDir: true, rollupOptions: { input: resolve(entry) } },
  })
  server = await preview({
    configFile: false, build: { outDir: temp }, preview: { host: '127.0.0.1', port: 0 },
  })
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHROME === '1' ? 'chrome' : undefined,
    args: graphicsArgs,
  })
  const viewport = { width: 1200, height: 750 }
  const measurementFile = join(output, nativeGl ? 'measurements-native.json' : 'measurements.json')
  const previous = requested.length ? await readFile(measurementFile, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return '{}'
  }) : '{}'
  const results = { browser: browser.version(), viewport, quality: 'Low', views: JSON.parse(previous).views ?? {} }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text())
  })
  for (const view of requested.length ? requested : views) {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${entry}?view=${view}`)
    await page.waitForFunction(() => window.captureResult !== undefined, undefined, { timeout: 90000 })
    results.views[view] = await page.evaluate(() => window.captureResult)
    if (!metricsOnly) await page.screenshot({ path: join(output, `${view}.png`) })
    console.log(view, results.views[view])
    if (errors.length) throw new Error(errors.join('\n'))
    await writeFile(measurementFile, JSON.stringify(results, null, 2) + '\n')
  }
} finally {
  await browser?.close()
  await server?.close()
  await rm(temp, { recursive: true, force: true })
}
