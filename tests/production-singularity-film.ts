import { mkdir, writeFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'

/** Keep the raw frames until the review video has been encoded and checked. */
export async function recordProductionSegment(page: Page, folder: string, visit: () => Promise<void>) {
  await mkdir(folder, { recursive: true })
  const frames: { ms: number, name: string }[] = []
  const pending = new Set<Promise<void>>()
  const failures: unknown[] = []
  const session = await page.context().newCDPSession(page)
  const start = performance.now()
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    const name = 'frame-' + String(frames.length).padStart(5, '0') + '.jpg'
    frames.push({ ms: performance.now() - start, name })
    const saved = writeFile(folder + '/' + name, Buffer.from(data, 'base64'))
    pending.add(saved)
    void saved.catch(error => failures.push(error)).finally(() => pending.delete(saved))
    void session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 83, maxWidth: 960, maxHeight: 600, everyNthFrame: 2 })
  try {
    await visit()
  } finally {
    const duration = performance.now() - start
    await session.send('Page.stopScreencast')
    await session.detach()
    await Promise.allSettled(pending)
    await writeFile(folder + '/frames.json', JSON.stringify({ duration, frames }, null, 2) + '\n')
    if (failures.length) throw new AggregateError(failures)
  }
}
