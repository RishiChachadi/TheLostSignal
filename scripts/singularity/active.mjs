import { strict as assert } from 'node:assert'
import { poses } from './experiments.mjs'

// Supplemental shots from floor-level walking poses, taken after operating each instrument.
const views = {
  relativity: {
    running: [[-25.75, -8.32], [-22.75, 2.48, -15.44]],
    detail: [[-23.93, -12.41], [-22.66, 1.28, -15.4]],
  },
  quantum: {
    running: [[-20.5, .02], [-25.43, 2.28, -2.03]],
    detail: [[-22.43, -3.48], [-25.5, 2.32, -2.36]],
  },
  chaos: {
    running: [[-17.4, 6.92], [-25.2, 2.61, 8.91]],
    detail: [[-21.72, 6.06], [-25.04, 2.43, 6.47]],
  },
}

export async function active({ page, play, aim, capture, output }) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  await play(page, 'high')
  for (const [name, pose] of Object.entries(poses)) {
    await aim(page, ...pose.desk)
    await page.keyboard.press('e')
    await click('Quick demo')
    if (name === 'relativity') await click('0.8c')
    if (name === 'quantum') await page.getByLabel('Detection rate').fill('1200')
    if (name === 'chaos') {
      await page.waitForFunction(() => singularityAudit.instruments.chaos.distance > .85)
      await page.getByLabel('Playback').selectOption('0.25')
    } else await page.waitForTimeout(3200)
    await page.screenshot({ path: output + '/' + name + '-live.png' })
    await click('Inspect anomalous record')
    await click('Step away')
    const progress = () => page.evaluate(id => {
      const d = singularityAudit.instruments[id]
      return id === 'quantum' ? d.count : d.t
    }, name)
    for (const [label, view] of Object.entries({ ...views[name], readout: pose.desk })) {
      await aim(page, ...view)
      const before = await progress()
      await capture(page, name + '-' + label)
      const after = await progress()
      console.log(name, label, before, after)
      assert.ok(after > before, 'simulation must be advancing through capture')
    }
  }
  await page.reload()
  await click('Archive · 3')
  await page.screenshot({ path: output + '/archive.png' })
  assert.equal(await page.getByText('Fictional anomaly', { exact: true }).count(), 3)
}
