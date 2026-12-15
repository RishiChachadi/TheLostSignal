import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { preview } from 'vite'
import { chromium } from 'playwright'

const folder = process.env.ANOMALY_EVIDENCE_DIR || '/tmp/TheLostSignal-M11.5-Evidence'
await mkdir(folder, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4181, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] })
try {
  const context = await browser.newContext({
    viewport: { width: 960, height: 540 },
  })
  await context.addInitScript(() => {
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ debug: true, quality: 'low' }))
    localStorage.setItem('lost-signal:world-progress:v1', JSON.stringify({
      version: 1, currentWorldId: 'cold-storage', currentSpawnId: 'departure-return',
      unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage'],
      worldDiscoveries: { 'cold-storage': ['cold-restoration-bench', 'cold-mountain-overlook'] },
      returnSpawns: {},
    }))
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { value: undefined })
    const connect = AudioNode.prototype.connect
    window.captureAudio = null
    AudioNode.prototype.connect = function (destination, ...ports) {
      if (destination === this.context.destination) {
        if (captureAudio?.context !== this.context) captureAudio = this.context.createMediaStreamDestination()
        connect.call(this, captureAudio)
      }
      return connect.call(this, destination, ...ports)
    }
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('http://127.0.0.1:4181/')
  await page.getByRole('button', { name: 'Enter Signal' }).click()
  await page.getByRole('button', { name: 'Continue with drag look' }).click()
  const diagnostics = page.getByTestId('diagnostics')
  await diagnostics.waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Station ambience and interaction sounds').check()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.addStyleTag({ content: '.debug,.entry-controls,.reticle,.touch-pause,.prompt{opacity:0!important}' })
  // Cold Storage return spawn faces west. Turn east with real drag input.
  for (const dx of [280, 280, 285]) {
    await page.mouse.move(420, 270)
    await page.mouse.down()
    await page.mouse.move(420 + dx, 270)
    await page.mouse.up()
  }
  const record = (audio) => page.evaluate((audio) => {
    const stream = document.querySelector('canvas').captureStream(20)
    if (audio) stream.addTrack(captureAudio.stream.getAudioTracks()[0])
    const recorder = new MediaRecorder(stream, { mimeType: audio ? 'video/webm;codecs=vp8,opus' : 'video/webm;codecs=vp8', videoBitsPerSecond: 660000 })
    const chunks = []
    recorder.ondataavailable = event => chunks.push(event.data)
    window.finishFilm = () => new Promise(resolve => {
      recorder.onstop = () => {
        const file = new FileReader()
        file.onload = () => resolve(file.result.split(',')[1])
        file.readAsDataURL(new Blob(chunks))
      }
      recorder.stop()
    })
    recorder.start()
  }, audio)
  const finish = async (name) => {
    const film = await page.evaluate(() => finishFilm())
    await writeFile(join(folder, name), Buffer.from(film, 'base64'))
  }
  await record(false)
  await page.keyboard.down('KeyW')
  await page.waitForFunction(() => document.querySelector('.debug')?.dataset.world === 'anomaly', null, { timeout: 40000 })
  await page.keyboard.up('KeyW')
  await page.waitForFunction(() => captureAudio?.context.state === 'running')
  await page.waitForTimeout(800)
  await finish('production-transition.webm')
  await record(true)
  const walk = async z => {
    await page.keyboard.down('KeyW')
    await page.waitForFunction(z => {
      const text = document.querySelector('.debug')?.textContent ?? ''
      const match = text.match(/Z (-?[\d.]+)/)
      return match && Number(match[1]) < z
    }, z, { timeout: 85000 })
    await page.keyboard.up('KeyW')
  }
  for (const z of [-48, -130, -205, -300, -421, -501]) {
    await walk(z)
    await page.waitForTimeout(1500)
    console.log('Filmed through chart Z', z)
  }
  await finish('production-chapter.webm')
  await context.close()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
