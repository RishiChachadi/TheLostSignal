import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { writeFile } from 'node:fs/promises'

const folder = 'docs/screenshots/milestone-11.1/'
const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errors.push(m.text())
  })
  page.on('request', (req) => {
    if (!req.url().startsWith('http://127.0.0.1:5181/') && !req.url().startsWith('data:')) errors.push(req.url())
  })
  await page.addInitScript(() => {
    localStorage.setItem('lost-signal:settings:v1', JSON.stringify({ quality: 'high' }))
    window.audio = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        audio.push(this)
      }
    }
  })
  await page.goto('http://127.0.0.1:5181/?preview=anomaly')
  const ready = () =>
    page.waitForFunction(
      () => window.streetPose && window.streetInfo?.render.triangles > 10000,
      {},
      { timeout: 60000 },
    )
  await ready()
  await page.waitForLoadState('networkidle')
  const stats = () =>
    page.evaluate(() => ({
      memory: streetInfo.memory,
      render: streetInfo.render,
      programs: streetInfo.programs.length,
    }))
  const capture = async (name, x, z, yaw, pitch) => {
    if (x != null) await page.evaluate((p) => Object.assign(streetPose, p), { x, z, yaw, pitch })
    await page.waitForTimeout(420)
    await page.screenshot({ path: folder + name + '.png' })
  }
  console.log('High', await stats())
  await capture('hero-high')
  await page.setViewportSize({ width: 1440, height: 810 })
  for (const view of [
    ['reverse', 0, -31, 3.11, 0.078],
    ['stair', -0.4, -25.03, -1.035, 0.13],
    ['road', 0.24, -3.33, 0.094, -0.59],
    ['alley', -1.67, -17, 1.57, 0.05],
    ['junction', 0, -39.24, 0.12, 0.062],
    ['bicycle', -0.93, -5.2, 1.14, -0.34],
    ['entrance', 0.63, -4.08, -1.29, -0.096],
    ['vending', 0.61, -9.56, -1.18, -0.24],
    ['utilities', 0.47, -4.84, 0.48, 0.85],
    ['facade', -1.36, -6.76, -1.87, 0.43],
    ['cinematic', -0.94, -0.36, -0.158, 0.043],
  ])
    await capture(...view)
  await page.keyboard.press('r')
  for (const [key, name] of [
    ['3', 'high'],
    ['2', 'standard'],
    ['1', 'low'],
  ]) {
    await page.keyboard.press(key)
    await page.waitForTimeout(1500)
    await capture(name)
    console.log(name, await stats())
  }
  await page.keyboard.down('w')
  await page.keyboard.press('Space')
  await page.waitForTimeout(900)
  await page.keyboard.up('w')
  assert.ok(await page.evaluate(() => streetPose.z < -0.1))
  await page.keyboard.press('r')
  await page.mouse.click(550, 337)
  await page.waitForFunction(() => document.pointerLockElement)
  await page.mouse.move(660, 367)
  await page.waitForTimeout(160)
  assert.ok(await page.evaluate(() => Math.abs(streetPose.yaw) > 0.04))
  const cycles = []
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('m')
    await page.waitForFunction(() => audio.at(-1)?.state === 'running')
    await page.keyboard.press('Escape')
    await page.waitForFunction(
      () => !window.streetPose && !document.pointerLockElement && audio.every((a) => a.state === 'closed'),
    )
    await page.waitForTimeout(550)
    const off = await stats()
    await page.keyboard.press('Enter')
    await ready()
    await page.waitForTimeout(650)
    const on = await stats()
    cycles.push({ off: off.memory, on: on.memory, programs: on.programs })
    console.log(cycles.at(-1))
  }
  assert.deepEqual(cycles[3], cycles[1])
  assert.deepEqual(cycles[3].off, { geometries: 1, textures: 0 })
  assert.deepEqual(
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lost-signal:'))),
    ['lost-signal:settings:v1'],
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await ready()
  assert.equal((await stats()).render.lines, 0)
  assert.deepEqual(errors, [])
  await writeFile(folder + 'cycles.json', JSON.stringify(cycles, null, 2) + '\n')
} finally {
  await browser.close()
  await server.close()
}
