import { wetRail } from './railWet'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Quality } from '../../state/settings'
import { plates, railway } from './stationLayout'
import { buildStation } from './railKit'

function signs() {
  return plates.map(([kind, x, y, z, r, w, h]) => {
    const canvas = document.createElement('canvas')
    canvas.width = kind === 'clock' ? 256 : 768
    canvas.height = Math.round((canvas.width * h) / w)
    const c = canvas.getContext('2d')!,
      W = canvas.width,
      H = canvas.height
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const text = (str: string, u: number, v: number, size: number, color: string) => {
      c.font = 'bold ' + size * H + 'px sans-serif'
      c.fillStyle = color
      c.fillText(str, u * W, v * H, 0.94 * W)
    }
    c.fillStyle = '#efedda'
    c.fillRect(0, 0, W, H)
    if (kind === 'clock') {
      c.translate(W / 2, H / 2)
      for (let i = 0; i < 60; i++) {
        c.fillStyle = '#18282a'
        c.fillRect(-2, -114, i % 5 ? 2 : 5, i % 5 ? 7 : 16)
        c.rotate(Math.PI / 30)
      }
      for (const [a, l] of [
        [-0.55, 69],
        [-0.23, 98],
      ]) {
        c.save()
        c.rotate(a)
        c.fillRect(-5, -l, 10, l + 14)
        c.restore()
      }
    } else if (kind === 'board' || kind === 'lost') {
      c.fillStyle = '#101d23'
      c.fillRect(0, 0, W, H)
      text(kind === 'lost' ? '発車時刻　／　１番線' : '１　 発車時刻　　 行先', 0.5, 0.183, 0.209, '#d6dcd3')
      text('23:58　 普通　 月凪', 0.5, 0.51, 0.267, '#ffc462')
      text(kind === 'lost' ? '23:58　 普通　 月凪' : '00:09　 普通　 星浜', 0.5, 0.814, 0.249, '#9fd9b1')
      for (let i = 0; i < H; i += 4) {
        c.fillStyle = '#060b1236'
        c.fillRect(0, i, W, 1)
      }
    } else if (kind === 'gate') {
      c.fillStyle = '#efd058'
      c.fillRect(0, 0, W, H)
      text('↑　のりば　 Platforms　 1 · 2', 0.5, 0.52, 0.537, '#17252a')
    } else {
      text(z > -101 ? '雨 澄 駅 　AMASUMI' : '雨　澄', 0.5, 0.317, 0.415, '#1b2b32')
      c.fillStyle = '#228075'
      c.fillRect(0, H * 0.593, W, H * 0.407)
      text('←　星浜　　 AMASUMI 　　月凪　→', 0.5, 0.8, 0.209, '#ffffff')
    }
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    const rotation = railway
      .rotation(z)
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (r * Math.PI) / 2))
    return { texture, rotation, position: railway.point(x, y, z), w, h }
  })
}
function RainField({ count }: { count: number }) {
  const rain = useMemo(() => {
    const g = new T.BufferGeometry(),
      p = []
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 20 - 14.6,
        z = -112 - Math.random() * 99.8,
        y = Math.random() * 9
      if (z > -151 && z < -114.7 && (x > -0.45 || x < -9.86)) continue
      p.push(x, y, z, x, y + 0.158, z)
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `
 uniform float time;varying float opacity;
 void main(){
 float tip=mod(float(gl_VertexID),2.)*.158;
 float h=mod(position.y-tip-time*6.,9.)+tip;
 float z=position.z;
 float a=clamp((${railway.start.toFixed(2)}-z)/${railway.radius.toFixed(2)},0.,1.57079633);
 vec3 p=vec3(position.x+.026*h,h,z);
 if(z<${railway.start.toFixed(2)})p.yz=vec2(${railway.radius.toFixed(2)}+max(0.,${railway.end.toFixed(4)}-z),${railway.start.toFixed(2)})-(${railway.radius.toFixed(2)}-h)*vec2(cos(a),sin(a));
 vec4 v=modelViewMatrix*vec4(p,1.);
 opacity=.14*smoothstep(.6,3.,-v.z)*(1.-smoothstep(12.,28.,-v.z));
 gl_Position=projectionMatrix*v;
 }`,
      fragmentShader: 'varying float opacity;void main(){gl_FragColor=vec4(.74,.83,.94,opacity);}',
    })
    const lines = new T.LineSegments(g, m)
    lines.frustumCulled = false
    return lines
  }, [count])
  useFrame((_, dt) => (rain.material.uniforms.time.value += Math.min(dt, 0.08)))
  useEffect(
    () => () => {
      rain.geometry.dispose()
      rain.material.dispose()
    },
    [rain],
  )
  return <primitive object={rain} />
}

export function Station({
  quality,
  halo,
  stone,
  wood,
  reduced,
}: {
  quality: Quality
  halo: T.Texture
  stone: T.Texture | null
  wood: T.Texture | null
  reduced: boolean
}) {
  const group = useRef<T.Group>(null)
  const { batches, halos } = useMemo(() => buildStation(quality), [quality])
  const labels = useMemo(signs, [])
  useEffect(() => () => labels.forEach((t) => t.texture.dispose()), [labels])
  useEffect(() => () => batches.forEach((b) => b.geometry.dispose()), [batches])
  useFrame(({ camera }) => {
    group.current!.visible = camera.position.z < -19
  })
  return (
    <group ref={group}>
      {batches.map(({ geometry, finish, wet }) => (
        <mesh key={geometry.uuid} geometry={geometry}>
          <meshBasicMaterial
            {...(wet ? { onBeforeCompile: wetRail } : {})}
            vertexColors
            map={finish === 'stone' || finish === 'metal' ? stone : finish === 'wood' ? wood : null}
            transparent={finish === 'shade'}
            opacity={finish === 'shade' ? 0.43 : 1}
            depthWrite={finish !== 'shade'}
          />
        </mesh>
      ))}
      {labels.map(({ texture, position, rotation, w, h }) => (
        <mesh key={texture.uuid} position={position} quaternion={rotation}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      ))}
      {halos.map(({ pos, size, color }, i) => (
        <sprite key={i} position={pos} scale={[size, size, 1]}>
          <spriteMaterial map={halo} color={color} transparent depthWrite={false} blending={T.AdditiveBlending} />
        </sprite>
      ))}
      {!reduced && <RainField count={quality === 'low' ? 3800 : quality === 'high' ? 17500 : 9200} />}
    </group>
  )
}
