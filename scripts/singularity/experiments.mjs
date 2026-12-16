import { strict as assert } from 'node:assert'

export const poses = {
  relativity: { door: -10, hero: [[-23, -7.5], [-23, 2.66, -15.4]], near: [[-25.9, -13.35], [-26.8, 2.6, -16.3]],
    desk: [[-23, -9.52], [-23, 1.12, -11]], arrival: [[-15.1, -10], [-23, 2.48, -15.4]] },
  quantum: { door: -2.2, hero: [[-18.2, -1.25], [-25, 1.87, -2.2]], near: [[-23, -.45], [-25, 1.47, -2.4]],
    desk: [[-19.68, -2.2], [-21.2, 1.12, -2.2]], arrival: [[-15, -2.2], [-25, 2, -2.2]] },
  chaos: { door: 5.6, hero: [[-17, 9.7], [-25, 2.75, 8.9]], near: [[-21.6, 11.4], [-25, 2.76, 11.2]],
    desk: [[-19.38, 8.9], [-20.9, 1.12, 8.9]], arrival: [[-15, 5.6], [-25, 2.54, 8.9]] },
}

export async function plates({ page, play, aim, capture, output, selected }) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  await play(page, 'high')
  for (const [name, p] of Object.entries(poses)) {
    if (selected && selected !== name) continue
    for (const [key, pose] of Object.entries({ entrance: [[-7.95, p.door], [-13, 1.9, p.door]],
      arrival: p.arrival, hero: p.hero, apparatus: p.near, console: p.desk })) {
      await aim(page, ...pose)
      if (key === 'hero') {
        for (const [index, tier] of ['low', 'standard', 'high'].entries()) {
          await page.keyboard.press('Digit' + (index + 1))
          await page.waitForTimeout(660)
          await capture(page, name + '-' + tier)
        }
      }
      await capture(page, name + '-' + key)
    }
    await page.keyboard.press('e')
    await page.getByRole('dialog').waitFor({ timeout: 5000 })
    if (name === 'quantum') await page.screenshot({ path: output + '/quantum-intensity.png' })
    await click('Quick demo')
    await page.waitForTimeout(1400)
    const shot = async key => page.screenshot({ path: output + '/' + name + '-' + key + '.png' })
    await shot('demo')
    if (name === 'chaos') {
      await click('Identical')
      await page.waitForTimeout(1600)
      await shot('agreement')
      await click('Quick demo')
      await page.waitForFunction(() => singularityAudit.instruments.chaos.distance > .8)
      await click('Pause')
      await shot('divergence')
    }
    if (name === 'relativity') {
      await click('Gravity')
      await page.waitForTimeout(1200)
      await shot('gravity')
    }
    if (name === 'chaos' && await page.getByText(/Recorder armed/).count()) {
      await click('Resume')
      await page.waitForFunction(() => singularityAudit.instruments.chaos.distance > 1)
      await click('Pause')
    }
    await click('Inspect anomalous record')
    await shot('anomaly')
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal(await page.getByRole('dialog').count(), 0)
  }
}

// Only turn the head between waypoints. Movement goes through the normal input,
// collision and player loop. Never write player position on the connected tour.
export async function tour(page, film, log) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const { turn, walk } = navigation(page,film)
  await walk(-5.7, 12.4)
  await walk(-2.68, 12.4)
  await walk(-2.68, .3)
  await turn(3, -17, 5.1)
  await page.waitForTimeout(film ? 1100 : 240)
  await log('panorama')
  await walk(-2.68, -10)
  for (const [name, p] of Object.entries(poses)) {
    if (name !== 'relativity') await walk(-8.52, p.door)
    await walk(-15.56, p.door)
    await turn(p.hero[1][0], p.hero[1][2], p.hero[1][1])
    await log(name + ' entry')
    if (film) await page.waitForTimeout(850)
    await walk(...p.desk[0])
    const [x, y, z] = p.desk[1]
    await turn(x, z, y)
    await page.keyboard.press('e')
    await page.getByRole('dialog').waitFor({ timeout: 6000 })
    await click('Quick demo')
    await page.waitForTimeout(film ? 2900 : 900)
    await log(name + ' operating')
    if (name === 'relativity') {
      if (film) {
        await click('0.6c')
        await page.waitForTimeout(2100)
      }
      await click('Gravity')
    }
    if (name === 'quantum') {
      if (film) {
        await page.getByLabel('Wavelength').fill('645')
        await page.waitForTimeout(2400)
      }
      await click('Intensity')
      await click('One slit')
      await page.waitForTimeout(550)
      await click('Two slits')
    }
    if (name === 'chaos') {
      await page.waitForFunction(() => singularityAudit.instruments.chaos.distance > .7)
      if (film) {
        await page.getByLabel('Playback').selectOption('0.25')
        await page.waitForTimeout(1750)
        await click('Inspect anomalous record')
      }
    }
    await page.waitForTimeout(film ? 2800 : 510)
    await click('Step away')
    await walk(-15.56, p.door)
    await walk(-8.52, p.door)
    await log(name + ' exit')
  }
  await turn(2.25, -15, 5)
  await page.waitForTimeout(1000)
}

