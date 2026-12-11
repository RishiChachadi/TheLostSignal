import { useEffect, useMemo } from 'react'
import { BackSide, ShaderMaterial, SphereGeometry } from 'three'

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const SKY_FRAGMENT = /* glsl */ `
varying vec3 vDir;
uniform float uTime;
uniform float uReducedMotion;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  float h = clamp(vDir.y, -0.25, 1.0);
  vec3 nadir = vec3(0.11, 0.16, 0.27);
  vec3 horizonWarm = vec3(0.76, 0.56, 0.57);
  vec3 horizonLav = vec3(0.47, 0.40, 0.54);
  vec3 midBlue = vec3(0.18, 0.27, 0.42);
  vec3 zenith = vec3(0.08, 0.13, 0.23);

  vec3 col = mix(nadir, horizonLav, smoothstep(-0.18, 0.03, h));
  col = mix(col, midBlue, smoothstep(0.03, 0.28, h));
  col = mix(col, zenith, smoothstep(0.28, 0.85, h));

  // Soft lavender-pink alpine dusk glow toward the south-east mountain ridge
  float sunAzimuth = max(0.0, dot(normalize(vec2(vDir.x, vDir.z)), normalize(vec2(0.55, 0.83))));
  float horizonBand = exp(-pow((h - 0.045) * 9.0, 2.0));
  col = mix(col, horizonWarm, horizonBand * (0.35 + 0.55 * pow(sunAzimuth, 2.2)));

  // Restrained dusk cloud bands (2-octave FBM, stationary under reduced motion)
  if (h > 0.01) {
    float drift = uReducedMotion > 0.5 ? 0.0 : uTime * 0.004;
    vec2 uv = vDir.xz / (h + 0.22) * 1.45 + vec2(drift, -drift * 0.4);
    float c1 = noise(uv * 2.2);
    float c2 = noise(uv * 4.9 + 3.1);
    float cloud = smoothstep(0.48, 0.82, c1 * 0.65 + c2 * 0.35) * smoothstep(0.02, 0.24, h) * smoothstep(0.92, 0.35, h);
    vec3 cloudTint = mix(vec3(0.32, 0.38, 0.54), vec3(0.75, 0.60, 0.64), pow(sunAzimuth, 1.5) * 0.75);
    col = mix(col, cloudTint, cloud * 0.42);
  }

  // Subtle high-altitude stars near twilight zenith
  if (h > 0.24) {
    vec2 starGrid = floor(vDir.xz / (h + 0.3) * 140.0);
    float s = hash21(starGrid);
    if (s > 0.992) {
      col += vec3(0.75, 0.82, 0.95) * smoothstep(0.24, 0.65, h) * 0.45;
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
`

export function BlueHourSky() {
  const { geometry, material } = useMemo(() => {
    const geometry = new SphereGeometry(320, 28, 18)
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 1 : 0
    const material = new ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uReducedMotion: { value: reduced },
      },
      side: BackSide,
      depthWrite: false,
      fog: false,
    })
    return { geometry, material }
  }, [])

  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])

  return <mesh geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />
}
