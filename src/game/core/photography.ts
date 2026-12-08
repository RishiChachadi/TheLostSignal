import type { Camera, Scene, WebGLRenderer } from 'three'

export function formatPhotoFilename(worldId = 'receiver', now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const safeWorld = worldId.replace(/[^a-z0-9-_]/gi, '-').toLowerCase() || 'world'
  return `the-lost-signal-${safeWorld}-${stamp}.png`
}

export async function captureRendererPng(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
): Promise<Blob | string | null> {
  gl.render(scene, camera)
  const canvas = gl.domElement
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((result) => resolve(result), 'image/png')
      } catch {
        resolve(null)
      }
    })
    if (blob) return blob
  }
  if (typeof canvas.toDataURL === 'function') {
    try {
      const url = canvas.toDataURL('image/png')
      return url.startsWith('data:image/png') ? url : null
    } catch {
      return null
    }
  }
  return null
}

export function saveLocalPhotograph(payload: Blob | string, filename: string) {
  const anchor = document.createElement('a')
  const objectUrl = typeof payload === 'string' ? null : URL.createObjectURL(payload)
  anchor.href = objectUrl ?? (payload as string)
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    document.body.removeChild(anchor)
    if (objectUrl) {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    }
  }
}
