import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'

const [url, output, ...flags] = process.argv.slice(2)
if (!url || !output) throw new Error('Usage: node scripts/cold-storage/capture.mjs URL OUTPUT [--interior] [--hero] [--baseline] [--view=NAME] [--benchmark] [--software]')
const outDir = resolve(output)
await mkdir(outDir, { recursive: true })
const native = !flags.includes('--software')
const interior = flags.includes('--interior')
const browser = await chromium.launch({
  channel: 'chrome',
  args: native ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const poses = {
  // These eye positions all lie on the playable route. yaw = 0 looks north.
  '01-hero-terrace': [-10.24, 3.24, 2.22, -2.00, -0.043],
  '02-mountain-panorama': [-9.8, 3.24, 2.39, -2.78, 0.055],
  '03-reverse-exterior': [6.09, 0, 15.66, 0.36, 0.26],
  '04-staircase': [5.36, 1.44, 7.84, 0.38, 0.24],
  '06-forest-detail': [5.4, 0, 15.5, 2.9, -0.18],
  '07-rock-and-snow': [18.8, 0, 13.8, -2.28, -0.65],
  '08-cinematic': [-10.24, 3.24, 2.22, -2.00, -0.043],
}

function lookingFrom(x, z, tx, ty, tz) {
  return [x, 3.24, z, Math.atan2(x - tx, z - tz), Math.atan2(ty - 4.94, Math.hypot(tx - x, tz - z))]
}

const interiorPoses = {
  '01-archive-entrance': lookingFrom(-3.18, -0.65, -6.75, 4.56, -5.28),
  '02-main-archive': lookingFrom(-6.48, -4.36, -3.35, 4.36, -0.7),
  '03-restoration-workstation': lookingFrom(-14.37, -1.14, -13.58, 4.40, -2.68),
  '04-tape-recorder': lookingFrom(-8.84, -2.43, -10.12, 4.38, -2.55),
  '05-music-corner': lookingFrom(-7.93, -4.05, -9.28, 3.80, -5.24),
  '06-blueprints': lookingFrom(-4.70, -3.46, -3.48, 4.02, -2.22),
  '07-vault': lookingFrom(6.08, -3.65, 10.0, 4.40, -3.84),
  '08-exterior-windows': lookingFrom(-7.67, 2.4, -7.73, 5.08, -0.21),
  '09-window-mountains': lookingFrom(0.30, -2.24, 5.5, 4.85, 18.0),
  '12-cinematic-archive': lookingFrom(-6.30, -3.79, -3.62, 4.42, -0.75),
  '13-cinematic-records': lookingFrom(-14.52, -0.92, -13.63, 4.41, -2.68),
}

async function setPose(page, [x, y, z, yaw, pitch]) {
  await page.locator('canvas').evaluate((canvas, pose) => {
    // QA reaches the app's own mutable player records without a production teleport API.
    let fiber = canvas[Object.keys(canvas).find((key) => key.startsWith('__reactFiber$'))]
    while (fiber && !(fiber.memoizedProps?.playerMotion && fiber.memoizedProps?.activeWorld)) fiber = fiber.return
    if (!fiber) throw new Error('Player record unavailable')
    const { player, playerMotion } = fiber.memoizedProps
    Object.assign(player, pose)
    Object.assign(playerMotion, { y: pose.y, grounded: true, vy: 0 })
  }, { x, y, z, yaw, pitch })
  await page.waitForTimeout(520)
}

async function capture(page, name) {
  // Photograph the WebGL drawing buffer through the game's normal photo control when unseated.
  if (name.includes('cinematic')) {
    await page.keyboard.press('KeyP')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Capture photo' }).click()
    await (await download).saveAs(resolve(outDir, name + '.png'))
    await page.keyboard.press('KeyP')
    return
  }
  const mask = await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas { visibility: visible !important }' })
  await page.screenshot({ path: resolve(outDir, name + '.png') })
  await mask.evaluate((element) => element.remove())
}

async function open(quality, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    reducedMotion: 'reduce', hasTouch: mobile, isMobile: mobile,
  })
  const consoleIssues = []
  page.on('pageerror', (error) => consoleIssues.push(error.message))
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) consoleIssues.push(message.text())
  })
  await page.addInitScript((quality) => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('Capture uses drag look'))
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality, debug: true }))
    localStorage.setItem('lost-signal:world-progress:v1', JSON.stringify({
      version: 1,
      currentWorldId: 'cold-storage',
      currentSpawnId: 'terrace',
      unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage'],
      worldDiscoveries: {},
      returnSpawns: {},
    }))
  }, quality)
  if (effect) {
    await page.addInitScript((effect) => {
      const prototype = WebGL2RenderingContext.prototype
      const shaderSource = prototype.shaderSource
      prototype.shaderSource = function (shader, source) {
        if (source.includes('vec3 minerals = layersX')) {
          if (effect === 'single-projection') {
            source = source.replace(
              'vec3 minerals = layersX * axis.x + layersY * axis.y + layersZ * axis.z;',
              'vec3 minerals = layersY;',
            )
          } else if (effect === 'distance-fog') {
            source = source.replace('basin * 0.40', '0.0')
          }
        }
        return shaderSource.call(this, shader, source)
      }
    }, effect)
  }
  if (benchmark) await page.addInitScript({ path: fileURLToPath(new URL('./gpu-allocation.js', import.meta.url)) })
  const opening = performance.now()
  await page.goto(url)
  const entering = performance.now()
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  if (!mobile) await page.getByRole('button', { name: 'Continue with drag look' }).click()
  await page.getByTestId('diagnostics').waitFor()
  const loadingMs = { navigation: Math.round(entering - opening), enterToFirstDiagnostics: Math.round(performance.now() - entering) }
  await page.waitForTimeout(800)
  return { page, consoleIssues, loadingMs }
}

