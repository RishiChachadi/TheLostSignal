import { navigation, poses } from './experiments.mjs'
import { strict as assert } from 'node:assert'
import { walk, hallZ, dialX, hallX, eastDoor, seatPoint } from '../../src/game/worlds/singularity/horizon.ts'
const pos = ([x, , z]) => [x, z]
const hole = [9, 29, -147]
const hero = [pos(walk(91)), [56, 4, -71]]
const hall = [
  [hallX - 2, hallZ],
  [15, 5.9, hallZ],
]
const close = [
  [dialX + 2.21, hallZ],
  [dialX, 1.52, hallZ],
]
const exterior = {
  entrance: [
    [4.35, -4.7],
    [11, 2.23, eastDoor],
  ],
  reveal: [
    [15.48, eastDoor],
    [36, 3.4, eastDoor],
  ],
  hero,
  observatory: [pos(walk(27, 1.96)), [0, 8, -4]],
  shadow: [pos(walk(110.1, 2.45)), hole],
  'side-bay': [pos(walk(96, 2.54)), hole],
  'side-curve': [pos(walk(71, -2.21)), hole],
  'far-return': [pos(walk(91)), [0, 5, -6]],
  'scope-index': [pos(walk(102.6, -1.08)), walk(103, -2.24, 1.24)],
  rings: [pos(walk(53)), walk(63, -1, 4.5)],
  bench: [pos(walk(81, -0.35)), seatPoint],
  details: [pos(walk(29, 1.74)), walk(30, 3.4, 1.12)],
  threshold: [pos(walk(106)), [hallX, 5, hallZ]],
}
export async function plates({ page, play, aim, capture, output, selected }) {
  await play(page, 'high')
  if (selected && selected in exterior) {
    await aim(page, ...exterior[selected])
    await capture(page, selected)
    return
  }
  const inside = {
    hall,
    reverse: [
      [dialX - 6, hallZ + 1],
      [hallX, 5, hallZ],
    ],
    instrument: close,
    aperture: [
      [dialX - 5, hallZ],
      [15, 6.5, hallZ],
    ],
  }
  for (const [label, pose] of Object.entries(selected === 'hall' ? inside : { ...exterior, ...inside })) {
    await aim(page, ...pose)
    await capture(page, label)
    console.log(label)
  }

  await aim(page, ...close)
  await page.keyboard.press('e')
  await page.getByText('Begin the last experiment').waitFor()
  await page.screenshot({ path: output + '/inspection.png' })
  await page.getByText('Begin the last experiment').click()
  await page.screenshot({ path: output + '/ready.png' })
  await page.getByText('Step away').click()
  if (selected) return
  await aim(page, pos(walk(84, -1.29)), [seatPoint[0], 0.52, seatPoint[2]])
  await page.keyboard.press('e')
  await page.waitForFunction(() => singularityAudit.seat.current)
  await capture(page, 'seated')
  await page.keyboard.press('e')
  for (const q of ['low', 'standard', 'high']) {
    await page.getByText('Pause', { exact: true }).click()
    await play(page, q)
    for (const [label, pose] of Object.entries({ hero, hall })) {
      await aim(page, ...pose)
      await capture(page, label + '-' + q)
    }
  }
}

