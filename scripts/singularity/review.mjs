import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { encodeFilm } from './film.mjs'

const mode = process.argv[2] ?? 'plates'
const output = process.env.SINGULARITY_EVIDENCE ?? (mode.startsWith('walk-') ? 'docs/screenshots/milestone-12.3' : mode.startsWith('lab') || mode === 'disk'
  ? 'docs/screenshots/milestone-12.2' : 'docs/screenshots/milestone-12.1a/after')
const selectedPlate = process.argv[3]
const native = process.env.SINGULARITY_SOFTWARE !== '1'
const suffix = native ? 'native' : 'software'
const port = mode === 'benchmark' ? 5188 : 5189
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: native ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
}).catch(async error => {
  await server.close()
  throw error
})
const url = `http://127.0.0.1:${port}/?preview=singularity&audit=1`
const errors = []
await mkdir(output, { recursive: true })

async function setup(viewport = { width: 1440, height: 810 }, reducedMotion = 'reduce', stage = '') {
  const context = await browser.newContext({ viewport, reducedMotion })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const contexts = new WeakSet()
    const objects = { Framebuffer: new Set(), Texture: new Set(), Buffer: new Set(), Program: new Set() }
    for (const [kind, live] of Object.entries(objects)) {
      const create = proto['create' + kind]
      const remove = proto['delete' + kind]
      proto['create' + kind] = function () {
        if (!contexts.has(this)) {
          contexts.add(this)
          this.canvas.addEventListener('webglcontextlost', () => {
            for (const live of Object.values(objects)) live.clear()
          }, { once: true })
        }
        const result = create.call(this)
        if (result) live.add(result)
        return result
      }
      proto['delete' + kind] = function (object) {
        live.delete(object)
        return remove.call(this, object)
      }
    }
    window.singularityGL = () => Object.fromEntries(Object.entries(objects).map(([kind, set]) => [kind, set.size]))
  })
  if (mode === 'film' || mode.endsWith('-film')) {
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect
      const taps = new WeakMap()
      AudioNode.prototype.connect = function (destination, ...ports) {
        if (destination === this.context.destination) {
          let tap = taps.get(this.context)
          if (!tap) {
            tap = this.context.createMediaStreamDestination()
            taps.set(this.context, tap)
            window.singularitySoundtrack = tap.stream
          }
          connect.call(this, tap)
        }
        return connect.call(this, destination, ...ports)
      }
    })
  }
  await page.goto(url + stage)
  await page.waitForFunction(() => window.singularityAudit?.info.render.calls > 0)
  return { context, page }
}

async function play(page, quality) {
  const previous = await page.evaluate(() => singularityAudit.info.render.frame)
  await page.getByLabel('Quality').selectOption(quality)
  const canResume = page.getByRole('button', { name: /Enter preview|Resume/ })
  const began = Date.now()
  await canResume.click()
  await page.waitForFunction(() => window.singularityAudit?.info.render.calls > 0)
  await page.waitForFunction(previous => window.singularityAudit?.info.render.frame > previous + 2, previous)
  return Date.now() - began
}

async function aim(page, position, at) {
  await page.evaluate(({ position, at }) => {
    const { player, motion } = singularityAudit
    if (position) {
      const [x, z] = position
      Object.assign(player, { x, z })
      Object.assign(motion, { y: 0, vy: 0, grounded: true })
    }
    const [x, y, z] = at
    const [cx, cy, cz] = singularityAudit.seat.current?.position ?? [player.x, 1.7, player.z]
    player.yaw = Math.atan2(cx - x, cz - z)
    player.pitch = Math.atan2(y - cy, Math.hypot(x - cx, z - cz))
  }, { position, at })
  await page.waitForTimeout(110)
}

async function capture(page, name) {
  if (mode === 'plates' && selectedPlate && selectedPlate !== name) return
  await page.keyboard.press('p')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save photograph' }).click()
  await (await download).saveAs(`${output}/${name}.png`)
  await page.getByRole('button', { name: 'Close photo mode' }).click()
}

async function walk(page, key, condition, limit = 18000) {
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(condition, null, { timeout: limit })
  } finally {
    await page.keyboard.up(key)
  }
}

