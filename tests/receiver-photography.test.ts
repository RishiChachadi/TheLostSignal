import { afterEach, describe, expect, it, vi } from 'vitest'
import { captureRendererPng, formatPhotoFilename, saveLocalPhotograph } from '../src/game/core/photography'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Photography mode capture and local export', () => {
  it('formats sanitized local PNG filenames with timestamps', () => {
    const fixed = new Date(2026, 11, 8, 9, 5, 3)
    expect(formatPhotoFilename('receiver', fixed)).toBe('the-lost-signal-receiver-20261208-090503.png')
    expect(formatPhotoFilename('Memory Tide / 01', fixed)).toBe('the-lost-signal-memory-tide---01-20261208-090503.png')
  })

  it('renders synchronously before reading the canvas without persistent buffers', async () => {
    const order: string[] = []
    const blob = new Blob(['png-bytes'], { type: 'image/png' })
    const gl = {
      render: vi.fn(() => order.push('render')),
      domElement: {
        toBlob: vi.fn((cb: (value: Blob | null) => void) => {
          order.push('toBlob')
          cb(blob)
        }),
      },
    }
    const result = await captureRendererPng(gl as never, {} as never, {} as never)
    expect(result).toBe(blob)
    expect(order).toEqual(['render', 'toBlob'])
  })

  it('falls back cleanly to PNG data URLs when toBlob returns null', async () => {
    const gl = {
      render: vi.fn(),
      domElement: {
        toBlob: vi.fn((cb: (value: Blob | null) => void) => cb(null)),
        toDataURL: vi.fn(() => 'data:image/png;base64,AAA='),
      },
    }
    const result = await captureRendererPng(gl as never, {} as never, {} as never)
    expect(result).toBe('data:image/png;base64,AAA=')
  })

  it('triggers a local download anchor and revokes temporary object URLs', () => {
    vi.useFakeTimers()
    const click = vi.fn()
    const removeChild = vi.fn()
    const appendChild = vi.fn()
    const anchor = { href: '', download: '', rel: '', click }
    vi.stubGlobal('document', {
      createElement: vi.fn(() => anchor),
      body: { appendChild, removeChild },
    })
    const createObjectURL = vi.fn(() => 'blob:local-preview')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })
    vi.stubGlobal('window', { setTimeout })

    saveLocalPhotograph(new Blob(['img'], { type: 'image/png' }), 'the-lost-signal-receiver.png')
    expect(anchor.download).toBe('the-lost-signal-receiver.png')
    expect(anchor.href).toBe('blob:local-preview')
    expect(click).toHaveBeenCalledTimes(1)
    expect(removeChild).toHaveBeenCalledWith(anchor)
    vi.runAllTimers()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-preview')
  })
})
