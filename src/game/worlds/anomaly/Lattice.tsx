import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { Kit, iron, trim, silver } from './kit'
import { house } from './causeway'
import { railway } from './stationLayout'
import type { Quality } from '../../state/settings'

// Rigid fragments use a single frame at the foundation. Only the deck itself bends.
function transform(x: number, h: number, z: number, roll: number, yaw: number, w = 1, height = 1, d = 1) {
  const rotation = railway.rotation(z).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, yaw, roll, 'ZYX')))
  return new T.Matrix4().compose(railway.point(x, h, z), rotation, new T.Vector3(w, height, d))
}
function residences(q: Quality) {
  const list: T.Matrix4[] = []
  for (let row = 0; row < (q === 'low' ? 2 : 3); row++)
    for (let i = 0; i < 20; i++) {
      const z = -244 - i * 10.6
      for (const s of [-1, 1]) {
        if ((i < 3 && row === 0) || (i > 16 && row === 2)) continue
        const x = s * (row ? 15 + row * 5 + 3 * Math.sin(i) : 12.6 + 4 * Math.sin(i * 0.63))
        const h = row === 0 ? 4 * Math.cos(i * 1.2) : row === 1 ? 9 + 4 * Math.cos(i) : -13 + 2 * Math.sin(i)
        if (Math.abs(x) < 13 && ((z < -333 && z > -392) || (z > -282 && z < -266))) continue
        list.push(transform(x, h, z, ((row ? i % 4 : 0) * Math.PI) / 2, s === 1 ? -0.46 : Math.PI + 0.43, .89+.13*Math.sin(i*1.13), .83+.27*Math.cos(i*.87), .94+.11*Math.cos(i*2.8)))
      }
    }
  for (let i = 0; i < 14; i++) {
    // Inverted roofs above the platform and a second inverted street below the open rail bed.
    const z = -232 - i * 7.7
    if (i < 3 || i % 3 !== 0)
      list.push(transform((i % 2 ? 1 : -1) * (13 + 4 * Math.sin(i * 1.8)), 17 + 3 * (i % 3), z, Math.PI, -1.07))
    if (i < 7) list.push(transform(-6 + 4 * Math.sin(i * 1.8), -13, z, 0, -1.24))
  }
  return list
}
function apartments(q: Quality) {
  const list: T.Matrix4[] = []
  for (let bank = 0; bank < (q === 'low' ? 2 : q === 'high' ? 5 : 3); bank++) {
    for (let i = 0; i < 19; i++) {
      const z = -237 - i * 11.45
      for (const s of [-1, 1]) {
        const x = s * (31 + bank * 7 + 3 * Math.sin(i * 0.7))
        const a = (i + bank) % 4
        for (let tier = 0; tier < 3; tier++) {
          if ((i > 15 && tier !== 1) || (i % 5 === 3 && tier === 2)) continue
          list.push(
            transform(
              x,
              (tier - 1) * 21 + 3 * Math.cos(i),
              z,
              (a * Math.PI) / 2,
              0.18 * s,
              4.8 + ((i + bank) % 4) * 1.19,
              9.3 + ((i * 3 + bank) % 5) * 2.27,
              8.3 + ((i + tier) % 3) * 1.23,
            ),
          )
        }
      }
      if (i < 16 && (i+bank) % 4 !== 0)
        list.push(transform((i % 2 ? 1 : -1) * (14 + bank * 4), 30 + bank * 8, z, Math.PI / 2, 0, 7, 13, 10.1))
    }
  }
  return list
}
function front(q: Quality) {
  const canvas = document.createElement('canvas'),
    size = q === 'low' ? 256 : q === 'standard' ? 512 : 1024
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(size / 512, size / 512)
  c.fillStyle = '#292731'
  c.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 8; j++) {
    const y = j * 64
    for (let i = 0; i < 6; i++) {
      const x = i * 85 + 10,
        n = (j * 31 + i * 17 + i * j * 3) % 13
      c.fillStyle = '#111624'
      c.fillRect(x, y + 7, 68, 41)
      c.fillStyle = [
        '#e49d59',
        '#25304b',
        '#453e4d',
        '#fff2c3',
        '#121926',
        '#ebb683',
        '#38405a',
        '#242235',
        '#313047',
        '#ffc880',
        '#83aea3',
        '#6f5043',
        '#111726',
      ][n]
      c.fillRect(x + 3, y + 9, 62, 34)
      c.fillStyle = '#0c1424'
      c.fillRect(x + 32, y + 9, 3, 34)
      c.fillStyle = '#242532'
      c.fillRect(x - 5, y + 37, 78, 2)
      for (let b = 0; b < 9; b++) c.fillRect(x + b * 8, y + 37, 2, 16)
    }
    c.fillStyle = '#55505a'
    c.fillRect(0, y + 52, 512, 4)
    c.fillStyle = '#131622'
    c.fillRect(0, y + 56, 512, 8)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function walkway(k: Kit) {
  for (const s of [-1, 1]) {
    k.box([s * 0.93, 0.06, 0], [0.146, 0.32, 26], trim)
    k.box([s * 0.93, 1.19, 0], [0.041, 0.051, 26], silver)
    for (let i = -13; i <= 13; i += k.low ? 2 : 1) {
      k.box([s * 0.93, 0.644, i], [0.043, 1.13, 0.043], iron)
      if (i !== 13) k.rod([s * 0.93, 0.1, i], [s * 0.93, 1.19, i + (k.low ? 2 : 1)], 0.034, iron)
    }
  }
  k.box([0, 0, 0], [1.94, 0.266, 26], 0x70655e, 'stone')
  for (const z of [-9, -1, 7]) k.box([0, -0.167, z], [0.086, 0.094, 2.49], 0xffcb81, 'glow')
  // Return flight hanging from the deck with closed landing and stringers.
  for (let j = 0; j < 14; j++) k.box([1.97, -0.09 - j * 0.186, 12.85 - j * 0.299], [1.24, 0.18, 0.316], silver)
  for (const x of [1.39, 2.55]) {
    k.rod([x, -0.177, 13], [x, -2.831, 8.78], 0.098, iron)
    k.rod([x, 0.93, 13], [x, -1.712, 8.78], 0.038, iron)
    if (!k.low)
      for (let i = 0; i <= 7; i++)
        k.rod([x, -0.19 - i * 0.375, 13 - i * 0.6], [x, 0.93 - i * 0.375, 13 - i * 0.6], 0.036, iron)
  }
  k.box([1.74, 0, 13.46], [2.18, 0.266, 1.03], trim)
  k.box([1.98, -2.729, 8.16], [1.47, 0.221, 1.5], trim)
}
function city(q: Quality) {
  const blocks: T.InstancedMesh[] = []
  function copies(g: T.BufferGeometry, m: T.Material, poses: T.Matrix4[]) {
    const mesh = new T.InstancedMesh(g, m, poses.length)
    poses.forEach((pose, i) => {
      mesh.setMatrixAt(i, pose)
      mesh.setColorAt(i, new T.Color([0xffecd9, 0x95a5ba, 0xffcc9d, 0x8c8886, 0x85979f][i % 5]))
    })
    blocks.push(mesh)
  }
  const homes = residences(q)
  const bridges: T.Matrix4[] = []
  for (let i = 0; i < 16; i++) {
    const z = -256 - i * 12
    if (i % 4 !== 1) bridges.push(
      transform(i % 2 ? 6 : -5, i % 3 === 0 ? -8 : 13 + (i % 2) * 7, z, 0, Math.PI / 2 + 0.23 * Math.cos(i)),
    )
    if (i % 2 === 0) bridges.push(transform(20, 1, z, Math.PI / 2, Math.PI / 2))
  }
  const k = new Kit(q, [])
  house(k, 0, 0, 0, 1, 7, q !== 'low')
  const deck = new Kit(q, [])
  walkway(deck)
  for (const kit of [k, deck]) {
    for (const b of Object.values(kit.batches))
      if (b.i.length)
        copies(b.finish(), new T.MeshBasicMaterial({ vertexColors: true }), kit === k ? homes : bridges)
    for (const g of kit.shapes.values()) g.dispose()
  }
  const map = front(q)
  copies(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }), apartments(q))
  return {
    blocks,
    dispose() {
      for (const mesh of blocks) {
        mesh.dispose()
        mesh.geometry.dispose()
        ;(mesh.material as T.Material).dispose()
      }
      map.dispose()
    },
  }
}
export function Lattice({ quality }: { quality: Quality }) {
  const scene = useMemo(() => city(quality), [quality])
  useEffect(() => () => scene.dispose(), [scene])
  return (
    <>
      {scene.blocks.map((b) => (
        <primitive key={b.uuid} object={b} />
      ))}
    </>
  )
}
export function Dust({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const cloud = useMemo(() => {
    const p = [],
      direction = []
    const count = quality === 'high' ? 18500 : quality === 'low' ? 3800 : 9700
    for (let i = 0; i < count; i++) {
      const z = -212 - Math.random() * 286,
        x = Math.random() * 36 - 18,
        h = Math.random() * 24 - 9
      if (z > -260 && h < 4 && h > 0 && ((x > -0.4 && x < 5.5) || x < -9.8)) continue
      const up = railway.frame(z).up
      const rain = T.MathUtils.smoothstep(z, -252, -212)
      const point = railway.point(x, h, z)
      p.push(...point.toArray())
      direction.push(...up.toArray(), rain)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('drift', new T.Float32BufferAttribute(direction, 4))
    const m = new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { clock: { value: 0 } },
      vertexShader: `
 uniform float clock; attribute vec4 drift; varying float opacity;
 void main(){
 float seed=fract(float(gl_VertexID)*.61803);
 float t=fract(clock*mix(.037,1.3,drift.w)+seed);
 vec3 pos=position+drift.xyz*(.5-t)*mix(1.3,4.5,drift.w);
 vec4 v=modelViewMatrix*vec4(pos,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp((15.+seed*16.)/max(1.,-v.z),1.,4.);
 opacity=(.36+.43*seed)*sin(t*3.14159)*smoothstep(.68,2.,-v.z)*(1.-smoothstep(8.,31.,-v.z));
 }`,
      fragmentShader: `
 varying float opacity;
 void main(){gl_FragColor=vec4(.84,.85,1.,opacity*(1.-smoothstep(.21,.52,length(gl_PointCoord-.5))));}`,
    })
    return new T.Points(g, m)
  }, [quality])
  useFrame((_, dt) => {
    if (!reduced) cloud.material.uniforms.clock.value += Math.min(dt, 0.09)
  })
  useEffect(
    () => () => {
      cloud.geometry.dispose()
      cloud.material.dispose()
    },
    [cloud],
  )
  return <primitive object={cloud} />
}
