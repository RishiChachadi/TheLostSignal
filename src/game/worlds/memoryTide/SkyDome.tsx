import { useFrame } from '@react-three/fiber'
import { memo, useMemo } from 'react'
import { BackSide, Color, Vector3 } from 'three'

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = /* glsl */ `
  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec3 uZenith;
  uniform vec3 uLavender;
  uniform vec3 uPeach;
  uniform vec3 uSunCore;
  uniform vec3 uSunDir;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 0.0) + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(11.3, 7.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float up = clamp(dir.y, -0.15, 1.0);

    // Rich late-afternoon palette: dusty rose-amber horizon fading into twilight lavender & cool blue zenith
    vec3 sky = mix(uPeach, uLavender, smoothstep(0.01, 0.25, up));
    sky = mix(sky, uZenith, smoothstep(0.22, 0.72, up));

    // Gentle high-altitude cirrus & stratocumulus wisps without heavy noise or blooming
    float t = uTime * (1.0 - uReducedMotion) * 0.0045;
    if (up > 0.02) {
      vec2 skyUv = dir.xz / (up + 0.26);
      float wisp = fbm(skyUv * vec2(0.55, 0.88) + vec2(t, t * 0.4));
      float detail = fbm(skyUv * vec2(1.35, 1.8) - vec2(t * 1.4, 0.2));
      float cloudDensity = smoothstep(0.46, 0.78, wisp * 0.68 + detail * 0.32);
      cloudDensity *= smoothstep(0.02, 0.16, up) * (1.0 - smoothstep(0.60, 0.96, up));

      float sunDotC = max(dot(dir, uSunDir), 0.0);
      vec3 cloudShadow = mix(vec3(0.57, 0.54, 0.64), vec3(0.76, 0.67, 0.69), smoothstep(0.0, 0.7, sunDotC));
      vec3 cloudLit = mix(vec3(0.95, 0.79, 0.67), uSunCore, pow(sunDotC, 2.0) * 0.65);
      vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.32, 0.72, detail + sunDotC * 0.25));
      sky = mix(sky, cloudCol, cloudDensity * 0.52);
    }

    // Distant warm sunset mist glow & soft sun disk
    float sunDot = max(dot(dir, uSunDir), 0.0);
    float wideGlow = pow(sunDot, 4.5) * 0.30;
    float innerHalo = pow(sunDot, 36.0) * 0.24;
    float softDisk = smoothstep(0.9968, 0.9993, sunDot) * 0.32;
    sky += uSunCore * (wideGlow + innerHalo + softDisk);

    // Subtle soft atmospheric veil near horizon to blend distant arches seamlessly
    float horizonMist = exp(-abs(dir.y - 0.02) * 14.0) * 0.18;
    sky = mix(sky, vec3(0.88, 0.75, 0.66), horizonMist);

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const PastelSkyDome = memo(function PastelSkyDome() {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uReducedMotion: { value: reducedMotionQuery.matches ? 1 : 0 },
    uZenith: { value: new Color('#527294') },
    uLavender: { value: new Color('#a38ea0') },
    uPeach: { value: new Color('#e6bda2') },
    uSunCore: { value: new Color('#ffe1b8') },
    uSunDir: { value: new Vector3(-0.38, 0.24, 0.90).normalize() },
  }), [])

  useFrame((_, delta) => {
    uniforms.uTime.value += Math.min(delta, 0.08)
    uniforms.uReducedMotion.value = reducedMotionQuery.matches ? 1 : 0
  })

  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[240, 28, 18]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
      />
    </mesh>
  )
})
