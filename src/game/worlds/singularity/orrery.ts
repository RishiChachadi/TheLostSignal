import { BoxGeometry, CylinderGeometry, TorusGeometry, MeshBasicMaterial, SphereGeometry } from 'three'
import type { Clocks } from './clocks'
import { circle, type Workshop } from './chamber'
import { annulus } from './kit'
import { brass, bronze, dark, ivory, light } from './structure'

export function orrery({ k, n, drum, hoop, display, mesh, updates, readout }: Workshop, clock: Clocks) {
  const blue = '#93e5ff'
  let elapsed = 1
  const ticks = [-1, 1].map(s => {
    const x = s * 4, z = -.9
    const color = s < 0 ? light : blue
    for (const [y, r, h, top, tint] of [
      [.12, .8, .24, .76, ivory], [.29, .7, .1, .7, bronze], [.61, .69, .55, .51, ivory],
      [.97, .57, .19, .56, brass], [4.52, .58, .16, .6, brass], [4.71, .64, .22, .53, ivory],
      [4.88, .51, .12, .4, bronze], [5.08, .38, .32, .09, brass],
    ] as const) drum(k.trim, x, y, z, r, h, tint, top)
    k.glass.add(new CylinderGeometry(.545, .545, 3.45, n, 1, true), [x, 2.75, z], blue)
    for (const edge of [-1, 1]) {
      k.stone.chamferBox([x + edge * .6, 2.14, z], [.14, 4.2, .32], .05, ivory)
      drum(k.trim, x + edge * .45, 2.74, z + .32, .046, 3.46, brass, .046, 12)
      drum(k.glow, x + edge * .29, 2.52, z, .028, 1.99, color, .028, 10)
    }
    drum(k.metal, x, 2.69, z, .128, 3.46, bronze)
    for (const y of [1.2, 1.48, 2.12, 3, 3.29, 4.32]) {
      hoop(k.trim, x, y, z, .46, .11, .073, brass)
      drum(k.trim, x, y, z, .35, .155, brass, .21)
    }
    k.panel.add(new CylinderGeometry(.66, .66, .2, n), [x, 3.74, z + .47], dark, [Math.PI / 2, 0, 0])
    annulus(k.trim, [x, 3.74, z + .58], .58, .097, .14, 0, circle, n, brass)
    annulus(k.glow, [x, 3.74, z + .6], .55, .018, .02, 0, circle, n, color)
    for (let i = 0; i < 60; i++) {
      const a = circle * i / 60
      k.glow.box([x + .465 * Math.sin(a), 3.74 + .465 * Math.cos(a), z + .595],
        [.014, i % 5 ? .04 : .13, .025], color, [0, 0, -a])
    }
    const hand = mesh(new BoxGeometry(.037, .53, .032).translate(0, .185, 0),
      new MeshBasicMaterial({ color }), [x, 3.74, z + .64])
    k.panel.chamferBox([x, 1.36, z + .51], [1.28, .58, .21], .045, bronze)
    const { c, map } = display(1.16, .46, [x, 1.36, z + .622])
    return (refresh: boolean) => {
      const t = s < 0 ? clock.t : clock.tau
      hand.rotation.z = -t * circle / 60
      if (!refresh) return
      c.fillStyle = '#101e26'
      c.fillRect(0, 0, 512, 192)
      c.fillStyle = color
      c.textAlign = 'center'
      c.font = '34px monospace'
      const gravity = clock.mode === 'gravity'
      c.fillText(s < 0 ? gravity ? 'DISTANT' : 'REFERENCE' : gravity ? 'STATIONARY' : 'MOVING', 256, 54)
      c.font = '68px monospace'
      c.fillText(t.toFixed(2) + ' s', 256, 144, 482)
      map.needsUpdate = true
    }
  })
  drum(k.stone, 0, .15, 0, 2.46, .3, ivory, 2.38)
  drum(k.trim, 0, .35, 0, 2.35, .12, brass)
  drum(k.panel, 0, .57, 0, 2.06, .35, dark, 2.29)
  for (const r of [.56, .92, 1.5, 1.83, 2.21]) hoop(k.trim, 0, .75, 0, r, .024, .03, brass)
  hoop(k.glow, 0, .755, 0, 2.24, .023, .028, light)
  drum(k.trim, 0, 1.02, 0, .19, .56, bronze, .09)
  k.trim.add(new SphereGeometry(.39, n, 20), [0, 1.49, 0], '#d5ac68')
  for (let i = 0; i < 3; i++) {
    const radius = 1.05 + i * .44, tilt = .37 - .25 * i
    const orbit = (a: number): [number, number, number] =>
      [radius * Math.cos(a), 1.49 + radius * Math.sin(a) * Math.sin(tilt), radius * Math.sin(a) * Math.cos(tilt)]
    const color = i === 1 ? light : blue
    k.glow.add(new TorusGeometry(radius, .012, 5, n * 2).rotateX(Math.PI / 2 - tilt), [0, 1.49, 0], color)
    const moon = mesh(new SphereGeometry(.074, 16, 10), new MeshBasicMaterial({ color }))
    updates.push(() => moon.position.set(...orbit(clock.t * .78 / radius ** 1.5 + i * 2)))
  }
  updates.push(dt => {
    elapsed += dt
    const refresh = elapsed >= .08
    for (const tick of ticks) tick(refresh)
    if (refresh) {
      clock.onSample?.()
      readout(['A   ' + clock.t.toFixed(2) + ' s', 'B   ' + clock.tau.toFixed(2) + ' s', 'dτ/dt   ' + clock.rate.toFixed(5)])
      elapsed = 0
    }
  })
}