export async function measure({ page, frameData, snapshot, aim, duration, data, save }) {
  if (!data.walkthrough) {
    const route = []
    const result = await frameData(page, 0, () => tour(page, false, async label => {
      console.log(label)
      route.push(await snapshot(page, label))
    }))
    data.walkthrough = { ...result, route }
    await save()
    console.log('Walk', result.fps)
  } else {
    // Warm all three rooms when resuming in a new context.
    for (const pose of Object.values(poses)) await aim(page, ...pose.hero)
  }
  const click = name => page.getByRole('button', { name, exact: true }).click()
  for (const [name, pose] of Object.entries(poses)) {
    if (data[name]) continue
    await aim(page, ...pose.desk)
    await page.keyboard.press('e')
    await click('Quick demo')
    if (name === 'quantum') {
      await page.getByLabel('Detection rate').fill('5000')
    } else await page.getByLabel('Playback').selectOption('4')
    await page.waitForTimeout(750)
    const before = await snapshot(page, name)
    const progress = () => page.evaluate(id => {
      const d = singularityAudit.instruments[id]
      return id === 'quantum' ? { count: d.count, version: d.version, rate: d.rate } : { t: d.t, speed: d.speed }
    }, name)
    before.simulation = await progress()
    const measured = await frameData(page, duration, async () => {
      if (name === 'quantum') {
        const end = Date.now() + duration
        while (Date.now() + 5900 < end) {
          await page.waitForTimeout(5600)
          await click('Reset')
        }
      }
    })
    const after = await snapshot(page, name)
    after.simulation = await progress()
    assert.ok(name === 'quantum' ? after.simulation.version > before.simulation.version
      : after.simulation.t > before.simulation.t)
    data[name] = { ...measured, before, after }
    await save()
    console.log(name, measured.fps)
    await click('Step away')
  }
  data.cycles = []
  for (let i = 0; i < 3; i++) {
    for (const pose of Object.values(poses)) await aim(page, ...pose.hero)
    data.cycles.push(await snapshot(page, 'revisit'))
  }
  await click('Pause')
  await click('Unload preview')
  await page.waitForFunction(() => !window.singularityAudit)
  await page.waitForTimeout(1100)
  data.unloaded = await page.evaluate(() => singularityGL())
  return data
}

export function navigation(page,film) {
  async function turn(x, z, y = 1.7) {
    await page.evaluate(async ([x, z, y, duration]) => {
      const { player: p } = singularityAudit
      const a = p.yaw, b = p.pitch
      const delta = Math.atan2(p.x - x, p.z - z) - a
      const yaw = Math.atan2(Math.sin(delta), Math.cos(delta))
      const pitch = Math.atan2(y - 1.7, Math.hypot(p.x - x, p.z - z))
      if (duration > 500) duration = Math.max(450, Math.abs(yaw) * 670, Math.abs(pitch) * 1300)
      const start = performance.now()
      await new Promise(resolve => requestAnimationFrame(function smooth(t) {
        const u = Math.min(1, Math.max(0, (t - start) / duration))
        const f = u * u * (3 - 2 * u)
        p.yaw = a + f * yaw
        p.pitch = b + f * (pitch - b)
        if (u === 1) resolve()
        else requestAnimationFrame(smooth)
      }))
    }, [x, z, y, film ? 810 : 245])
  }
  async function walk(x, z) {
    await turn(x, z)
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(([x, z]) => {
        const { player, input } = singularityAudit
        if (Math.hypot(player.x - x, player.z - z) < .17) {
          input.keys.delete('KeyW')
          return true
        }
      }, [x, z], { timeout: 18000 })
    } catch (error) {
      console.error({ x, z, stoppedAt: await page.evaluate(() => singularityAudit.player) })
      throw error
    } finally { await page.keyboard.up('w') }
  }
  return { turn, walk }
}
