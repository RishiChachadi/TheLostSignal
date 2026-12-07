import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending, BackSide, Color, DoubleSide, Euler, RingGeometry, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { createGasGiantTexture, createRingProfileTexture } from './celestialTextures'

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

export const PLANET_CENTER = new Vector3(-1.0, 32.0, -225)
export const PLANET_RADIUS = 39.0
export const RING_RADII = new Vector2(45.5, 90.0)
export const RING_TILT = new Euler(-1.18, 0.09, 0.25, 'ZYX')
export const RING_AXIS = new Vector3(0, 0, 1).applyEuler(RING_TILT).normalize()
export const CELESTIAL_SUNLIGHT = new Vector3(0.68, 0.63, 0.23).normalize()

const planetVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const planetFragment = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform sampler2D ringMap;
  uniform vec3 planet;
  uniform vec3 sun;
  uniform vec3 axis;
  uniform vec3 nightColor;
  uniform vec3 deepZone;
  uniform vec3 midBand;
  uniform vec3 brightZone;
  uniform vec3 terminatorTint;
  uniform vec3 rimColor;
  uniform vec2 ringRadii;
  uniform float cloudDrift;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float facing = max(dot(normal, viewDir), 0.0);
    vec2 uv = vec2(vUv.x + cloudDrift, vUv.y);

    vec4 cloudSample = texture2D(cloudMap, uv);
    float sunDot = dot(normal, sun);
    // Minnaert / Lommel-Seeliger limb darkening keeps spherical illumination soft near grazing angles.
    float lambert = max(sunDot, 0.0);
    float minnaert = pow(lambert, 0.72) * pow(max(facing, 0.06), 0.34);
    float terminatorBand = smoothstep(-0.16, 0.14, sunDot) * (1.0 - smoothstep(0.06, 0.42, sunDot));

    // Exact ray-plane intersection against the ring plane to sample Cassini/B/A ring shadows.
    vec3 local = vWorld - planet;
    float denom = dot(sun, axis);
    float ringShadow = 0.0;
    if (abs(denom) > 0.001) {
      float travel = -dot(local, axis) / denom;
      if (travel > 0.0) {
        float ringR = length(local + sun * travel);
        float radialUv = (ringR - ringRadii.x) / (ringRadii.y - ringRadii.x);
        if (radialUv > 0.0 && radialUv < 1.0) {
          float ringAlpha = texture2D(ringMap, vec2(radialUv, 0.5)).a;
          ringShadow = ringAlpha * smoothstep(0.0, 3.0, travel) * smoothstep(-0.08, 0.16, sunDot);
        }
      }
    }

    vec3 cloudAlbedo = mix(deepZone, midBand, cloudSample.r);
    cloudAlbedo = mix(cloudAlbedo, brightZone, cloudSample.b * (0.45 + 0.55 * cloudSample.r));
    vec3 litCloud = cloudAlbedo * (0.58 + 0.62 * minnaert) * (1.0 - ringShadow * 0.52);

    // Subtle Rayleigh warm-ochre scattering across the dusk terminator edge.
    litCloud = mix(litCloud, terminatorTint * (0.65 + 0.35 * cloudSample.r), terminatorBand * 0.36 * (1.0 - ringShadow * 0.6));

    float dayWeight = smoothstep(-0.14, 0.50, sunDot);
    // Faint ring-shine bounce onto the ring-facing night hemisphere outside shadow.
    float ringBounce = abs(dot(normal, axis)) * 0.032 * (1.0 - dayWeight);
    vec3 nightBase = nightColor * (0.78 + 0.22 * cloudSample.r) + brightZone * ringBounce;

    vec3 color = mix(nightBase, litCloud, dayWeight);

    // Grazing atmospheric scattering rim strongest on the sunlit arc, fading to a quiet midnight outline.
    float fresnel = pow(1.0 - facing, 4.4);
    float sunRim = smoothstep(-0.34, 0.48, sunDot);
    color += rimColor * fresnel * (0.038 + 0.50 * sunRim);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const atmosphereFragment = /* glsl */ `
  uniform vec3 sun;
  uniform vec3 rimColor;
  varying vec3 vWorld;
  varying vec3 vNormal;

  void main() {
    vec3 normal = normalize(vNormal);
    float facing = abs(dot(normal, normalize(cameraPosition - vWorld)));
    // Outer sphere radius = 1.042 * R -> facing equals 0.281 at the planet limb and 0 at outer edge.
    float radialFade = pow(clamp(facing / 0.281, 0.0, 1.0), 3.0);
    float sunward = smoothstep(-0.38, 0.64, dot(normal, sun));
    float opacity = radialFade * (0.010 + sunward * 0.095);
    gl_FragColor = vec4(rimColor, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const ringFragment = /* glsl */ `
  uniform sampler2D bands;
  uniform vec3 planet;
  uniform vec3 sun;
  uniform vec3 axis;
  uniform float radius;
  uniform vec2 radii;
  varying vec3 vWorld;

  void main() {
    vec3 local = vWorld - planet;
    float radialUv = (length(local) - radii.x) / (radii.y - radii.x);
    vec4 ring = texture2D(bands, vec2(radialUv, 0.5));
    if (ring.a < 0.005) discard;

    // Closest distance to planet core along the ray toward the sun.
    float along = -dot(local, sun);
    float proximity = length(local + sun * max(0.0, along));
    float shadowMask = (1.0 - smoothstep(radius * 0.955, radius * 1.045, proximity)) * smoothstep(0.0, 2.5, along);

    // Subtle ice-particle phase brightness + penumbra atmospheric refraction warmth.
    float sunIncidence = 0.56 + 0.44 * abs(dot(axis, sun));
    float forwardAngle = max(dot(normalize(vWorld - cameraPosition), sun), 0.0);
    float scatterGain = sunIncidence + pow(forwardAngle, 2.2) * 0.20;
    float penumbra = shadowMask * (1.0 - shadowMask) * 4.0;

    vec3 litRgb = ring.rgb * scatterGain;
    vec3 shadowRgb = ring.rgb * vec3(0.095, 0.125, 0.19);
    vec3 color = mix(litRgb, shadowRgb, shadowMask) + vec3(0.20, 0.10, 0.045) * penumbra * ring.rgb;

    // Shadowed rings preserve optical opacity to occlude background stars cleanly.
    gl_FragColor = vec4(color, ring.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const GasGiant = memo(function GasGiant({
  animate = true,
}: {
  animate?: boolean
}) {
  const cloudTexture = useMemo(createGasGiantTexture, [])
  const ringTexture = useMemo(createRingProfileTexture, [])
  const ringGeometry = useMemo(() => new RingGeometry(RING_RADII.x, RING_RADII.y, 128, 1), [])
  const planetMatRef = useRef<ShaderMaterial>(null)

  const planetUniforms = useMemo(
    () => ({
      cloudMap: { value: cloudTexture },
      ringMap: { value: ringTexture },
      planet: { value: PLANET_CENTER },
      sun: { value: CELESTIAL_SUNLIGHT },
      axis: { value: RING_AXIS },
      nightColor: { value: new Color('#081322') },
      deepZone: { value: new Color('#244157') },
      midBand: { value: new Color('#4d748a') },
      brightZone: { value: new Color('#b5c9d4') },
      terminatorTint: { value: new Color('#a68b72') },
      rimColor: { value: new Color('#9dd1de') },
      ringRadii: { value: RING_RADII },
      cloudDrift: { value: 0 },
    }),
    [cloudTexture, ringTexture],
  )

  const atmosphereUniforms = useMemo(
    () => ({
      sun: { value: CELESTIAL_SUNLIGHT },
      rimColor: { value: new Color('#9dd1de') },
    }),
    [],
  )

  const ringUniforms = useMemo(
    () => ({
      bands: { value: ringTexture },
      planet: { value: PLANET_CENTER },
      sun: { value: CELESTIAL_SUNLIGHT },
      axis: { value: RING_AXIS },
      radius: { value: PLANET_RADIUS },
      radii: { value: RING_RADII },
    }),
    [ringTexture],
  )

  useEffect(() => () => {
    cloudTexture.dispose()
    ringTexture.dispose()
    ringGeometry.dispose()
  }, [cloudTexture, ringTexture, ringGeometry])

  useFrame((_, delta) => {
    if (!animate || reducedMotionQuery.matches || !planetMatRef.current) return
    planetMatRef.current.uniforms.cloudDrift.value =
      (planetMatRef.current.uniforms.cloudDrift.value + Math.min(delta, 0.1) * 0.0011) % 1
  })

  return (
    <group position={PLANET_CENTER}>
      {/* Nest both sphere and rings under RING_TILT so cloud belts lie coplanar with the ring plane. */}
      <group rotation={RING_TILT}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[PLANET_RADIUS, 72, 48]} />
          <shaderMaterial
            ref={planetMatRef}
            vertexShader={planetVertex}
            fragmentShader={planetFragment}
            uniforms={planetUniforms}
          />
        </mesh>
        <mesh geometry={ringGeometry}>
          <shaderMaterial
            vertexShader={planetVertex}
            fragmentShader={ringFragment}
            side={DoubleSide}
            transparent
            depthWrite={false}
            forceSinglePass
            uniforms={ringUniforms}
          />
        </mesh>
      </group>
      <mesh renderOrder={0}>
        <sphereGeometry args={[PLANET_RADIUS * 1.042, 56, 36]} />
        <shaderMaterial
          vertexShader={planetVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmosphereUniforms}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </group>
  )
})
