import { Crossing, cosmos } from './DimensionalCrossing'
import type { Player } from '../../core/player'
import { Station } from './Station'
import { useRef } from 'react'
import { crossing } from './crossing'
import { storefronts } from './storefronts'
import { Windows } from './Windows'
import { Signs } from './Signs'
import { limits } from './limits'
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import cast from '../../../assets/materials/cast-albedo.webp?no-inline'
import timber from '../../../assets/materials/timber-albedo.webp?no-inline'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
import { houses } from './houses'
import { props, utilities } from './props'
import { Kit, iron, dark, type Finish } from './kit'
import { WetStreet } from './WetStreet'
import { lights, street } from './layout'
import type { WorldSceneProps } from '../types'

const surfaces = { stone: { maps: { map: cast }, roughness: 1 }, wood: { maps: { map: timber }, roughness: 1 } }
function pavement(k: Kit) {
  for (const s of [-1, 1]) {
    k.box([s * 3.2, 0.005, -19], [1.8, 0.132, 50], 0x787571, 'stone')
    for (let i = 0; i < 50; i++) {
      const z = 5.5 - i
      k.box([s * 3.24, 0.074, z], [1.71, 0.012, 0.992], 0x918b7d, 'stone')
      k.box([s * 2.325, 0.03, z], [0.14, 0.098, 0.992], 0x9b9b95, 'stone')
      k.box([s * 2.16, 0.001, z], [0.19, 0.012, 0.998], 0x55575a, 'stone')
      if (i % 5 === 1) {
        k.box([s * 2.16, 0.013, z], [0.184, 0.014, 0.54], dark)
        for (let j = -5; j <= 5; j++) k.box([s * 2.16, 0.023, z + j * 0.047], [0.183, 0.015, 0.018], 0x95908a)
      }
    }
  }
  for (const z of [-5.2, -18, -34]) {
    k.rod([0.61, 0, z], [0.61, 0.007, z], 0.335, iron, 36)
    for (const r of [0.11, 0.24, 0.31]) k.ring([0.61, 0.009, z], r, 0.007, 0x807b72, [Math.PI / 2, 0, 0])
    for (let j = 0; j < 18; j++)
      k.box(
        [0.61 + 0.174 * Math.cos(j * 0.349), 0.009, z + 0.174 * Math.sin(j * 0.349)],
        [0.065, 0.006, 0.017],
        0x726d69,
        'metal',
        [0, -j * 0.349, 0],
      )
  }
}
export function buildStreet(quality: WorldSceneProps['quality'], connected = false) {
  const k = new Kit(quality, connected ? [...lights,
    [0, 2.89, 6.85, 1, .76, .49, 4.1],
    [0, 2.89, 9.7, 1, .83, .63, 3.9],
    [0, 2.89, 12.65, .64, .79, 1, 3.4],
    [0, 2.89, 14.7, .59, .75, 1, 2.6],
  ] : lights)
  houses(k)
  limits(k, connected)
  props(k)
  utilities(k)
  pavement(k)
  const market = new Kit(quality)
  crossing(market)
  storefronts(market)
  const batches = (kit: Kit) => {
    for (const g of kit.shapes.values()) g.dispose()
    return (Object.keys(kit.batches) as Finish[]).map((f) => [f, kit.batches[f].finish()] as const)
  }
  return {
    halos: [...k.halos, ...market.halos],
    geometries: [...batches(k), ...batches(market)],
  }
}
function Rain({ count }: { count: number }) {
  const rain = useMemo(() => {
    const points = []
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 3.96 - 1.98,
        y = Math.random() * 10,
        z = Math.random() * 108 - 101
      points.push(x, y, z, x, y + 0.16, z)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `uniform float time; varying float fade;
      void main(){
        float end=mod(float(gl_VertexID),2.);
        vec3 p=position;
        float velocity=6.3+.9*sin(p.z*312.);
        p.y=mod(p.y-.16*end-time*velocity,10.)+.16*end;

        // Keep the rain field inside the eave line even as it drifts.
        p.x=mod(position.x+(p.y-.16*end-5.)*.047+2.02,4.04)-2.02+end*.00752;
        vec4 v=modelViewMatrix*vec4(p,1.);
        fade=smoothstep(.38,2.,-v.z)*(.062+.028*sin(p.z+time))*(1.-smoothstep(8.,23.,-v.z));
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(.69,.79,.88,fade);}`,
    })
    return new T.LineSegments(g, m)
  }, [count])
  useEffect(
    () => () => {
      rain.geometry.dispose()
      rain.material.dispose()
    },
    [rain],
  )
  useFrame((_, dt) => {
    rain.material.uniforms.time.value += Math.min(dt, 0.05)
  })
  return <primitive object={rain} />
}
export function District({ quality, player, connected = false }: Pick<WorldSceneProps, 'quality'> & { player: Pick<Player, 'x' | 'z'>; connected?: boolean }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const maps = useSurfaceMaterials(surfaces, false)
  const { halos, geometries } = useMemo(() => buildStreet(quality, connected), [quality, connected])
  const halo = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')!,
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, a] of [
      [0, 0.91],
      [0.08, 0.45],
      [0.23, 0.146],
      [0.54, 0.049],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,255,255,' + a + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(canvas)
  }, [])
  useEffect(() => () => halo.dispose(), [halo])
  useEffect(() => () => geometries.forEach(([, g]) => g.dispose()), [geometries])
  const streetGroup = useRef<T.Group>(null)
  const mirror = useRef<T.Group>(null)
  const backdrop = useRef<T.ShaderMaterial>(null)
  const dusk = useMemo(() => new T.Color(0x393548), [])
  const weather = useMemo(() => ({ amount: { value: 0 } }), [])
  const prior = useRef<T.Group>(null)
  const sky = useRef<T.Mesh>(null)
  useFrame(({ camera, scene }) => {
    const t = T.MathUtils.smoothstep(-player.z, 200, 220)
    backdrop.current!.uniforms.amount.value = t
    const fog = scene.fog as T.FogExp2
    fog.density = 0.017 - 0.004 * t
    fog.color.set(street.environment.fogColor).lerp(dusk, t)
    prior.current!.visible = player.z > -292
    sky.current!.position.copy(camera.position)
    streetGroup.current!.visible = camera.position.z > -149
    mirror.current!.visible = camera.position.z > -114
  })
  const env = street.environment
  return (
    <>
      <color attach="background" args={[env.skyColor]} />
      <fogExp2 attach="fog" args={[env.fogColor, env.fogDensity]} />
      <Crossing
        reduced={reduced}
        player={player}
        quality={quality}
        halo={halo}
        stone={maps.stone.map}
        wood={maps.wood.map}
      />
      <group ref={prior}>
        <Station quality={quality} halo={halo} stone={maps.stone.map} wood={maps.wood.map} reduced={reduced} />
      </group>
      <Windows quality={quality} reduced={reduced} player={player} />
      <group ref={streetGroup}>
        {geometries.map(([f, g]) => (
          <mesh key={g.uuid} geometry={g}>
            <meshBasicMaterial
              vertexColors
              map={f === 'stone' || f === 'wood' ? maps[f].map : f === 'metal' ? maps.stone.map : null}
              transparent={f === 'shade'}
              opacity={f === 'shade' ? 0.48 : 1}
              depthWrite={f !== 'shade'}
            />
          </mesh>
        ))}
        {halos.map(({ pos, size, color }, i) => (
          <sprite key={i} position={pos} scale={[size, size, 1]}>
            <spriteMaterial
              map={halo}
              color={color}
              blending={T.AdditiveBlending}
              depthWrite={false}
              transparent
            />
          </sprite>
        ))}
        <Signs />

        <group ref={mirror}>
          <WetStreet quality={quality} reduced={reduced} />
        </group>
        {!reduced && <Rain count={quality === 'high' ? 7500 : quality === 'low' ? 1700 : 3950} />}
      </group>
      <mesh ref={sky}>
        <sphereGeometry args={[142, 32, 24]} />
        <shaderMaterial
          side={T.BackSide}
          depthWrite={false}
          vertexShader={`
        varying vec3 v;
        void main(){v=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}
      `}
          ref={backdrop}
          uniforms={weather}
          fragmentShader={cosmos}
        />
      </mesh>
    </>
  )
}
