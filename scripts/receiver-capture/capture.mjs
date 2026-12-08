import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build, preview } from 'vite'
import { chromium } from '@playwright/test'

const [label, ...requested] = process.argv.slice(2)
const milestone = process.env.RECEIVER_MILESTONE ?? '03'
const materials = milestone === '07a.2'
const props = milestone === '07a.3'
const cosmos = milestone === '07a.4'
const integration = milestone === '07a.5'
const cinematic = milestone === '07a.1' || materials || props || cosmos || integration
const views = integration
  ? ['hero', 'workstation', 'active-tuning', 'recovered-display', 'planet', 'stair-original', 'stair-transformed', 'exit', 'passage']
  : cosmos
  ? ['hero', 'workstation-exterior', 'planet', 'rings', 'distant-structures',
    'stair-original', 'stair-transformed', 'parapet', 'east-vista']
  : props
  ? ['hero', 'workstation', 'chair', 'joinery', 'lamp-headphones', 'receiver',
    'active-tuning', 'recovered-display', 'cabinet', 'artifacts']
  : materials
  ? ['hero', 'workstation', 'receiver', 'chair-floor', 'cabinet', 'stair-original', 'stair-transformed',
    'passage', 'wall-detail', 'timber-detail']
  : cinematic
  ? ['hero', 'workstation', 'vista', 'stair-original', 'stair-transformed', 'exit', 'passage']
  : ['workstation', 'vista', 'entrance', 'exit']
const extras = ['receiver', 'planet', 'warm', 'threshold', 'hero', 'traversal']
if (!['02', '03', '07a.1', '07a.2', '07a.3', '07a.4', '07a.5'].includes(milestone) || !(cinematic ? ['before', 'after'] : ['baseline', 'materials', 'atmosphere', 'final']).includes(label)
    || requested.some((view) => ![...views, ...extras].includes(view))) {
  throw new Error('Run from the project root: node scripts/receiver-capture/capture.mjs baseline|materials|atmosphere|final [views...]. For RECEIVER_MILESTONE=07a.1 through 07a.5, use before|after.')
}

const output = resolve(`docs/screenshots/milestone-${milestone}`, label)
const nativeGl = process.env.PLAYWRIGHT_NATIVE_GL === '1'
const softwareGl = process.env.PLAYWRIGHT_SOFTWARE_GL === '1'
const metricsOnly = process.env.RECEIVER_METRICS_ONLY === '1'
const preset = process.env.RECEIVER_QUALITY ?? 'low'
const quality = { low: 'low', medium: 'standard', high: 'high' }[preset]
if (!quality) throw new Error('RECEIVER_QUALITY must be low, medium, or high.')
const disableMsaa = process.env.RECEIVER_CAPTURE_MSAA === '0'
const disableShadow = process.env.RECEIVER_CAPTURE_SHADOW === '0'
if ((disableMsaa || disableShadow) && (!cinematic || !metricsOnly || requested.length !== 1 || requested[0] !== 'traversal')) {
  throw new Error('The MSAA and shadow overrides are only for M07A.1 metrics-only traversal runs.')
}
const traversalSeconds = Number(process.env.RECEIVER_TRAVERSAL_SECONDS ?? 180)
if (!Number.isFinite(traversalSeconds) || traversalSeconds < 2 || traversalSeconds > 600) {
  throw new Error('RECEIVER_TRAVERSAL_SECONDS must be between 2 and 600.')
}
const graphicsArgs = nativeGl ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
  : softwareGl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []
const temp = await mkdtemp(join(tmpdir(), 'receiver-capture-'))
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
  const suffix = preset === 'low' ? '' : `-${preset}`
  const variant = cinematic && metricsOnly && requested.length === 1 && requested[0] === 'traversal'
    ? `-traversal${disableMsaa ? '-no-msaa' : ''}${disableShadow ? '-no-shadow' : ''}` : ''
  const measurementFile = join(output, `measurements${nativeGl ? '-native' : ''}${suffix}${variant}.json`)
  const previous = requested.length ? await readFile(measurementFile, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return '{}'
  }) : '{}'
  const results = { browser: browser.version(), viewport, quality: preset, views: JSON.parse(previous).views ?? {} }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1.5 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text())
  })
  for (const view of requested.length ? requested : views) {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${entry}?view=${view}&quality=${quality}&seconds=${traversalSeconds}&msaa=${disableMsaa ? 0 : 1}&shadow=${disableShadow ? 0 : 1}&props=${props ? 1 : 0}`)
    await page.waitForFunction(() => window.captureResult !== undefined, undefined,
      { polling: 250, timeout: view === 'traversal' ? traversalSeconds * 1000 + 45000 : 90000 })
    results.views[view] = await page.evaluate(() => window.captureResult)
    if (!metricsOnly && view !== 'traversal') await page.screenshot({ path: join(output, `${view}${suffix}.png`), scale: 'css' })
    console.log(view, results.views[view])
    if (errors.length) throw new Error(errors.join('\n'))
    await writeFile(measurementFile, JSON.stringify(results, null, 2) + '\n')
  }
} finally {
  await browser?.close()
  await server?.close()
  await rm(temp, { recursive: true, force: true })
}