async function captureInterior(page, quality, baseline) {
  if (quality === 'high') {
    for (const [name, pose] of Object.entries(interiorPoses)) {
      if (baseline && name.includes('cinematic')) continue
      if (flags.includes('--resume') && existsSync(resolve(outDir, name + '.png'))) continue
      await setPose(page, pose)
      await capture(page, name)
    }
    await setPose(page, interiorPoses['03-restoration-workstation'])
    await page.locator('.prompt').filter({ hasText: baseline ? 'Restore Frozen Records' : 'Inspect Frozen Reel' })
      .waitFor({ timeout: 8000 }).catch(async (error) => {
        throw new Error('Restoration target: ' + await page.locator('.prompt').textContent(), { cause: error })
      })
    await page.keyboard.press('KeyE')
    if (!baseline) {
      await page.locator('.prompt').filter({ hasText: 'Start Restoration Deck' }).waitFor()
      await page.keyboard.press('KeyE')
      await page.waitForTimeout(2700)
      await capture(page, '10-restoration-active')
      await page.locator('.notice').filter({ hasText: 'Take 04 is saved' }).waitFor()
    } else {
      await page.waitForTimeout(550)
    }
    await capture(page, '11-restoration-complete')
  }
  await setPose(page, interiorPoses['02-main-archive'])
  await capture(page, 'preset-' + quality)
}

async function captureTouch(page, baseline) {
  await setPose(page, interiorPoses['03-restoration-workstation'])
  const inspect = page.getByRole('button', { name: 'Inspect', exact: true })
  await inspect.tap()
  if (!baseline) await page.locator('.prompt').filter({ hasText: 'Start Restoration Deck' }).waitFor()
  else await page.locator('.notice').filter({ hasText: 'frost-rimmed reel' }).waitFor()
  await page.screenshot({ path: resolve(outDir, '14-mobile-inspection.png') })
  if (!baseline) {
    await inspect.tap()
    await page.locator('.notice').filter({ hasText: 'Take 04 is saved' }).waitFor()
  }
}

const records = {}
const benchmark = flags.includes('--benchmark')
const effect = flags.find((flag) => flag.startsWith('--effect='))?.split('=')[1]
const view = flags.find((flag) => flag.startsWith('--view='))?.split('=')[1]
const qualities = benchmark
  ? (process.env.TLS_TEST_QUALITY ? [process.env.TLS_TEST_QUALITY] : ['standard', 'high', 'low'])
  : view || flags.includes('--hero') || (flags.includes('--baseline') && !interior) ? ['high'] : ['high', 'standard', 'low']
