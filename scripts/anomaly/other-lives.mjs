import { createServer } from 'vite'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { writeFile } from 'node:fs/promises'

const folder = 'docs/screenshots/milestone-11.2/'
const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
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
  await page.keyboard.press('h')
  await page.keyboard.press('c')
  await capture('commercial-high')
  for (const v of [
    ['intersection', 0, -42.3, 0, 0.063],
    ['record-exterior', 0.54, -51.14, 1.177, 0.143],
    ['record-a', -0.83, -52.15, 1.302, -0.106],
    ['record-b', -1.6, -54.15, 1.896, -0.142],
    ['family', 2.057, -57.65, 1.47, 0.429],
    ['ocean', -1.34, -56.04, -1.47, 0.471],
    ['cosmic', -6.27, -68.19, 1.553, -0.061],
    ['alley', -2.24, -68.26, 1.54, 0.024],
    ['road', 0.27, -50.316, 0.762, -0.292],
    ['station', 0.31, -95.83, 0.044, 0.167],
    ['cinematic', -0.86, -50.16, -0.03, 0.109],
  ])
    await capture(...v)

  await page.keyboard.press('c')
  await page.keyboard.press('1')
  await page.waitForTimeout(2100)
  await capture('commercial-low')
  await page.keyboard.press('h')
  for (const [id, x, z, yaw, pitch] of [
    ['records', -0.83, -52.15, 1.302, -0.106],
    ['family', 2.057, -57.65, 1.47, 0.429],
    ['sea', -1.34, -56.04, -1.47, 0.471],
    ['space', -6.27, -68.19, 1.553, -0.061],
  ]) {
    await page.evaluate((p) => Object.assign(streetPose, p), { x, z, yaw, pitch })
    await page.waitForTimeout(450)
    await page.keyboard.press('e')
    await page.waitForFunction(
      (id) => localStorage.getItem('lost-signal:anomaly-preview:v1')?.includes('anomaly-' + id),
      id,
      { timeout: 4000 },
    )
    console.log(id)
  }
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
    await page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('lost-signal:'))
        .sort(),
    ),
    ['lost-signal:settings:v1', 'lost-signal:anomaly-preview:v1'].sort(),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await ready()
  assert.equal((await stats()).render.lines, 0)
  await page.keyboard.press('Escape')
  await page.getByRole('region', { name: 'Window archive' }).waitFor()
  assert.equal(await page.locator('section strong').count(), 4)
  assert.deepEqual(errors, [])
  await writeFile(folder + 'cycles.json', JSON.stringify(cycles, null, 2) + '\n')
} finally {
  await browser.close()
  await server.close()
}
