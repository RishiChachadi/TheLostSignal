import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import { BackSide, Color, ShaderMaterial } from 'three'
import type { Quality } from '../../state/settings'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
import { buildCourtyard } from './buildCourtyard'
import { courtyardSurfaces } from './memoryTideMaterials'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float up = clamp(dir.y, -0.2, 1.0);
    vec3 sky = mix(uHorizon, uMid, smoothstep(-0.04, 0.28, up));
    sky = mix(sky, uZenith, smoothstep(0.24, 0.78, up));
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uReflect;
  varying vec2 vUv;
  void main() {
    vec2 centered = vUv - 0.5;
    float r = length(centered * vec2(1.1, 1.3));
    float ripple = sin(r * 22.0 - uTime * 1.1) * exp(-r * 2.2) * 0.5 + 0.5;
    float sheen = 0.14 + 0.22 * ripple + 0.08 * sin(vUv.y * 18.0 + uTime * 0.5);
    vec3 col = mix(uDeep, uReflect, clamp(sheen, 0.0, 0.55));
    gl_FragColor = vec4(col, 0.84);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

export const MemoryTide = memo(function MemoryTide({ quality }: { quality: Quality }) {
  const high = quality === 'high'
  const geometry = useMemo(buildCourtyard, [])
  const materials = useSurfaceMaterials(courtyardSurfaces, quality !== 'low')
  const waterMatRef = useRef<ShaderMaterial>(null)

  const skyUniforms = useMemo(() => ({
    uZenith: { value: new Color('#162433') },
    uMid: { value: new Color('#365260') },
    uHorizon: { value: new Color('#8c745c') },
  }), [])

  const waterUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uDeep: { value: new Color('#133a42') },
    uReflect: { value: new Color('#7baea9') },
  }), [])

  useEffect(() => () => {
    for (const part of Object.values(geometry)) part.dispose()
  }, [geometry])

  useFrame((_, delta) => {
    if (!waterMatRef.current) return
    if (reducedMotionQuery.matches) {
      waterMatRef.current.uniforms.uTime.value = 0
    } else {
      waterMatRef.current.uniforms.uTime.value += Math.min(delta, 0.08)
    }
  })

  return (
    <>
      <fogExp2 attach="fog" args={['#28404c', 0.011]} />
      <hemisphereLight args={['#c9d8de', '#7c6b58', 1.12]} />
      <directionalLight
        color="#f6cfa6"
        intensity={2.4}
        position={[14, 18, 12]}
        castShadow={high}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-normalBias={0.015}
      />

      <mesh renderOrder={10}>
        <sphereGeometry args={[180, 24, 16]} />
        <shaderMaterial
          side={BackSide}
          depthWrite={false}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          uniforms={skyUniforms}
        />
      </mesh>

      <mesh geometry={geometry.sandstone} material={materials.sandstone} castShadow={high} receiveShadow={high} />
      <mesh geometry={geometry.paving} material={materials.paving} receiveShadow={high} />
      <mesh geometry={geometry.accents}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={geometry.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>

      {/* Shallow courtyard reflective water sheet sitting slightly above basin floor y = 0. */}
      <mesh position={[0, 0.025, 0.5]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[6.4, 7.2]} />
        <shaderMaterial
          ref={waterMatRef}
          transparent
          depthWrite={false}
          vertexShader={waterVertex}
          fragmentShader={waterFragment}
          uniforms={waterUniforms}
        />
      </mesh>
    </>
  )
})
