import { canvasMap } from './chamber'
import { arches, hallRibs, hallX, length, scopes, benchS } from './horizon'
import { tau } from './masonry'

// The longitudinal coordinate follows the deck, so the score lines also turn around the bend.
export function engravings(low: boolean, interior = false) {
  const w = interior ? 24 : 10,
    h = interior ? 40 : length
  const { c, map } = canvasMap(
    interior ? (low ? 768 : 1536) : low ? 384 : 768,
    interior ? (low ? 1280 : 2560) : low ? 4096 : 8192,
  )
  c.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / h, c.canvas.width / 2, 0)
  const across = c.createLinearGradient(-w / 2, 0, w / 2, 0)
  for (const [u, colour] of [
    [0, '#514f50'],
    [0.21, '#b3aaa0'],
    [0.43, '#faf3e7'],
    [0.66, '#e7e1d6'],
    [1, '#888880'],
  ] as const)
    across.addColorStop(u, colour)
  c.fillStyle = across
  c.fillRect(-w / 2, 0, w, h)
  function pool(x: number, y: number, rx: number, ry: number, color = '#211c22ce') {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0.12, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  c.fillStyle = '#3f353433'
  for (let j = 0; j < h; j += 2) c.fillRect(-12, j, 24, 0.021)
  for (let i = -11; i <= 11; i += 2) c.fillRect(i, 0, 0.019, h)
  function orbit(x: number, y: number, r: number, thickness: number, solid = false) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.lineWidth = thickness
    if (solid) c.fill()
    else c.stroke()
  }
  for (const [ink, weight] of [
    ['#675138', 1],
    ['#d8b77a', 0.45],
  ] as const) {
    c.strokeStyle = c.fillStyle = ink
    for (const x of [0, ...[-1, 1].flatMap((side) => [side * 2.38, side * 2.49])])
      c.fillRect(x - weight * 0.02, 0, 0.04 * weight, h)
    for (const y of interior ? [5, 18, 31] : [9, 20, 30, 42, 54, 64, 73, 84, 96, 106, 114]) {
      const scale = interior ? (y === 18 ? 2.95 : 1.03) : y === 30 || y === 84 ? 1.42 : 0.98
      for (const r of [0.28, 0.38, 0.92, 1.63, 1.73]) orbit(0, y, scale * r, weight * (r === 1.63 ? 0.052 : 0.03))
      orbit(0, y, scale * 0.224, 0.02, true)
      for (let i = 0; i < 72; i++) {
        // Each late chart counts a complete turn, then carries on past its own zero.
        const overrun = interior ? 0 : Math.max(0, y - 84) / 120
        const a = (i * tau) / 72 * (1 + overrun)
        c.save()
        c.translate(0, y)
        c.rotate(a)
        c.fillRect(-0.013, 1.35 * scale, 0.026 * weight, (i % 6 ? 0.055 : 0.19) * scale)
        if (!(i % 12)) {
          orbit(0, 0.92 * scale, 0.115 * scale, 0.029 * weight)
          orbit(0, 0.92 * scale, 0.048 * scale, 0.02, true)
        }
        c.restore()
      }
      for (const sign of [-1, 1])
        for (const r of [0.11, 0.26, 0.34]) orbit(0, y + sign * 2.34 * scale, r, 0.027 * weight)
    }
  }
  for (const y of interior ? hallRibs.map((x) => hallX - x) : arches) {
    // Soft penumbra, with the foot of the arch in harder contact.
    c.save()
    c.translate(0, y)
    c.rotate(interior ? -0.15 : 0.38 * Math.cos(y * 0.044))
    const g = c.createLinearGradient(0, -1, 0, 1)
    for (const t of [0, 0.36, 0.64, 1])
      g.addColorStop(t, t === 0 || t === 1 ? '#332d3c00' : interior ? '#30294220' : '#28253550')
    c.fillStyle = g
    c.fillRect(-12, -1, 24, 2)
    c.restore()
    for (const side of [-1, 1]) pool((interior ? 7 : 3.44) * side, y, interior ? 4 : 1.56, 1.26)
  }
  if (interior) {
    pool(-3, 14, 9, 11, '#ffebbf66')
    pool(0, 40, 19, 12, '#141825dc')
    pool(0, 18, 3.54, 3.35)
    pool(0, 18, 2.44, 2.47)
  } else {
    for (const [s, l] of scopes) pool(l, s, 0.81, 0.79)
    pool(-2.65, benchS, 0.94, 2)
    pool(0, 0, 6, 5)
  }
  return map
}
