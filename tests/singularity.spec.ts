import { dialX, hallZ, seatPoint, walk as promenadePoint } from '../src/game/worlds/singularity/horizon'
import { expect, test, type Page } from '@playwright/test'
import type { Camera, Mesh, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import type { Player, PlayerMotion } from '../src/game/core/player'
import type { Instruments } from '../src/game/worlds/singularity/labs'
import type { SeatView } from '../src/game/worlds/types'
import { PROGRESS_KEY } from '../src/game/state/progress'

type Audit = {
  instruments: Instruments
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

const desks = [
  [-23, -9.52, 0, 'Compare clocks'],
  [-19.68, -2.2, Math.PI / 2, 'Operate optical bench'],
  [-19.38, 8.9, Math.PI / 2, 'Release pendulums'],
] as const

async function faceDesk(page: Page, index: number) {
  const [x, z, yaw, prompt] = desks[index]
  await page.evaluate(([x, z, yaw]) => {
    Object.assign(window.singularityAudit!.player, { x, z, yaw, pitch: -.37 })
  }, [x, z, yaw])
  await expect(page.locator('.prompt')).toContainText(prompt)
}

test('operates all labs, restores capture, persists only optional preview discoveries', async ({ page }) => {
  test.skip(!dev, 'Laboratory preview only')
  test.setTimeout(110000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await open(page)
  const dialog = page.getByRole('dialog')
  const button = (name: string) => dialog.getByRole('button', { name, exact: true })
  const pose = () => page.evaluate(() => ({ ...window.singularityAudit!.player }))
  const lock = () => page.evaluate(() => Boolean(document.pointerLockElement))
  for (let i = 0; i < desks.length; i++) {
    await faceDesk(page, i)
    if (i === 0) {
      await page.getByText('Capture mouse').click()
      await expect.poll(lock).toBe(true)
    }
    const before = await pose()
    await page.keyboard.press('e')
    await expect(dialog).toBeVisible()
    await expect.poll(lock).toBe(false)
    for (let j = 0; j < 3; j++) {
      await button('Quick demo').click()
      await button('Pause').click()
      await button('Reset').click()
      await button('Resume').click()
    }
    if (i === 0) {
      await button('0.6c').click()
      await expect(dialog).toContainText('1.2500')
      await button('Gravity').click()
      await page.getByLabel('Radius').press('Home')
      await expect(dialog).toContainText('1.01')
    } else if (i === 1) {
      await button('One slit').click()
      await button('Two slits').click()
      await page.getByLabel('Wavelength').fill('650')
      await page.getByLabel('Slit width').fill('42')
      await page.getByLabel('Separation').fill('75')
      await page.getByLabel('Path distinguishability').press('End')
      await page.getByLabel('Detection rate').fill('5000')
      await expect(dialog).toContainText('/ 32768 hits')
    } else {
      await button('Identical').click()
      await button('Trails on').click()
      await page.getByLabel('Upper angle', { exact: true }).fill('101')
      await page.getByLabel('Lower angle').fill('52')
      await page.getByLabel('Playback').selectOption('0.25')
      await button('Quick demo').click()
      await expect(button('Inspect anomalous record')).toBeVisible({ timeout: 25000 })
    }
    if (i === 2) await page.waitForFunction(() => window.singularityAudit!.instruments.chaos.distance > .9)
    await button('Pause').click()
    const physics = () => page.evaluate(() => {
      const { relativity: r, quantum: q, chaos: c } = window.singularityAudit!.instruments
      return [r.t, r.tau, r.rate, q.count, q.version, ...q.points.subarray(0, 32),
        c.t, c.distance, ...c.a, ...c.b, c.head, ...c.history]
    })
    const frozen = await physics()
    await button('Inspect anomalous record').click()
    expect(await physics()).toEqual(frozen)
    await expect(dialog).toContainText('fictional observation')
    if (i === 1) await page.keyboard.press('Escape')
    else await button('Step away').click()
    await expect(dialog).toHaveCount(0)
    expect(await pose()).toEqual(before)
    if (i === 0) {
      await expect.poll(lock).toBe(true)
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Resume' }).click()
    }
  }
  await page.reload()
  await page.getByRole('button', { name: 'Archive · 3' }).click()
  await expect(page.getByText('Fictional anomaly', { exact: true })).toHaveCount(3)
  expect(await page.evaluate(key => localStorage.getItem(key), PROGRESS_KEY)).toBeNull()
  expect(errors).toEqual([])
})

test.describe('touch instruments', () => {
  test.use({ viewport: { width: 412, height: 775 }, hasTouch: true, isMobile: true })
  test('opens and dismisses each desk with taps', async ({ page }) => {
    test.skip(!dev, 'Laboratory preview only')
    test.setTimeout(75000)
    await open(page)
    for (let i = 0; i < desks.length; i++) {
      await faceDesk(page, i)
      await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
      await page.getByRole('button', { name: 'Quick demo' }).tap()
      await page.getByRole('button', { name: 'Pause', exact: true }).tap()
      await page.getByRole('button', { name: 'Step away' }).tap()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  })
})

test('freezes a live exposure on hide and closes the lab audio graph', async ({ page }) => {
  test.skip(!dev, 'Laboratory preview only')
  test.setTimeout(60000)
  await page.addInitScript(() => {
    window.singularityAudioContexts = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.singularityAudioContexts!.push(this)
      }
    }
  })
  const contexts = () => page.evaluate(() => window.singularityAudioContexts!.filter(c => c.state !== 'closed').length)
  await page.goto('/?preview=singularity&audit=1')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Enable ambience')
  await click('Enter preview')
  await faceDesk(page, 1)
  await page.keyboard.press('e')
  await click('Quick demo')
  const count = () => page.evaluate(() => window.singularityAudit!.instruments.quantum.count)
  await expect.poll(count).toBeGreaterThan(50)
  await expect.poll(contexts).toBe(1)
  const hide = (hidden: boolean) => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await hide(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(contexts).toBe(0)
  const frozen = await count()
  await page.waitForTimeout(350)
  expect(await count()).toBe(frozen)
  await hide(false)
  await click('Resume')
  await expect.poll(count).toBeGreaterThan(frozen)
  await expect.poll(contexts).toBe(1)
  await click('Pause')
  await click('Unload preview')
  await expect.poll(contexts).toBe(0)
  await expect(page.locator('canvas')).toHaveCount(0)
})

async function faceTransit(page: Page) {
  await page.evaluate(
    ([x, z]) => {
      Object.assign(window.singularityAudit!.player, { x, z, yaw: Math.PI / 2, pitch: 0 })
    },
    [dialX + 2.22, hallZ],
  )
  await expect(page.locator('.prompt')).toContainText('Inspect the transit instrument')
}

test('rests on the walk, photographs the lens and returns to the standing pose', async ({ page }) => {
  test.skip(!dev, 'Requires the development preview')
  await open(page)
  const [x, , z] = promenadePoint(84, -1.29)
  await page.evaluate(
    ([x, z, dx, dz]) => {
      Object.assign(window.singularityAudit!.player, { x, z, yaw: Math.atan2(x - dx, z - dz), pitch: -0.72 })
    },
    [x, z, seatPoint[0], seatPoint[2]],
  )
  await expect(page.locator('.prompt')).toContainText('meridian bench')
  await page.keyboard.press('e')
  const camera = () => page.evaluate(() => window.singularityAudit!.camera.position.toArray())
  await expect.poll(camera).toEqual([...seatPoint])
  await page.keyboard.press('p')
  const saved = page.waitForEvent('download')
  await page.getByText('Save photograph').click()
  expect((await saved).suggestedFilename()).toMatch(/singularity.*png/)
  await page.getByText('Close photo mode').click()
  await page.keyboard.press('e')
  await expect.poll(camera).toEqual([x, 1.7, z])
  await page.keyboard.press('Escape')
  await page.getByText('Resume').click()
  await expect.poll(camera).toEqual([x, 1.7, z])
  await page.keyboard.press('r')
  await expect.poll(camera).toEqual([-5.7, 1.7, 21.9])
})

test('aligns, cancels, repeats and leaves the preview boundary with keyboard and mouse', async ({ page }) => {
  test.skip(!dev, 'Requires the development preview')
  test.setTimeout(60000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page)
  await faceTransit(page)
  const pose = () => page.evaluate(() => ({ ...window.singularityAudit!.player }))
  const before = await pose()
  const dialog = page.getByRole('dialog', { name: 'The Last Experiment' })
  const begin = dialog.getByText('Begin the last experiment')
  await page.keyboard.press('e')
  await expect(dialog).toContainText('Aligning')
  await expect(begin).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  for (let i = 0; i < 2; i++) {
    if (i === 0) await page.getByRole('button', { name: 'Inspect', exact: true }).click()
    else await page.keyboard.press('e')
    await expect(begin).toBeVisible({ timeout: 10000 })
    await expect(dialog).toContainText('measurement continued')
    if (i === 0) await begin.click()
    else {
      await begin.focus()
      await page.keyboard.press('Enter')
    }
    await expect(dialog).toContainText('development preview ends here')
    await expect(begin).toHaveCount(0)
    await dialog.getByText('Step away').click()
    await expect(dialog).toHaveCount(0)
    expect(await pose()).toEqual(before)
  }
  await page.keyboard.down('s')
  await expect.poll(async () => (await pose()).x).toBeGreaterThan(before.x + 0.45)
  await page.keyboard.up('s')
  await page.getByText('Pause', { exact: true }).click()
  await expect(page.getByText('Archive · 0')).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), PROGRESS_KEY)).toBeNull()
  expect(errors).toEqual([])
})

test.describe('touch transit', () => {
  test.use({ viewport: { width: 412, height: 775 }, hasTouch: true, isMobile: true })
  test('skips mechanical motion and permits repeat activation by touch', async ({ page }) => {
    test.skip(!dev, 'Requires the development preview')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    await faceTransit(page)
    for (let i = 0; i < 2; i++) {
      await page.getByRole('button', { name: 'Inspect', exact: true }).tap()
      const begin = page.getByText('Begin the last experiment')
      await expect(begin).toBeVisible({ timeout: 1500 })
      await begin.tap()
      await expect(page.getByRole('dialog')).toContainText('keep exploring')
      await page.getByText('Step away').tap()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  })
})
