import { expect, test, type Page } from '@playwright/test'
import type { Camera, Mesh, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import type { Player, PlayerMotion } from '../src/game/core/player'
import type { SeatView } from '../src/game/worlds/types'
import { PROGRESS_KEY } from '../src/game/state/progress'

type Audit = {
  player: Player
  motion: PlayerMotion
  camera: Camera
  scene: Scene
  info: WebGLRenderer['info']
  seat: { current: SeatView | null }
}

declare global {
  interface Window {
    singularityAudit?: Audit
    singularityAudioContexts?: AudioContext[]
  }
}

const dev = process.env.ARTIFACT_PREVIEW === '1'
const open = async (page: Page, stage = '') => {
  await page.goto('/?preview=singularity&audit=1' + stage)
  await page.getByRole('button', { name: 'Enter preview' }).click()
  await expect.poll(() => page.evaluate(() => window.singularityAudit?.info.render.calls ?? 0)).toBeGreaterThan(0)
}

test('keeps the Singularity URL and save IDs out of the production journey', async ({ page }) => {
  test.skip(dev, 'Runs against the production build')
  for (const suffix of ['', '&stage=celestial']) {
    const scripts: string[] = []
    const record = (request: { resourceType(): string; url(): string }) => {
      if (request.resourceType() === 'script') scripts.push(request.url())
    }
    page.on('request', record)
    await page.goto('/?preview=singularity&audit=1' + suffix)
    await expect(page.getByRole('button', { name: 'Enter Signal' })).toBeEnabled()
    expect(await page.evaluate(() => window.singularityAudit)).toBeUndefined()
    expect(scripts.every(url => !/singularity|blackHole/i.test(url))).toBe(true)
    page.off('request', record)
  }
})

test('reuses locomotion, short-range inspection, seat look, photo, resize and preview teardown', async ({ page }) => {
  test.skip(!dev, 'Requires the Vite development-only entry')
  test.setTimeout(75000)
  await page.addInitScript(key => localStorage.setItem(key, '{"version":1,"currentWorldId":"receiver"}'), PROGRESS_KEY)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await open(page)
  await page.keyboard.down('KeyW')
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.player.z), { timeout: 10000 }).toBeLessThan(19)
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Space')
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.motion.y)).toBeGreaterThan(.1)
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.motion.grounded)).toBe(true)
  await page.keyboard.press('KeyR')
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.player.z)).toBeCloseTo(21.9)
  await page.getByRole('button', { name: 'Capture mouse' }).click()
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS')
  await page.mouse.move(610, 345, { steps: 3 })
  await expect.poll(() => page.evaluate(() => Math.abs(window.singularityAudit!.player.yaw))).toBeGreaterThan(.02)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull()
  await page.getByLabel('Quality').selectOption('high')
  await page.setViewportSize({ width: 1040, height: 620 })
  await expect.poll(() => page.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).width)).toBe(1040)
  await page.getByRole('button', { name: 'Resume' }).click()

  await page.evaluate(() => {
    const { player } = window.singularityAudit!
    Object.assign(player, { x: 2.25, z: -9.98, yaw: 0, pitch: -.73 })
  })
  await expect(page.getByRole('status')).toHaveText(/Sit at the observation bench/)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('status')).toHaveText(/Stand/)
  const before = await page.evaluate(() => window.singularityAudit!.camera.quaternion.toArray())
  await page.mouse.move(512, 310)
  await page.mouse.down()
  await page.mouse.move(616, 331, { steps: 4 })
  await page.mouse.up()
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.camera.quaternion.toArray())).not.toEqual(before)

  await page.keyboard.press('KeyP')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save photograph' }).click()
  expect((await download).suggestedFilename()).toMatch(/^the-lost-signal-singularity-.*\.png$/)
  await page.getByRole('button', { name: 'Close photo mode' }).click()
  await page.keyboard.press('KeyE')
  await expect.poll(() => page.evaluate(() => window.singularityAudit!.seat.current)).toBeNull()

  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Unload preview' }).click()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.singularityAudit)).toBeUndefined()
  await page.getByRole('button', { name: 'Enter preview' }).click()
  await expect.poll(() => page.evaluate(() => window.singularityAudit?.info.memory.geometries)).toBe(9)
  expect(await page.evaluate(key => localStorage.getItem(key), PROGRESS_KEY))
    .toBe('{"version":1,"currentWorldId":"receiver"}')
  expect(errors).toEqual([])
})