async function frameData(page, duration, sample) {
  await page.evaluate(() => {
    const times = []
    const started = performance.now()
    let last
    let raf = requestAnimationFrame(function frame(now) {
      if (last !== undefined) times.push(now - last)
      last = now
      raf = requestAnimationFrame(frame)
    })
    window.finishSingularitySample = () => {
      cancelAnimationFrame(raf)
      const elapsed = performance.now() - started
      times.sort((a, b) => a - b)
      const percentile = p => +times[Math.floor((times.length - 1) * p)].toFixed(2)
      return { elapsedMs: Math.round(elapsed), frames: times.length, fps: +(1000 * times.length / elapsed).toFixed(2),
        median: percentile(.5), p95: percentile(.95), p99: percentile(.99) }
    }
  })
  const started = Date.now()
  await sample()
  await page.waitForTimeout(Math.max(100, duration - (Date.now() - started)))
  return page.evaluate(() => window.finishSingularitySample())
}

async function snapshot(page, label) {
  return page.evaluate(label => {
    const { context: gl, info, player } = singularityAudit
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { label, x: +player.x.toFixed(2), z: +player.z.toFixed(2),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], ...info.memory, ...info.render,
      gpu: singularityGL() }
  }, label)
}

try {
  if (mode === 'walk-plates') {
    const { plates } = await server.ssrLoadModule('/scripts/singularity/walk.mjs')
    await plates({ page: (await setup()).page, play, aim, capture, output, selected: selectedPlate })
  } else if (mode === 'lab-perf' || mode === 'walk-perf') {
    const walk = mode === 'walk-perf'
    const { measure } = walk ? await server.ssrLoadModule('/scripts/singularity/walk.mjs') : await import('./experiments.mjs')
    const file = output + (walk ? '/walk-' : '/labs-') + suffix + '.json'
    const results = []
    if (selectedPlate === 'resume') {
      const saved = JSON.parse(await readFile(file, 'utf8'))
      assert.equal(saved.chrome, browser.version())
      assert.deepEqual(saved.errors, [])
      results.push(...saved.results)
    }
    async function save() {
      const report = { chrome: browser.version(), results, errors }
      await writeFile(file + '.tmp', JSON.stringify(report, null, 2) + '\n')
      await rename(file + '.tmp', file)
    }
    for (const quality of ['low', 'standard', 'high']) {
      let data = results.find(r => r.quality === quality)
      if (data?.unloaded) continue
      if (!data) {
        data = { quality }
        results.push(data)
      }
      const { context, page } = await setup(quality === 'high' ? { width: 1920, height: 1080 }
        : { width: 1280, height: 720 }, 'no-preference')
      await page.getByRole('button', { name: 'Enable ambience' }).click()
      await play(page, quality)
      const start = await snapshot(page, 'start')
      console.log(quality, start.renderer, start.buffer)
      if (native) assert.doesNotMatch(start.renderer, /swiftshader|llvmpipe/i)
      if (data.walkthrough) assert.equal(data.walkthrough.route[0].renderer, start.renderer)
      const duration = quality === 'low' ? 84000 : 30000
      await measure({ page, frameData, snapshot, aim, duration, data, save })
      await save()
      console.log(quality, data.unloaded)
      await context.close()
    }
  } else if (mode === 'lab-active') {
    const { active } = await import('./active.mjs')
    await active({ page: (await setup()).page, play, aim, capture, output })
  } else if (mode === 'labs') {
    const { plates } = await import('./experiments.mjs')
    await plates({ page: (await setup()).page, play, aim, capture, output, selected: selectedPlate })
  } else if (mode === 'disk') {
    const { page } = await setup({ width: 960, height: 540 }, 'reduce', '&stage=celestial')
    for (const preset of ['high', 'standard', 'low']) {
      await play(page, preset)
      await aim(page, [5, -66], [9, 12, -147])
      await capture(page, 'disk-' + preset + '-diagnostic')
      await aim(page, [5, -66], [9, 29, -147])
      await capture(page, 'disk-' + preset + '-natural')
      await page.getByRole('button', { name: 'Pause' }).click()
    }
  } else if (mode === 'plates') {
    const { page } = await setup()
    await play(page, 'high')
    await capture(page, '01-arrival')
    await aim(page, [-2.52, 8.98], [3.1, 4.6, -18])
    await capture(page, '02-revelation')
    const hero = [[-3.1, .2], [0.95, 5.32, -18]]
    await aim(page, [-1.1, -2.15], [0.65, 5.15, -18])
    await capture(page, '03-hero')
    await aim(page, [3.4, -13.1], [-4.2, 5.7, 13.5])
    await capture(page, '04-reverse')
    await aim(page, [3.6, -8.7], [0.7, 5.6, -18])
    await capture(page, '05-glazing')
    await aim(page, [-2.5, -5.45], [-4.35, 1.52, -8.35])
    await capture(page, '06-armillary')
    await aim(page, [4.91, -7.81], [6.82, 1.36, -10.72])
    await capture(page, '07-telescope')
    await aim(page, [2.26, -9.98], [2.26, .53, -11.28])
    await page.getByRole('status').filter({ hasText: 'Sit at the observation bench' }).waitFor()
    await page.keyboard.press('e')
    await page.getByRole('status').filter({ hasText: 'Stand' }).waitFor()
    const seatedTarget = await page.evaluate(() => singularityAudit.seat.current.target)
    await aim(page, null, [9, 12, -147])
    await capture(page, '08-seated')
    if (selectedPlate !== '08-seated') {
      await aim(page, null, seatedTarget)
      await capture(page, '08b-seated-natural')
    }
    await page.keyboard.press('e')
    await aim(page, [-9.01, -5.38], [-10.8, .76, -6.51])
    await capture(page, '09-materials')
    await aim(page, [-5.63, 11.9], [-5.28, 1.74, 9.45])
    await capture(page, '15-arrival-return')
    await aim(page, [-5.25, 1.25], [0, 10.3, -6.1])
    await capture(page, '16-arches')
    await aim(page, [-7.6, 4.8], [-10.82, 4.06, -2.1])
    await capture(page, '17-gallery')
    await aim(page, [0, 8.8], [.75, .02, -11.0])
    await capture(page, '18-inlay-grazing')
    await aim(page, [-4.08, 7.11], [-10.7, 2.88, -3.2])
    await capture(page, '10-chambers')
    await aim(page, [5.72, -.02], [10.7, 2.2, -3.94])
    await capture(page, '10b-departure')
    for (const [index, quality] of ['low', 'standard', 'high'].entries()) {
      await page.getByRole('button', { name: 'Pause' }).click()
      await play(page, quality)
      await aim(page, ...hero)
      await capture(page, `1${index + 1}-quality-${quality}`)
      if (index < 2 && !output.endsWith('/before')) {
        await aim(page, [0, 8.8], [.75, .02, -11.0])
        await capture(page, `18-inlay-grazing-${quality}`)
      }
    }
    if (!output.endsWith('/before')) {
      await aim(page, [.42, -.92], [0, .02, -4.3])
      await capture(page, '20-inlay-close')
    }
    await aim(page, [2.15, -7.08], [0.45, 3.4, -18.1])
    await capture(page, '14-cinematic')
    const lab = await setup({ width: 960, height: 540 }, 'reduce', '&stage=celestial')
    await play(lab.page, 'high')
    await aim(lab.page, [5, -66], [9, 12, -147])
    await capture(lab.page, '19-celestial-close')
    if (!output.endsWith('/before')) {
      await aim(lab.page, [5, -66], [9, 29, -147])
      await capture(lab.page, '19b-celestial-close-natural')
    }
  } else if (mode === 'benchmark') {
    const results = []
    for (const quality of ['low', 'standard', 'high']) {
      const { context, page } = await setup(quality === 'high'
        ? { width: 1920, height: 1080 } : { width: 1280, height: 720 }, 'no-preference')
      const firstObservedFrameMs = await play(page, quality)
      const samples = [await snapshot(page, 'arrival')]
      const duration = quality === 'low' ? Number(process.env.SINGULARITY_LOW_MS ?? 300000) : 15000
      const measured = await frameData(page, duration, async () => {
        await walk(page, 'w', () => singularityAudit.player.z < 13.15)
        await walk(page, 'd', () => singularityAudit.player.x > -2.85)
        await walk(page, 'w', () => singularityAudit.player.z < 2)
        samples.push(await snapshot(page, 'reveal'))
        await walk(page, 'w', () => singularityAudit.player.z < -7.3)
        samples.push(await snapshot(page, 'floor chart'))
        await aim(page, [2.26, -9.98], [2.26, .53, -11.28])
        await page.keyboard.press('e')
        await page.waitForFunction(() => singularityAudit.seat.current !== null)
        samples.push(await snapshot(page, 'seated'))
        if (quality === 'low') {
          const finish = Date.now() + Math.max(0, duration - 18000)
          await page.keyboard.press('e')
          await aim(page, null, [2.26, 1.7, -150])
          while (Date.now() + 28000 < finish) {
            await walk(page, 's', () => singularityAudit.player.z > 6.4)
            await walk(page, 'a', () => singularityAudit.player.x < -2.9)
            await aim(page, null, [-2.95, 4.3, -150])
            await walk(page, 'w', () => singularityAudit.player.z < -7.4)
            await walk(page, 'd', () => singularityAudit.player.x > 2.25)
            await aim(page, null, [2.28, 2.4, -150])
          }
          samples.push(await snapshot(page, 'after repeated floor circuits'))
          await page.waitForTimeout(Math.max(100, finish - Date.now()))
        }
      })
      const cycles = []
      for (let loop = 0; loop < 3; loop++) {
        await page.getByRole('button', { name: 'Pause' }).click()
        await page.getByRole('button', { name: 'Unload preview' }).click()
        await page.waitForFunction(() => !window.singularityAudit && !document.querySelector('canvas'))
        await page.waitForTimeout(650)
        const unloaded = await page.evaluate(() => singularityGL())
        await page.getByLabel('Quality').selectOption(quality)
        await page.getByRole('button', { name: 'Enter preview' }).click()
        await page.waitForFunction(() => window.singularityAudit?.info.render.calls > 0)
        cycles.push({ unloaded, reloaded: await snapshot(page, 'reload') })
      }
      results.push({ quality, firstObservedFrameMs, ...measured, samples, cycles })
      await writeFile(`${output}/observatory-${suffix}.json`,
        JSON.stringify({ chrome: browser.version(), results, errors }, null, 2) + '\n')
      await context.close()
    }
  } else if (mode === 'film' || mode.endsWith('-film')) {
    const { context, page } = await setup({ width: 1280, height: 720 }, 'no-preference')
    await page.getByRole('button', { name: 'Enable ambience' }).click()
    await play(page, mode.endsWith('-film') ? 'standard' : 'high')
    if (mode === 'film') await page.addStyleTag({ content: '.singularity-toolbar, .reticle, .prompt { visibility: hidden }' })
    const cdp = await context.newCDPSession(page)
    const frames = [], times = []
    cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
      frames.push(Buffer.from(data, 'base64'))
      times.push(Date.now())
      void cdp.send('Page.screencastFrameAck', { sessionId })
    })
    await page.evaluate(() => {
      const recorder = new MediaRecorder(window.singularitySoundtrack, { mimeType: 'audio/webm;codecs=opus' })
      const packets = []
      recorder.ondataavailable = event => packets.push(event.data)
      recorder.start()
      window.finishSingularityAudio = () => new Promise((resolve, reject) => {
        recorder.onstop = () => {
          const reader = new FileReader()
          reader.onerror = () => reject(reader.error)
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(packets))
        }
        recorder.stop()
      })
    })
    const start = Date.now()
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 1280, maxHeight: 720 })
    if (mode === 'walk-film') {
      const { tour } = await server.ssrLoadModule('/scripts/singularity/walk.mjs')
      await tour(page,true,async label=>console.log(label,(Date.now()-start)/1000))
    } else if (mode === 'lab-film') {
      const { tour } = await import('./experiments.mjs')
      await tour(page, true, async label => console.log(label, (Date.now() - start) / 1000))
    } else {
      await walk(page, 'w', () => singularityAudit.player.z < 13.15)
      await walk(page, 'd', () => singularityAudit.player.x > -2.83)
      await walk(page, 'w', () => singularityAudit.player.z < 3)
      await page.waitForTimeout(1000)
      await walk(page, 'd', () => singularityAudit.player.x > 2.23)
      await walk(page, 'w', () => singularityAudit.player.z < -9.9)
      const turnStart = Date.now()
      while (Date.now() - turnStart < 850) {
        const p = Math.min(1, (Date.now() - turnStart) / 750)
        await page.evaluate(p => { singularityAudit.player.pitch = -.71 * p }, p)
        await page.waitForTimeout(28)
      }
      await page.keyboard.press('e')
      await page.waitForFunction(() => singularityAudit.seat.current !== null)
      await page.waitForTimeout(3500)
    }
    await cdp.send('Page.stopScreencast')
    const duration = Date.now() - start
    const audio = await page.evaluate(() => window.finishSingularityAudio())
    assert.ok(frames.length > 100 && audio.length > 3000)
    const temporary = await mkdtemp(join(tmpdir(), 'singularity-audio-'))
    try {
      const audioPath = join(temporary, 'ambience.webm')
      await writeFile(audioPath, Buffer.from(audio, 'base64'))
      // Hold each actual screencast frame to the next wall timestamp for audio sync.
      let j = 0
      const aligned = Array.from({ length: Math.round(duration * .024) }, (_, i) => {
        while (j + 1 < times.length && times[j + 1] - start <= i * 1000 / 24) j++
        return frames[j]
      })
      console.log({ duration, images: frames.length, encoded: aligned.length })
      await context.close()
      await encodeFilm(aligned, output + (mode === 'walk-film' ? '/last-experiment.webm' : mode === 'lab-film' ? '/laws-of-reality.webm' : '/arrival-to-observation.webm'), duration, audioPath)
    } finally {
      await rm(temporary, { recursive: true })
    }
  } else {
    throw new Error(`Unknown review mode: ${mode}`)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
