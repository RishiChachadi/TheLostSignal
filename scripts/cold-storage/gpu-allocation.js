// Installed before context creation by the native QA runner only. Counts texture and buffer storage,
// without driver padding, shaders, the default framebuffer, or compositor allocations.
(() => {
  const proto = WebGL2RenderingContext.prototype
  const buffers = new Map()
  const bufferBinding = new Map()
  const textures = new Map()
  const textureBinding = new Map()
  const renderbuffers = new Map()
  let boundRenderbuffer = null
  let unit = 0x84c0

  function wrap(name, track) {
    const method = proto[name]
    proto[name] = function (...args) {
      const result = method.apply(this, args)
      track(...args)
      return result
    }
  }

  wrap('bindBuffer', (target, buffer) => bufferBinding.set(target, buffer))
  wrap('bufferData', (target, data, _usage, offset = 0, length = 0) => {
    const buffer = bufferBinding.get(target)
    if (!buffer || data === null) return
    const size = typeof data === 'number' ? data
      : length > 0 ? length * data.BYTES_PER_ELEMENT : data.byteLength - offset * (data.BYTES_PER_ELEMENT ?? 1)
    buffers.set(buffer, size)
  })
  wrap('deleteBuffer', (buffer) => buffers.delete(buffer))

  function bytesPerPixel(format) {
    switch (format) {
      case 0x8229: return 1 // R8
      case 0x822b:
      case 0x81a5: return 2 // RG8 or DEPTH_COMPONENT16
      case 0x881a: return 8 // RGBA16F
      case 0x8814: return 16 // RGBA32F
      default: return 4 // sRGB/RGBA color or aligned depth
    }
  }

  const cube = 0x8513
  function textureTarget(target) {
    return target >= 0x8515 && target <= 0x851a ? cube : target
  }
  function boundTexture(target) {
    return textureBinding.get(unit + ':' + textureTarget(target))
  }
  function textureLevel(target, level, width, height, format) {
    const texture = boundTexture(target)
    if (!texture || !width || !height) return
    if (!textures.has(texture)) textures.set(texture, new Map())
    textures.get(texture).set(target + ':' + level, { target, level, width, height, pixel: bytesPerPixel(format) })
  }

  wrap('activeTexture', (value) => { unit = value })
  wrap('bindTexture', (target, texture) => textureBinding.set(unit + ':' + target, texture))
  wrap('texStorage2D', (target, levels, format, width, height) => {
    for (let level = 0; level < levels; level++) {
      const w = Math.max(1, width >> level)
      const h = Math.max(1, height >> level)
      if (target === cube) {
        for (let side = 0; side < 6; side++) textureLevel(0x8515 + side, level, w, h, format)
      } else {
        textureLevel(target, level, w, h, format)
      }
    }
  })
  wrap('texImage2D', (target, level, format, width, height, source, ...extra) => {
    if (extra.length) textureLevel(target, level, width, height, format)
    else if (source) textureLevel(target, level, source.width, source.height, format)
  })
  wrap('generateMipmap', (target) => {
    const levels = textures.get(boundTexture(target))
    if (!levels) return
    for (const base of Array.from(levels.values()).filter(({ level }) => level === 0)) {
      let { width, height } = base
      for (let level = 1; width > 1 || height > 1; level++) {
        width = Math.max(1, width >> 1)
        height = Math.max(1, height >> 1)
        levels.set(base.target + ':' + level, { ...base, level, width, height })
      }
    }
  })
  wrap('deleteTexture', (texture) => textures.delete(texture))

  wrap('bindRenderbuffer', (_target, buffer) => { boundRenderbuffer = buffer })
  wrap('renderbufferStorage', (_target, format, width, height) => {
    if (boundRenderbuffer) renderbuffers.set(boundRenderbuffer, width * height * bytesPerPixel(format))
  })
  wrap('renderbufferStorageMultisample', (_target, samples, format, width, height) => {
    if (boundRenderbuffer) renderbuffers.set(boundRenderbuffer, samples * width * height * bytesPerPixel(format))
  })
  wrap('deleteRenderbuffer', (buffer) => renderbuffers.delete(buffer))

  window.signalGpuAllocation = () => {
    const sum = (values) => [...values].reduce((total, size) => total + size, 0)
    let textureBytes = 0
    for (const levels of textures.values()) {
      for (const { width, height, pixel } of levels.values()) textureBytes += width * height * pixel
    }
    return {
      bufferBytes: sum(buffers.values()),
      textureBytes,
      renderbufferBytes: sum(renderbuffers.values()),
    }
  }
})()