test('holds shader time under reduced motion and stops frames while hidden', async ({ page }) => {
  test.skip(!dev, 'Requires the Vite development-only entry')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '&stage=celestial')
  const read = () => page.evaluate(() => {
    const { scene, info } = window.singularityAudit!
    const mesh = scene.children.find(child => 'material' in child) as Mesh
    const material = mesh.material as ShaderMaterial
    return { drift: material.uniforms.drift.value as number, frames: info.render.frame }
  })
  expect((await read()).drift).toBe(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => (await read()).drift).toBeGreaterThan(0)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  const frozen = await read()
  await page.waitForTimeout(250)
  expect(await read()).toEqual(frozen)
})

test('releases and recreates the isolated celestial canvas through repeated preview loads', async ({ page }) => {
  test.skip(!dev, 'Requires the Vite development-only entry')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await open(page, '&stage=celestial')
  for (const quality of ['low', 'standard', 'high']) {
    await page.getByRole('button', { name: 'Pause' }).click()
    await page.getByRole('button', { name: 'Unload preview' }).click()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(await page.evaluate(() => window.singularityAudit)).toBeUndefined()
    await page.getByLabel('Quality').selectOption(quality)
    await page.getByRole('button', { name: 'Enter preview' }).click()
    await expect.poll(() => page.evaluate(() => window.singularityAudit?.info.render.calls)).toBe(1)
    expect(await page.evaluate(() => window.singularityAudit?.info.memory.geometries)).toBe(1)
  }
  expect(errors).toEqual([])
})

test('keeps ambience gesture-owned and closes its context on mute and unload', async ({ page }) => {
  test.skip(!dev, 'Requires the Vite development-only entry')
  await page.addInitScript(() => {
    const contexts: AudioContext[] = []
    window.singularityAudioContexts = contexts
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        contexts.push(this)
      }
    }
  })
  const active = () => page.evaluate(() => window.singularityAudioContexts?.filter(ctx => ctx.state !== 'closed').length)
  await open(page)
  expect(await active()).toBe(0)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Enable ambience' }).click()
  await expect.poll(active).toBe(1)
  await page.getByLabel('Ambience volume').fill('0.25')
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'Pause' }).click()
  expect(await active()).toBe(1)
  await page.getByRole('button', { name: 'Mute ambience' }).click()
  await expect.poll(active).toBe(0)
  await page.getByRole('button', { name: 'Enable ambience' }).click()
  await page.getByRole('button', { name: 'Unload preview' }).click()
  await expect.poll(active).toBe(0)
})

test.describe('touch preview', () => {
  test.use({ viewport: { width: 412, height: 775 }, hasTouch: true, isMobile: true })

  test('responds to the touch stick, drag look and jump', async ({ page }) => {
    test.skip(!dev, 'Requires the Vite development-only entry')
    await open(page)
    await expect(page.getByRole('button', { name: 'Jump' })).toBeVisible()
    await page.getByRole('button', { name: 'Jump' }).tap()
    await expect.poll(() => page.evaluate(() => window.singularityAudit!.motion.y)).toBeGreaterThan(.04)
    const stick = await page.locator('.move-stick').boundingBox()
    expect(stick).not.toBeNull()
    const client = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
    const x = Math.round(stick!.x + stick!.width / 2)
    const y = Math.round(stick!.y + stick!.height / 2)
    await touch('touchStart', x, y)
    await touch('touchMove', x, y - 33)
    await expect.poll(() => page.evaluate(() => window.singularityAudit!.player.z)).toBeLessThan(21.4)
    await touch('touchEnd')
    await touch('touchStart', 272, 354)
    await touch('touchMove', 320, 375)
    await touch('touchEnd')
    await expect.poll(() => page.evaluate(() => Math.abs(window.singularityAudit!.player.yaw))).toBeGreaterThan(.04)
    await client.detach()
  })

  test('offers photography through the touch toolbar', async ({ page }) => {
    test.skip(!dev, 'Requires the Vite development-only entry')
    await open(page)
    await page.getByRole('button', { name: 'Photo' }).tap()
    await expect(page.getByRole('button', { name: 'Save photograph' })).toBeVisible()
  })
})