try {
  for (const quality of qualities) {
    const { page, consoleIssues, loadingMs } = await open(quality)
    const baseline = flags.includes('--baseline')
    const names = view ? [view] : flags.includes('--hero') ? ['01-hero-terrace']
      : baseline ? ['01-hero-terrace', '02-mountain-panorama', '03-reverse-exterior']
        : Object.keys(poses)
    if (!benchmark && interior && view) {
      await setPose(page, interiorPoses[view])
      await capture(page, view)
    } else if (!benchmark && interior) {
      await captureInterior(page, quality, baseline)
    }
    if (!benchmark && !interior && quality === 'high') {
      for (const name of names) {
        await setPose(page, poses[name])
        await capture(page, name)
      }
      if (!view && !flags.includes('--hero')) {
        await setPose(page, [5.9, 0, 15.26, Math.PI, -0.75])
        await page.locator('.prompt').filter({ hasText: 'Sit on Observation Bench' }).waitFor({ timeout: 5000 })
        await page.keyboard.press('KeyE')
        await page.getByRole('region', { name: 'Observation bench' }).waitFor()
        await capture(page, '05-observation-bench')
        await page.keyboard.press('KeyE')
      }
    }
    await setPose(page, interior ? interiorPoses['02-main-archive'] : poses['01-hero-terrace'])
    if (benchmark) {
      await page.addScriptTag({ path: fileURLToPath(new URL('./benchmark.js', import.meta.url)) })
      const seconds = Number(process.env.TLS_TEST_SECONDS ?? (quality === 'low' ? 300 : 10))
      console.log('Sampling', quality, 'for', seconds, 'seconds')
      const sampling = page.evaluate((seconds) => window.signalBenchmark.sample(
        seconds > 30 ? 'Repeated walkthrough' : 'Stationary matched pose', seconds, 0,
      ), seconds)
      if (seconds > 30) {
        const key = async (name, hold) => {
          await page.keyboard.down(name)
          try { await page.waitForTimeout(hold) } finally { await page.keyboard.up(name) }
        }
        const endAt = performance.now() + seconds * 1000 - 1000
        let laps = 0
        while (performance.now() + 16000 < endAt) {
          if (interior) {
            for (const [pose, hold] of [
              [[-14.85, 3.24, 0.65, -Math.PI / 2, 0], 1930],
              [[-8.65, 3.24, -4.36, -Math.PI / 2, -0.10], 3980],
              [[5.0, 3.24, -3.65, -Math.PI / 2, 0], 2320],
              [[-6.8, 3.24, 2.52, -Math.PI / 2, -0.06], 2750],
            ]) {
              await setPose(page, pose)
              await key('KeyW', hold)
              const hud = await page.getByTestId('diagnostics').innerText()
              const x = Number(hud.match(/X ([+-]?[\d.]+)/)?.[1])
              if (!(x > pose[0] + 0.4)) throw new Error('Archive lap stalled at ' + pose.join(', '))
            }
            if (++laps % 4 === 0) console.log('Completed archive walkthrough laps', laps)
            continue
          }
          await setPose(page, [-9.8, 3.24, 2.45, -Math.PI / 2, 0])
          await key('KeyW', 5800)
          const x = await page.getByTestId('diagnostics').innerText().then((hud) => Number(hud.match(/X ([+-]?[\d.]+)/)?.[1]))
          if (x < 4.5 || x > 6.3) throw new Error('Terrace lap missed the staircase')
          await setPose(page, [5.36, 3.24, 3.4, Math.PI, -0.14])
          await key('KeyW', 3960)
          const hud = await page.getByTestId('diagnostics').innerText()
          if (!hud.includes('Y 1.70')) throw new Error('Stair lap did not reach the lower walkway')
          await key('KeyS', 3960)
          await page.waitForTimeout(850)
          if (++laps % 3 === 0) console.log('Completed stair laps', laps)
        }
        await setPose(page, interior ? interiorPoses['02-main-archive'] : poses['01-hero-terrace'])
      }
      await sampling
      records[quality] = { effect, loadingMs, ...await page.evaluate(() => window.signalBenchmark.report()), consoleIssues }
      console.log(quality, records[quality].results, consoleIssues)
      if (consoleIssues.length) throw new Error(consoleIssues.join('\n'))
      await writeFile(resolve(outDir, 'benchmark.json'), JSON.stringify(records, null, 2) + '\n')
      await page.close()
      continue
    }
    if (!interior && quality !== 'high' && !view && !flags.includes('--hero') && !baseline) {
      await capture(page, '09-quality-' + quality)
    }
    records[quality] = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      const gl = canvas.getContext('webgl2')
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const hud = document.querySelector('[data-testid="diagnostics"]')
      return {
        renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        resolution: [canvas.width, canvas.height],
        geometries: Number(hud.dataset.geometries),
        textures: Number(hud.dataset.textures),
        hud: hud.innerText,
      }
    })
    records[quality].consoleIssues = consoleIssues
    console.log(quality, records[quality])
    if (consoleIssues.length) throw new Error(consoleIssues.join("\n"))
    await page.close()
  }
  if (interior && !benchmark && !view) {
    const mobile = await open('low', true)
    await captureTouch(mobile.page, flags.includes('--baseline'))
    if (mobile.consoleIssues.length) throw new Error(mobile.consoleIssues.join('\n'))
    await mobile.page.close()
  }
  if (!view) await writeFile(resolve(outDir, benchmark ? 'benchmark.json' : 'capture-metadata.json'), JSON.stringify(records, null, 2) + '\n')
} finally {
  await browser.close()
}
