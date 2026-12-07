import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, Group, MeshPhongMaterial, type Texture } from 'three'
import type { AnomalyState } from '../../anomalies/anomaly'
import { StaticGeometry } from '../../rendering/staticGeometry'
import { exit } from './layout'

const [[exitX, , exitZ]] = exit
const hingeX = 4.24
const hingeZ = 4.21
const openAngle = 1.56

function buildDoorGeometry() {
  const metal = new StaticGeometry(true)
  const lx = exitX - hingeX
  const lz = exitZ - hingeZ
  metal.chamferBox([lx, 1.28, lz], [1.68, 2.50, 0.14], 0.032, '#303f42')
  metal.chamferBox([lx, 1.25, lz - 0.104], [1.65, 2.32, 0.088], 0.025, '#46575b')
  for (const [y, height, color] of [[0.24, 0.172, '#646765'], [1.21, 1.67, '#536469'], [2.225, 0.188, '#606b6b']] as const) {
    metal.chamferBox([lx, y, lz - 0.164], [1.49, height, 0.055], 0.021, color)
  }
  metal.chamferBox([lx + 0.535, 1.165, lz - 0.199], [0.156, 0.48, 0.062], 0.017, '#263335')
  metal.chamferBox([lx + 0.535, 1.165, lz - 0.263], [0.045, 0.238, 0.089], 0.017, '#94978b')
  return metal.finish()
}

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uBase;
  uniform vec3 uSheen;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - vec2(0.5, 0.72)) * vec2(2.2, 4.0);
    float dist = length(p);
    float ripple = sin(dist * 11.0 - uTime * 1.15) * exp(-dist * 1.45) * 0.5 + 0.5;
    float wave = sin(vUv.y * 28.0 + uTime * 0.65 + sin(vUv.x * 14.0) * 0.8) * 0.5 + 0.5;
    float skylight = exp(-pow((vUv.y - 0.74) * 3.4, 2.0)) * (1.0 - abs(vUv.x - 0.5) * 0.9);
    float reflectionX = vUv.x - 0.5 + 0.024 * sin(vUv.y * 55.0 + uTime * 0.55);
    float reflectedSlot = exp(-reflectionX * reflectionX * 22.0) * smoothstep(0.18, 0.9, vUv.y);
    vec3 color = mix(uBase, uSheen, skylight * (0.13 + 0.17 * ripple + 0.09 * wave)
      + reflectedSlot * (0.10 + 0.38 * wave));
    gl_FragColor = vec4(color, 0.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const apertureFragment = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float horizon = 0.31 + 0.032 * sin(vUv.x * 5.0);
    float bank = exp(-abs(vUv.y - horizon) * 8.0);
    float veil = smoothstep(0.04, 0.58, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
    float fold = 0.70 + 0.15 * sin(vUv.x * 19.0 + vUv.y * 3.0) + 0.15 * sin(vUv.x * 36.0);
    vec3 color = mix(vec3(0.006, 0.020, 0.033), vec3(0.065, 0.25, 0.24), bank * veil * fold);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const waterUniforms = {
  uTime: { value: 0 },
  uBase: { value: new Color('#07161c') },
  uSheen: { value: new Color('#65aaa6') },
}

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

export function ExitDoor({
  anomalyState,
  doorOpen,
  enamelMap,
}: {
  anomalyState: AnomalyState
  doorOpen: boolean
  enamelMap: Texture
}) {
  const doorGeometry = useMemo(buildDoorGeometry, [])
  const doorMaterial = useMemo(() => new MeshPhongMaterial({
    vertexColors: true, map: enamelMap, shininess: 24, specular: '#403d36',
  }), [enamelMap])
  const doorRef = useRef<Group>(null)
  const angleRef = useRef(doorOpen ? openAngle : 0)

  useEffect(() => () => {
    doorGeometry.dispose()
    doorMaterial.dispose()
  }, [doorGeometry, doorMaterial])

  useFrame((_, delta) => {
    const target = doorOpen ? openAngle : 0
    if (doorRef.current) {
      if (reducedMotionQuery.matches) {
        angleRef.current = target
      } else {
        const blend = 1 - Math.exp(-Math.min(delta, 0.08) * 3.5)
        angleRef.current += (target - angleRef.current) * blend
      }
      doorRef.current.rotation.y = angleRef.current
    }
    if (doorOpen && !reducedMotionQuery.matches) {
      waterUniforms.uTime.value += Math.min(delta, 0.08)
    } else if (reducedMotionQuery.matches) {
      waterUniforms.uTime.value = 0
    }
  })

  const indicatorColor = anomalyState === 'discovered' || anomalyState === 'resolved'
    ? '#a6e6a1'
    : anomalyState === 'armed' || anomalyState === 'unobserved' || anomalyState === 'transformed'
      ? '#c46245'
      : '#b59761'

  return (
    <>
      <group ref={doorRef} position={[hingeX, 0, hingeZ]}>
        <mesh geometry={doorGeometry} material={doorMaterial} />
        <mesh position={[exitX + 0.536 - hingeX, 1.34, exitZ - 0.234 - hingeZ]}>
          <boxGeometry args={[0.052, 0.019, 0.013]} />
          <meshBasicMaterial color={indicatorColor} />
        </mesh>
      </group>
      {doorOpen && (
        <mesh position={[3.25, 1.49, 10.74]} rotation-y={Math.PI}>
          <planeGeometry args={[2.53, 1.23]} />
          <shaderMaterial vertexShader={waterVertex} fragmentShader={apertureFragment} />
        </mesh>
      )}
      <mesh position={[3.25, 0.008, 8.2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.2, 4.0]} />
        <shaderMaterial
          vertexShader={waterVertex}
          fragmentShader={waterFragment}
          uniforms={waterUniforms}
          transparent
        />
      </mesh>
    </>
  )
}
