import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { aim, approachArtifact, approachReceiver, enterWithDrag, forwardUntil, installDragMode, openArtifact } from './receiver-controls'

async function measure(page: Page, milliseconds: number) {
  return page.evaluate(async (milliseconds) => {
    const taps: { context: AudioContext; analyser: AnalyserNode }[] = Reflect.get(window, 'receiverAudioTaps')
    const samples = new Float32Array(2048)
    const end = performance.now() + milliseconds
    let peak = 0
    let energy = 0
    let seen = 0
    while (performance.now() < end) {
      for (const { context, analyser } of taps) {
        if (context.state !== 'running') continue
        analyser.getFloatTimeDomainData(samples)
        for (const sample of samples) {
          peak = Math.max(peak, Math.abs(sample))
          energy += sample * sample
          seen++
        }
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 35))
    }
    return { peak, rms: seen ? Math.sqrt(energy / seen) : 0 }
  }, milliseconds)
}

test('reviews the synthesized audio mix in the browser', async ({ page }) => {
  test.skip(process.env.RECEIVER_AUDIO_REVIEW !== '1')
  test.setTimeout(90_000)
  await installDragMode(page)
  await page.addInitScript(() => {
    const taps: { context: AudioContext; analyser: AnalyserNode }[] = []
    Object.assign(window, { receiverAudioTaps: taps })
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (this: AudioNode, destination: AudioNode | AudioParam, ...ports: number[]) {
      const result = Reflect.apply(connect, this, [destination, ...ports])
      if (destination instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 2048
        Reflect.apply(connect, this, [analyser])
        taps.push({ context: this.context, analyser })
      }
      return result
    } as typeof connect
  })

  await page.goto('/')
  await enterWithDrag(page)
  const muted = await measure(page, 350)
  expect(muted.peak).toBe(0)

  await approachReceiver(page)
  await page.keyboard.press('KeyE')
  const radio = page.getByRole('region', { name: 'Receiver controls' })
  const frequency = radio.getByRole('slider', { name: 'Frequency' })
  for (let step = 0; step < 15; step++) await frequency.press('ArrowRight')
  await radio.getByRole('button', { name: 'Enable radio audio' }).click()
  await expect(radio.getByRole('button', { name: 'Mute radio audio' })).toBeVisible()
  const radioMix = await measure(page, 650)
  await radio.getByRole('button', { name: 'Leave receiver' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.waitForTimeout(250)
  const stationIdle = await measure(page, 650)

  await approachArtifact(page, 'The Impossible Deck', [-4.57, 0.877, -1.16])
  const paperPromise = measure(page, 480)
  const deck = await openArtifact(page, 'The Impossible Deck')
  const paper = await paperPromise
  const inspectionIdle = await measure(page, 350)
  const shufflePromise = measure(page, 650)
  await deck.getByRole('button', { name: 'Shuffle deck', exact: true }).click()
  const shuffle = await shufflePromise
  await deck.getByRole('button', { name: 'Return to exploration' }).click()

  await aim(page, -Math.PI / 2)
  const footstepsPromise = measure(page, 800)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(460)
  await page.keyboard.up('KeyW')
  const footsteps = await footstepsPromise
  await aim(page, Math.PI / 2)
  // Leave clearance from the desk while the 250 ms diagnostics catch up with movement.
  await forwardUntil(page, ({ x }) => x <= -3.28)
  await aim(page, Math.PI)
  await forwardUntil(page, ({ z }) => z >= -0.93)
  await approachArtifact(page, 'Somewhere by the Sea', [-4.51, 0.851, -0.42])
  const oceanPromise = measure(page, 2200)
  await openArtifact(page, 'Somewhere by the Sea')
  const postcard = await oceanPromise

  expect(inspectionIdle.peak).toBeLessThan(stationIdle.peak)
  expect(shuffle.peak).toBeGreaterThan(inspectionIdle.peak)
  const measurements = { muted, radioMix, stationIdle, inspectionIdle, paper, shuffle, footsteps, postcard }
  for (const [stage, level] of Object.entries(measurements)) {
    if (stage !== 'muted') expect(level.peak, stage).toBeGreaterThan(0)
    expect(level.peak, stage).toBeLessThan(1)
  }
  const output = process.env.RECEIVER_EVIDENCE_DIR ?? 'docs/screenshots/milestone-07'
  await mkdir(output, { recursive: true })
  await writeFile(`${output}/audio-levels.json`, JSON.stringify({
    method: 'Browser time-domain taps at the outgoing gain of each active graph. Digital full scale is 1.',
    measurements,
  }, null, 2) + '\n')
})
