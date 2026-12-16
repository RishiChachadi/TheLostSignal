import { BoxGeometry, CylinderGeometry, MeshBasicMaterial, TorusGeometry } from 'three'
import { type Workshop } from './chamber'
import { coordinate, intensity, span, type Detector } from './optics'
import { brass, bronze, dark, silver } from './structure'

export function opticalBench({ k, n, drum, display, mesh, updates, readout }: Workshop, d: Detector) {
  const violet = '#a299ff'
  for (const x of [-1.79, 1.79]) for (const z of [-.51, .51]) {
    drum(k.trim, x, .085, z, .24, .17, bronze)
    k.metal.chamferBox([x, .46, z], [.31, .74, .31], .038, silver)
    drum(k.trim, x, .72, z, .23, .13, brass)
  }
  k.panel.chamferBox([0, .93, 0], [4.93, .37, 1.53], .05, dark)
  k.metal.chamferBox([0, 1.15, 0], [4.97, .11, 1.57], .025, silver)
  for (const z of [-.36, -.23, .23, .36]) k.trim.box([0, 1.23, z], [4.79, .062, .053], bronze)
  for (let i = 0; i < 88; i++) {
    k.trim.box([i * .054 - 2.35, 1.211, .61], [.013, .014, i % 5 ? .064 : .14], bronze)
  }
  const axis = 1.83
  for (const x of [-2.05, -1.29, -.45, .39, 1.16, 1.91]) {
    k.metal.chamferBox([x, 1.32, 0], [.38, .14, .95], .023, dark)
    drum(k.trim, x, 1.55, 0, .064, .43, brass, .065, 12)
    for (const sign of [-1, 1]) drum(k.trim, x, 1.42, sign * .37, .057, .083, silver, .057, 10)
    if (x === -.45 || x === -2.05) continue
    k.trim.add(new TorusGeometry(.21, .036, 8, n), [x, axis, 0], brass, [0, Math.PI / 2, 0])
    k.glass.add(new CylinderGeometry(.195, .195, .063, n), [x, axis, 0], violet, [0, 0, Math.PI / 2])
  }
  for (const [x, radius, w, tint] of [[1.94, .2, .82, silver], [1.62, .22, .1, bronze],
    [1.49, .145, .21, dark], [2.29, .226, .1, brass], [1.39, .108, .04, violet]] as const)
    k.metal.add(new CylinderGeometry(radius, radius, w, n), [x, axis, 0], tint, [0, 0, Math.PI / 2])
  k.trim.chamferBox([-.45, axis, 0], [.13, .67, .62], .032, bronze)
  k.panel.box([-.45, axis, 0], [.15, .49, .49], dark)
  const slit = [-1, 1].map(() => mesh(new BoxGeometry(.164, .35, 1), new MeshBasicMaterial({ color: '#cccaff' })))
  k.metal.chamferBox([-2.05, axis, 0], [.28, .72, .89], .047, silver)
  k.panel.box([-1.90, axis, 0], [.047, .56, .8], dark)
  for (let i = -6; i <= 6; i++) k.glow.box([-1.869, axis, i * .055], [.028, .36, .024], violet)
  k.glow.box([-.23, axis, 0], [3.34, .023, .023], '#e0dbff')
  for (const radius of [.03, .063, .11]) k.glass.add(new CylinderGeometry(radius, radius, 3.32, 12),
    [-.23, axis, 0], '#8651ff', [0, 0, Math.PI / 2])
  for (const s of [-1, 1]) {
    k.trim.box([s * 1.65, 1.71, -1.64], [.14, 3.42, .15], bronze)
    drum(k.trim, s * 1.65, .12, -1.64, .35, .24, dark)
  }
  k.trim.chamferBox([0, 3.27, -1.58], [4.9, 2.47, .24], .068, brass)
  k.panel.box([0, 3.27, -1.45], [4.78, 2.35, .08], dark)
  const { c, map } = display(4.62, 2.19, [0, 3.27, -1.401], 1026, 480)
  let version = -1, painted = 0, elapsed = 1
  updates.push(dt => {
    const fresh = version !== d.version
    const o = d.settings
    if (fresh) {
      painted = 0
      version = d.version
      slit.forEach((m, i) => {
        m.visible = o.two || !i
        m.position.set(-.45, axis, o.two ? (i - .5) * .00145 * o.gap : 0)
        m.scale.z = o.width * .00145
      })
      c.fillStyle = '#080921'
      c.fillRect(0, 0, 1026, 480)
      if (!d.events) for (let i = 0; i < 513; i++) {
        const b = intensity(coordinate(i), o)
        const g = c.createLinearGradient(0, 0, 0, 480)
        for (const y of [0, .17, .35, .5, .65, .83, 1]) {
          const f = b * Math.exp(-((y - .5) ** 2) * 12)
          g.addColorStop(y, 'rgb(' + (8 + f ** .55 * 157) + ',' + (9 + f * 224) + ',' + (33 + f ** .39 * 222) + ')')
        }
        c.fillStyle = g
        c.fillRect(2 * i, 0, 2, 480)
      }
      map.needsUpdate = true
    }
    elapsed += dt
    if (!fresh && elapsed < .065) return
    if (d.events && d.count > painted) {
      c.fillStyle = '#acbbff'
      for (; painted < d.count; painted++) {
        const x = Math.round((d.points[painted] / span + 1) * 512)
        c.fillRect(x, d.rows[painted] * 477, 2, 3)
      }
      map.needsUpdate = true
    }
    d.onSample?.()
    readout([o.nm + ' nm   /   ' + (o.two ? 'II' : 'I'), 'a ' + o.width + '   d ' + o.gap + ' µm',
      d.events ? d.count + ' hits' : 'D   ' + o.path.toFixed(2)])
    elapsed = 0
  })
}