// A short look-ahead follows the actual centreline. Only the W key moves the camera.
export async function tour(page, film, log, repeat = false) {
  const { turn, walk: go } = navigation(page, film)
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  async function follow(from, to) {
    const route = Array.from({ length: Math.abs(to - from) + 1 }, (_, i) =>
      pos(walk(from + Math.sign(to - from) * i)),
    )
    await turn(...route[1], 1.91)
    await page.keyboard.down('w')
    try {
      await page.evaluate(
        (points) =>
          new Promise((resolve, reject) => {
            const { player: p, input } = singularityAudit
            const start = performance.now()
            let i = 1
            requestAnimationFrame(function steer(t) {
              if (t - start > 35000) return reject(new Error('Stopped at ' + p.x + ',' + p.z))
              const dist = () => Math.hypot(p.x - points[i][0], p.z - points[i][1])
              while (i < points.length - 1 && dist() < 2.5) i++
              if (dist() < 0.19) {
                input.keys.delete('KeyW')
                resolve()
                return
              }
              const [x, z] = points[i]
              p.yaw = Math.atan2(p.x - x, p.z - z)
              p.pitch = 0.126
              requestAnimationFrame(steer)
            })
          }),
        route,
      )
    } finally {
      await page.keyboard.up('w')
    }
  }
  if (!repeat) {
    await go(-5.7, 12.4)
    await go(-2.68, 12.4)
    await go(-2.68, eastDoor)
  }
  await turn(11, eastDoor, 2.7)
  await log('east door')
  await go(...pos(walk(0)))
  await follow(0, 30)
  await turn(0, -4, 8)
  await log('observatory')
  await page.waitForTimeout(film ? 2200 : 1200)
  await follow(30, 84)
  await turn(9, -147, 29)
  await log('disk')
  await page.waitForTimeout(film ? 2300 : 1800)
  await follow(84, 120)
  await go(hallX - 2, hallZ)
  await turn(15, hallZ, 6)
  await log('hall')
  await page.waitForTimeout(film ? 2300 : 900)
  await go(...close[0])
  await turn(dialX, hallZ, 1.64)
  await page.keyboard.press('e')
  await page.getByRole('dialog').waitFor({ timeout: 5000 })
  await page.getByText('Begin the last experiment').waitFor()
  await log('aligned')
  if (film) await page.waitForTimeout(2400)
  await click('Begin the last experiment')
  await page.waitForTimeout(film ? 3300 : 620)
  await click('Step away')
  if (film) {
    await go(dialX + 5, hallZ + 2)
    await turn(15, hallZ, 6.5)
    await page.waitForTimeout(2800)
    return
  }
  await go(...pos(walk(120)))
  await follow(120, 60)
  await log('return bend')
  await follow(60, 0)
  await go(4, eastDoor)
  await log('returned')
}

export async function measure({ page, frameData, snapshot, aim, duration, data, save }) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  if (!data.walkthrough) {
    const route = []
    const measured = await frameData(page, data.quality === 'low' ? 300000 : 0, async () => {
      const start = Date.now()
      const log = async (label) => {
        const snap = await snapshot(page, label)
        route.push(snap)
        console.log(label, snap.calls, snap.triangles)
      }
      await tour(page, false, log)
      if (data.quality === 'low') {
        await tour(page, false, log, true)
        console.log('two circuits ms', Date.now() - start)
        if (Date.now() - start < 297000) {
          const { turn } = navigation(page, false)
          await turn(11, eastDoor, 2.49)
          await page.keyboard.down('w')
          await page.waitForFunction(() => singularityAudit.player.x > 22, null, { timeout: 10000 })
          await page.keyboard.up('w')
          await turn(2, -4, 7)
          await log('departure gallery')
        }
      }
    })
    data.walkthrough = { ...measured, route }
    await save()
    console.log('Walk', measured)
  } else for (const pose of [hero, hall, close]) await aim(page, ...pose)
  if (data.quality === 'low' && !data.quantum) {
    await aim(page, ...poses.quantum.desk)
    await page.keyboard.press('e')
    await click('Quick demo')
    await page.getByLabel('Detection rate').fill('5000')
    await page.waitForTimeout(750)
    const detection = async (label) => ({
      ...(await snapshot(page, label)),
      simulation: await page.evaluate(() => {
        const { count, version, rate } = singularityAudit.instruments.quantum
        return { count, version, rate }
      }),
    })
    const before = await detection('quantum')
    const measured = await frameData(page, duration, async () => {
      const end = Date.now() + duration
      while (Date.now() + 5900 < end) {
        await page.waitForTimeout(5600)
        await click('Reset')
      }
    })
    const after = await detection('quantum')
    assert.ok(after.simulation.version > before.simulation.version)
    data.quantum = { ...measured, before, after }
    await save()
    console.log('quantum', measured)
    await click('Step away')
  }
  data.cycles = []
  for (let loop = 0; loop < 3; loop++) {
    for (const pose of [exterior.observatory, hero, hall, close]) await aim(page, ...pose)
    data.cycles.push(await snapshot(page, 'revisit'))
  }
  await click('Pause')
  await click('Unload preview')
  await page.waitForFunction(() => !window.singularityAudit)
  await page.waitForTimeout(1100)
  data.unloaded = await page.evaluate(() => singularityGL())
  assert.ok(Object.values(data.unloaded).every((v) => !v))
}
