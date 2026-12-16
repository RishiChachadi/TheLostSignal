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
    await click('Inspect anomalous record')
    await shot('anomaly')
    await page.keyboard.press('Escape')
    assert.equal(await page.getByRole('dialog').count(), 0)
  }
}
