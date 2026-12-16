import {
  BufferGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  MeshStandardMaterial, ShaderMaterial, SphereGeometry, TorusGeometry,
} from 'three'
import { circle, type Workshop } from './chamber'
import { brass, bronze, dark, ivory, silver } from './structure'
import { energy, rod, trailSize, type Pendulums } from './pendulums'

const pivot = 2.93
const spacing = 2.46

// Camera-independent ribbon in the plane of motion. The shader feathers its edges.
function ribbon(shop: Workshop, p: Pendulums, side: number, tint: string) {
  const geometry = new BufferGeometry()
  const buffer = new Float32BufferAttribute(new Float32Array(trailSize * 2 * 3), 3).setUsage(DynamicDrawUsage)
  const index = [], fades = []
  for (let i = 0; i < trailSize; i++) {
    const j = i * 2
    if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1)
    fades.push(-1, i / trailSize, 1, i / trailSize)
  }
  geometry.setAttribute('position', buffer)
  geometry.setAttribute('trace', new Float32BufferAttribute(fades, 2))
  geometry.setIndex(index)
  const material = new ShaderMaterial({
    uniforms: { tint: { value: new Color(tint) } },
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec2 trace;
      varying vec2 f;
      void main(){
        f = trace;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 f;
      uniform vec3 tint;
      void main(){
        float d = abs(f.x);
        float core = 1. - smoothstep(.035, .22, d);
        float glow = .5 * (1. - smoothstep(.0, 1., d));
        gl_FragColor = vec4(tint + vec3(.32)*core*core, (core + glow) * (.95 - .88*f.y));
        #include <colorspace_fragment>
      }`,
  })
  const m = shop.mesh(geometry, material, [side * spacing, pivot, -.17])
  m.frustumCulled = false
  let last = -1
  shop.updates.push(() => {
    m.visible = p.trails && p.length > 1
    if (!m.visible || last === p.t) return
    last = p.t
    const at = (j: number) => ((p.head + trailSize - 1 - j) % trailSize) * 4 + (side > 0 ? 2 : 0)
    for (let j = 0; j < p.length; j++) {
      const k = at(j), a = at(Math.max(0, j - 1)), b = at(Math.min(p.length - 1, j + 1))
      const x = p.history[k], y = p.history[k + 1]
      const dx = p.history[b] - p.history[a], dy = p.history[b + 1] - p.history[a + 1]
      const scale = .074 / Math.max(.00001, Math.hypot(dx, dy))
      buffer.setXYZ(j * 2, x + dy * scale, y - dx * scale, 0)
      buffer.setXYZ(j * 2 + 1, x - dy * scale, y + dx * scale, 0)
    }
    buffer.needsUpdate = true
    geometry.setDrawRange(0, (p.length - 1) * 6)
  })
}

export function suspension(shop: Workshop, p: Pendulums) {
  const { k, n, mesh, drum, hoop, updates, readout } = shop
  k.trim.chamferBox([0, 5.59, 0], [10.31, .26, .46], .048, bronze)
  k.metal.chamferBox([0, 5.78, 0], [10.48, .18, .51], .043, silver)
  for (const x of [-4.97, 0, 4.97]) {
    drum(k.trim, x, 2.78, 0, .138, 5.56, bronze)
    for (const y of [.39, .7, 5.23, 5.43]) drum(k.trim, x, y, 0, .19, .12, brass)
    drum(k.stone, x, .24, 0, .33, .48, ivory, .23)
  }
  const metal = new MeshStandardMaterial({ color: '#d7ccb2', metalness: .48, roughness: .24 })
  const link = new CylinderGeometry(.046, .057, rod, 14).translate(0, -rod / 2, 0)
  const joint = new CylinderGeometry(.156, .156, .23, n).rotateX(Math.PI / 2)
  const bob = new SphereGeometry(.204, n, 18)
  for (const s of [-1, 1]) {
    const x = s * spacing
    const color = s < 0 ? '#ffad4b' : '#52ebef'
    const finish = new MeshStandardMaterial({ color: s < 0 ? '#e5a758' : '#6fabad', metalness: .48, roughness: .27 })
    drum(k.stone, x, .13, 0, 2.43, .26, ivory, 2.35)
    drum(k.panel, x, .286, 0, 2.3, .09, dark)
    for (const y of [.34, 5.26]) {
      hoop(k.trim, x, y, 0, 2.29, .12, .15, brass)
      hoop(k.glow, x, y + .035, 0, 2.412, .014, .039, color)
    }
    k.glass.add(new CylinderGeometry(2.36, 2.36, 4.86, n, 1, true), [x, 2.87, 0], color)
    for (const a of [.2, Math.PI - .2, Math.PI * 1.5]) {
      drum(k.metal, x + 2.35 * Math.cos(a), 2.86, 2.36 * Math.sin(a), .045, 4.9, silver, .045, 12)
    }
    for (let i = 0; i < 36; i++) {
      const a = circle * i / 36
      k.trim.box([x + 2.14 * Math.sin(a), .336, 2.14 * Math.cos(a)], [.037, .017, i % 3 ? .13 : .24], brass, [0, a, 0])
    }
    drum(k.trim, x, (5.59 + pivot) / 2, -.32, .088, 5.59 - pivot, bronze)
    k.metal.add(new CylinderGeometry(.18, .18, .72, n), [x, pivot, -.15], silver, [Math.PI / 2, 0, 0])
    k.glow.add(new TorusGeometry(.118, .023, 8, n), [x, pivot, .22], color)
    const upper = mesh(link, metal, [x, pivot, .04])
    const lower = mesh(link, finish)
    const bearing = mesh(joint, finish)
    const weight = mesh(bob, metal)
    const ring = mesh(new TorusGeometry(.195, .021, 8, n), finish)
    const i = s < 0 ? 0 : 4
    ribbon(shop, p, s, color)
    updates.push(() => {
      const a = p.angle(i), b = p.angle(i + 1)
      const x1 = x + rod * Math.sin(a), y1 = pivot - rod * Math.cos(a)
      upper.rotation.z = a
      lower.rotation.z = b
      lower.position.set(x1, y1, .14)
      bearing.position.set(x1, y1, .09)
      weight.position.set(x1 + rod * Math.sin(b), y1 - rod * Math.cos(b), .14)
      ring.position.copy(weight.position)
      ring.rotation.y = .8
    })
  }
  let elapsed = 1
  updates.push(dt => {
    elapsed += dt
    if (elapsed < .08) return
    elapsed = 0
    readout(['Δ   ' + p.distance.toFixed(4) + ' m', 'A   ' + energy(p.a).toFixed(4) + ' J', 'B   ' + energy(p.b).toFixed(4) + ' J'])
    p.onSample?.()
  })
}
