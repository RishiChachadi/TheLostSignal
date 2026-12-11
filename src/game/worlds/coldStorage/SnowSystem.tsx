import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from 'three'
import type { Quality } from '../../state/settings'

const SNOW_VERTEX = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uReducedMotion;
varying float vAlpha;

bool insideInterior(vec3 p) {
  bool inArchive = p.x >= -11.3 && p.x <= 4.3 && p.z >= -6.9 && p.z <= -0.1 && p.y >= 3.0 && p.y <= 6.8;
  bool inVault = p.x >= 4.2 && p.x <= 13.0 && p.z >= -6.0 && p.z <= -1.0 && p.y >= 3.0 && p.y <= 6.8;
  bool inRest = p.x >= -16.1 && p.x <= -11.1 && p.z >= -3.6 && p.z <= 1.5 && p.y >= 3.0 && p.y <= 6.8;
  bool inArrival = p.x >= -21.2 && p.x <= -16.0 && p.z >= -2.8 && p.z <= 0.6 && p.y >= 3.0 && p.y <= 6.8;
  bool inDepart = p.x >= 20.4 && p.x <= 25.8 && p.z >= 11.0 && p.z <= 14.4 && p.y >= -0.2 && p.y <= 3.6;
  return inArchive || inVault || inRest || inArrival || inDepart;
}

void main() {
  float t = uReducedMotion > 0.5 ? 0.0 : uTime;
  vec3 p = position;
  float fall = mod(p.y - t * (0.72 + aSeed * 0.45) + 4.0, 14.0) - 2.0;
  p.y = fall;
  p.x += sin(t * 0.55 + aSeed * 19.0) * 0.45;
  p.z += cos(t * 0.42 + aSeed * 13.0) * 0.35;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vAlpha = insideInterior(p) ? 0.0 : (0.22 + 0.44 * aSeed) * smoothstep(0.4, 2.8, -mv.z);
  gl_PointSize = clamp(aSize * (220.0 / max(1.0, -mv.z)), 1.1, 5.5);
  gl_Position = projectionMatrix * mv;
}
`

const SNOW_FRAGMENT = /* glsl */ `
varying float vAlpha;
void main() {
  if (vAlpha <= 0.01) discard;
  vec2 c = gl_PointCoord - vec2(0.5);
  float r = length(c);
  if (r > 0.5) discard;
  float soft = (1.0 - smoothstep(0.08, 0.5, r));
  gl_FragColor = vec4(0.88, 0.92, 0.98, soft * vAlpha);
}
`

export function SnowSystem({ quality }: { quality: Quality }) {
  const count = quality === 'low' ? 160 : quality === 'standard' ? 260 : 355

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const sizes = new Float32Array(count)

    let rng = 20261211
    const next = () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return rng / 4294967296
    }

    for (let i = 0; i < count; i++) {
      positions[i * 3] = -18 + next() * 44
      positions[i * 3 + 1] = -2 + next() * 14
      positions[i * 3 + 2] = -4 + next() * 26
      seeds[i] = next()
      sizes[i] = 0.09 + next() * 0.14
    }

    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1))
    geometry.setAttribute('aSize', new BufferAttribute(sizes, 1))
    geometry.computeBoundingSphere()

    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 1 : 0
    const material = new ShaderMaterial({
      vertexShader: SNOW_VERTEX,
      fragmentShader: SNOW_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uReducedMotion: { value: reduced },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })

    return { geometry, material }
  }, [count])

  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])

  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.08)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
