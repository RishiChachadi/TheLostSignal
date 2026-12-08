import { memo, useMemo } from 'react'
import { BackSide, Color, Vector3 } from 'three'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uLavender;
  uniform vec3 uPeach;
  uniform vec3 uSunCore;
  uniform vec3 uSunDir;
  varying vec3 vDir;

  void main() {
    vec3 dir = normalize(vDir);
    float up = clamp(dir.y, -0.15, 1.0);

    // Warm golden-peach horizon fading smoothly through dusty lavender into quiet steel-blue zenith
    vec3 sky = mix(uPeach, uLavender, smoothstep(0.02, 0.24, up));
    sky = mix(sky, uZenith, smoothstep(0.22, 0.68, up));

    // Restrained late-afternoon sun glow and gentle atmospheric veil without harsh bloom
    float sunDot = max(dot(dir, uSunDir), 0.0);
    float wideGlow = pow(sunDot, 5.0) * 0.34;
    float innerHalo = pow(sunDot, 42.0) * 0.28;
    float softDisk = smoothstep(0.9965, 0.9992, sunDot) * 0.35;
    sky += uSunCore * (wideGlow + innerHalo + softDisk);

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const PastelSkyDome = memo(function PastelSkyDome() {
  const uniforms = useMemo(() => ({
    uZenith: { value: new Color('#587696') },
    uLavender: { value: new Color('#9e8ea1') },
    uPeach: { value: new Color('#e4baa0') },
    uSunCore: { value: new Color('#ffe0b5') },
    uSunDir: { value: new Vector3(-0.38, 0.24, 0.90).normalize() },
  }), [])

  return (
    <mesh renderOrder={10}>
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
