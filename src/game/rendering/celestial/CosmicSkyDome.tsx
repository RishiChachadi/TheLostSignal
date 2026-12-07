import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import { BackSide, Color, ShaderMaterial } from 'three'
import { createCosmicDustTexture } from './celestialTextures'

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

const skyVertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 zenith;
  uniform vec3 midSky;
  uniform vec3 horizonGlow;
  uniform vec3 lightwell;
  uniform sampler2D dust;
  uniform float drift;
  varying vec3 vDirection;

  void main() {
    vec3 dir = normalize(vDirection);

    // Deep atmospheric void vertical profile: near-black midnight zenith down to subtle chasm mist.
    float upperMix = smoothstep(-0.08, 0.50, dir.y);
    float canyonBand = exp(-pow((dir.y + 0.15) * 4.5, 2.0));
    vec3 sky = mix(midSky, zenith, upperMix);
    sky = mix(sky, horizonGlow, canyonBand * 0.58);

    // Restrained distant atmospheric scatter in the upper-right aperture without bleaching stars.
    vec3 sunDir = normalize(vec3(0.68, 0.44, -1.0));
    float scatter = pow(max(dot(dir, sunDir), 0.0), 11.0);
    sky += lightwell * (scatter * 0.11);

    // Project onto a tilted galactic plane to eliminate UV pinching across all view angles.
    vec3 galPole = normalize(vec3(0.38, 0.74, 0.55));
    vec3 galRight = normalize(cross(vec3(0.0, 1.0, 0.0), galPole));
    vec3 galUp = cross(galPole, galRight);
    float galLat = dot(dir, galPole);
    float galLon = atan(dot(dir, galUp), dot(dir, galRight)) * 0.15915494 + 0.5;
    // Scale longitude 2:1 vs latitude (2*pi vs pi) and rotate detail octaves to avoid parallel streaks.
    vec2 baseUv = vec2(galLon * 2.0, clamp(galLat * 0.65 + 0.5, 0.06, 0.94));
    vec2 uv0 = baseUv + vec2(drift, 0.0);
    vec2 uv1 = vec2(baseUv.x * 1.45 - baseUv.y * 0.85, baseUv.x * 0.85 + baseUv.y * 1.45) - vec2(drift * 1.4, -0.17);
    vec2 uv2 = vec2(baseUv.x * 2.4 + baseUv.y * 1.7, -baseUv.x * 1.7 + baseUv.y * 2.4) + vec2(drift * 0.7, 0.31);

    vec4 d0 = texture2D(dust, uv0);
    vec4 d1 = texture2D(dust, uv1);
    vec4 d2 = texture2D(dust, uv2);

    float bandCore = exp(-galLat * galLat * 10.0);
    float bandWide = exp(-galLat * galLat * 3.2);

    float fineWisps = (0.48 * d0.r + 0.52 * d1.g) * (0.68 + 0.32 * d2.g);
    float darkRift = mix(1.0, 0.68, smoothstep(0.38, 0.86, d1.b * d2.b) * bandCore);

    vec3 tealNebula = vec3(0.022, 0.088, 0.106) * fineWisps * bandWide;
    vec3 violetNebula = vec3(0.048, 0.032, 0.088) * (d0.r * 0.55 + d1.r * 0.45) * bandWide * (1.0 - bandCore * 0.25);
    vec3 goldDust = vec3(0.13, 0.084, 0.040) * d0.a * d2.g * bandCore * (0.65 + 0.35 * d1.r);

    sky += (tealNebula + violetNebula + goldDust) * darkRift;

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const CosmicSkyDome = memo(function CosmicSkyDome({
  animate = true,
}: {
  animate?: boolean
}) {
  const dust = useMemo(createCosmicDustTexture, [])
  const materialRef = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      zenith: { value: new Color('#03070f') },
      midSky: { value: new Color('#081220') },
      horizonGlow: { value: new Color('#193240') },
      lightwell: { value: new Color('#4d7483') },
      dust: { value: dust },
      drift: { value: 0 },
    }),
    [dust],
  )

  useEffect(() => () => dust.dispose(), [dust])

  useFrame((_, delta) => {
    if (!animate || reducedMotionQuery.matches || !materialRef.current) return
    materialRef.current.uniforms.drift.value =
      (materialRef.current.uniforms.drift.value + Math.min(delta, 0.1) * 0.00055) % 1
  })

  return (
    /* Render after opaque architecture & planet so occluded pixels skip fragment shading. */
    <mesh renderOrder={10}>
      <sphereGeometry args={[358, 32, 20]} />
      <shaderMaterial
        ref={materialRef}
        side={BackSide}
        depthWrite={false}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
      />
    </mesh>
  )
})
