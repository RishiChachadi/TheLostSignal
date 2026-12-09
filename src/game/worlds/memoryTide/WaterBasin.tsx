import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  Color, DataTexture, LinearFilter, Matrix4, Mesh, PerspectiveCamera, Plane, RGBAFormat, ShaderMaterial,
  Vector3, Vector4, WebGLRenderTarget,
} from 'three'
import type { Quality } from '../../state/settings'
import { BASIN_BOUNDS, courtyardFloors, WATER_Y } from './layout'

export interface WaterRipple {
  x: number
  z: number
  t0: number
  strength: number
}

const reflectionScale: Record<Quality, number> = {
  low: 256,
  standard: 512,
  high: 896,
}

const waterVertex = /* glsl */ `
  uniform mat4 uTextureMatrix;
  varying vec3 vWorld;
  varying vec4 vReflCoord;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vReflCoord = uTextureMatrix * world;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const waterFragment = /* glsl */ `
  uniform sampler2D tReflection;
  uniform sampler2D tDepth;
  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec3 uShallowTint;
  uniform vec3 uDeepTint;
  uniform vec3 uSkyTint;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec4 uRipples[8];
  uniform vec4 uBasinBounds;

  varying vec3 vWorld;
  varying vec4 vReflCoord;
  varying vec2 vUv;

  void main() {
    vec2 depthUv = vec2(
      (vWorld.x - uBasinBounds.x) / (uBasinBounds.y - uBasinBounds.x),
      (vWorld.z - uBasinBounds.z) / (uBasinBounds.w - uBasinBounds.z)
    );
    vec4 depthSample = texture2D(tDepth, clamp(depthUv, 0.0, 1.0));
    // Alpha = 0 means submerged under/inside solid stone deck -> discard cleanly outside water basin
    if (depthSample.a < 0.05) discard;

    float waterDepth = depthSample.r;
    float time = uTime * (1.0 - uReducedMotion);

    // Restrained multi-directional surface stillness so architectural reflections remain crisp and readable
    float w1 = sin(vWorld.x * 2.5 + vWorld.z * 2.1 + time * 0.95);
    float w2 = cos(vWorld.x * 1.9 - vWorld.z * 2.9 + time * 0.72);
    float w3 = sin(vWorld.x * 5.1 + vWorld.z * 4.4 - time * 1.15) * 0.35;
    vec2 waveGrad = vec2(w1 * 0.5 + w3 * 0.35, w2 * 0.5 - w3 * 0.3) * 0.0055;

    // Player & paper-boat dynamic concentric ripples
    for (int i = 0; i < 8; i++) {
      vec4 rp = uRipples[i];
      if (rp.w > 0.001) {
        float age = max(0.0, uTime - rp.z);
        vec2 delta = vWorld.xz - rp.xy;
        float dist = length(delta);
        float front = age * 1.55;
        float band = exp(-pow((dist - front) * 2.6, 2.0)) * exp(-age * 0.68) * exp(-dist * 0.24);
        vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0);
        waveGrad += dir * sin((dist - front) * 16.0) * band * rp.w * 0.042;
      }
    }

    vec3 N = normalize(vec3(-waveGrad.x, 1.0, -waveGrad.y));
    vec3 V = normalize(cameraPosition - vWorld);
    float NoV = max(dot(N, V), 0.001);

    // Schlick Fresnel calibrated for tranquil ankle-deep water
    float fresnel = clamp(0.04 + 0.90 * pow(1.0 - NoV, 4.0), 0.05, 0.92);

    // Restrained projective planar reflection lookup keeping inverted colonnades clear
    vec2 reflUv = vReflCoord.xy / max(vReflCoord.w, 0.0001);
    vec2 distortedUv = clamp(reflUv + waveGrad * (0.18 + 0.24 * (1.0 - NoV)), vec2(0.002), vec2(0.998));
    vec3 reflColor = texture2D(tReflection, distortedUv).rgb;
    reflColor = mix(reflColor, uSkyTint, fresnel * 0.14);

    // Depth-dependent absorption tint revealing golden submerged flagstones at shallow margins
    float absorption = exp(-waterDepth * 2.2);
    vec3 transmitted = mix(uDeepTint, uShallowTint, absorption);

    // Soft sunset specular sheen across wave crests
    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 96.0) * 0.42;

    vec3 color = mix(transmitted, reflColor, fresnel) + uSunColor * spec;
    // Steep top-down angles become transparent enough to see submerged floor stone paving clearly
    float alpha = clamp(mix(0.46, 0.95, 1.0 - absorption * (1.0 - fresnel * 0.7)), 0.38, 0.96);

    gl_FragColor = vec4(color, alpha * depthSample.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function buildDepthTexture() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const { minX, maxX, minZ, maxZ } = BASIN_BOUNDS
  for (let py = 0; py < size; py++) {
    const z = minZ + ((py + 0.5) / size) * (maxZ - minZ)
    for (let px = 0; px < size; px++) {
      const x = minX + ((px + 0.5) / size) * (maxX - minX)
      let highest = 0
      for (const slab of courtyardFloors) {
        if (slab === courtyardFloors[0]) continue
        if (x >= slab.minX && x <= slab.maxX && z >= slab.minZ && z <= slab.maxZ) {
          highest = Math.max(highest, slab.topY ?? 0)
        }
      }
      const inWater = highest < WATER_Y ? 1 : 0
      // Softly feather depth right near walls & steps for believable wet edge darkening
      const distCenter = Math.hypot(x / 13, z / 14)
      const depth = inWater ? Math.min(1, 0.25 + 0.55 * (1 - distCenter * 0.35)) : 0
      const idx = (py * size + px) * 4
      data[idx] = Math.round(depth * 255)
      data[idx + 1] = 0
      data[idx + 2] = 0
      data[idx + 3] = inWater ? 255 : 0
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat)
  tex.minFilter = tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

const clipPlane = new Plane(new Vector3(0, 1, 0), -WATER_Y + 0.01)

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

const biasMatrix = new Matrix4().set(
  0.5, 0, 0, 0.5,
  0, 0.5, 0, 0.5,
  0, 0, 0.5, 0.5,
  0, 0, 0, 1,
)

export function WaterBasin({
  quality,
  ripplesRef,
}: {
  quality: Quality
  ripplesRef: RefObject<WaterRipple[]>
}) {
  const meshRef = useRef<Mesh>(null)
  const { gl, scene, camera, size } = useThree()
  const depthTexture = useMemo(buildDepthTexture, [])
  const reflCamera = useMemo(() => new PerspectiveCamera(), [])

  const longEdge = reflectionScale[quality]
  const aspect = Math.max(0.4, size.width / Math.max(1, size.height))
  const rtWidth = aspect >= 1 ? longEdge : Math.round(longEdge * aspect)
  const rtHeight = aspect >= 1 ? Math.round(longEdge / aspect) : longEdge

  const target = useMemo(() => {
    const rt = new WebGLRenderTarget(rtWidth, rtHeight)
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter
    rt.depthBuffer = true
    return rt
  }, [rtWidth, rtHeight])

  const textureMatrix = useMemo(() => new Matrix4(), [])
  const rippleUniforms = useMemo(
    () => Array.from({ length: 8 }, () => new Color(0, 0, 0)), // placeholder not used; we use float arrays below
    [],
  )
  void rippleUniforms

  const uniforms = useMemo(() => ({
    tReflection: { value: target.texture },
    tDepth: { value: depthTexture },
    uTextureMatrix: { value: textureMatrix },
    uTime: { value: 0 },
    uReducedMotion: { value: reducedMotionQuery.matches ? 1 : 0 },
    uShallowTint: { value: new Color('#718a7c') },
    uDeepTint: { value: new Color('#214a4f') },
    uSkyTint: { value: new Color('#d9b69f') },
    uSunColor: { value: new Color('#ffe0b5') },
    uSunDir: { value: new Vector3(-0.38, 0.24, 0.90).normalize() },
    uBasinBounds: { value: new Vector4(BASIN_BOUNDS.minX, BASIN_BOUNDS.maxX, BASIN_BOUNDS.minZ, BASIN_BOUNDS.maxZ) },
    uRipples: {
      value: Array.from({ length: 8 }, () => new Vector4(0, 0, -99, 0)),
    },
  }), [target, depthTexture, textureMatrix])

  useEffect(() => () => {
    target.dispose()
  }, [target])

  useEffect(() => () => {
    depthTexture.dispose()
  }, [depthTexture])

  const eyeWorld = useMemo(() => new Vector3(), [])
  const lookDir = useMemo(() => new Vector3(), [])
  const upDir = useMemo(() => new Vector3(), [])
  const lookTarget = useMemo(() => new Vector3(), [])
  const reflFrameRef = useRef(0)

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return

    const dt = Math.min(delta, 0.08)
    uniforms.uTime.value += dt
    uniforms.uReducedMotion.value = reducedMotionQuery.matches ? 1 : 0

    const poolRipples = ripplesRef.current
    for (let i = 0; i < 8; i++) {
      const rp = poolRipples[i]
      if (rp) {
        uniforms.uRipples.value[i].set(rp.x, rp.z, rp.t0, rp.strength)
      }
    }

    // Low quality updates planar reflection every 2nd rendered frame after initial frame warmup.
    const frameIndex = reflFrameRef.current++
    if (quality === 'low' && frameIndex > 1 && frameIndex % 2 === 1) return

    if (camera instanceof PerspectiveCamera) {
      reflCamera.fov = camera.fov
      reflCamera.aspect = camera.aspect
      reflCamera.near = camera.near
      reflCamera.far = camera.far
      reflCamera.updateProjectionMatrix()
    }

    camera.getWorldPosition(eyeWorld)
    camera.getWorldDirection(lookDir)
    upDir.set(0, 1, 0).applyQuaternion(camera.quaternion)

    // Mirror across y = WATER_Y cleanly using upright basis + negated vertical reflection vector
    reflCamera.position.set(eyeWorld.x, 2 * WATER_Y - eyeWorld.y, eyeWorld.z)
    lookDir.y = -lookDir.y
    upDir.y = -upDir.y
    lookTarget.copy(reflCamera.position).add(lookDir)
    reflCamera.up.copy(upDir)
    reflCamera.lookAt(lookTarget)
    reflCamera.updateMatrixWorld()

    textureMatrix.copy(biasMatrix)
    textureMatrix.multiply(reflCamera.projectionMatrix)
    textureMatrix.multiply(reflCamera.matrixWorldInverse)

    const prevTarget = gl.getRenderTarget()
    const prevClipPlanes = gl.clippingPlanes
    const prevShadowAuto = gl.shadowMap.autoUpdate

    mesh.visible = false
    try {
      gl.clippingPlanes = [clipPlane]
      gl.shadowMap.autoUpdate = false
      gl.setRenderTarget(target)
      gl.clear()
      gl.render(scene, reflCamera)
    } finally {
      gl.setRenderTarget(prevTarget)
      gl.clippingPlanes = prevClipPlanes
      gl.shadowMap.autoUpdate = prevShadowAuto
      mesh.visible = true
    }
  })

  const width = BASIN_BOUNDS.maxX - BASIN_BOUNDS.minX
  const depth = BASIN_BOUNDS.maxZ - BASIN_BOUNDS.minZ

  return (
    <mesh ref={meshRef} position={[0, WATER_Y, 0]} rotation-x={-Math.PI / 2} renderOrder={2}>
      <planeGeometry args={[width, depth, 1, 1]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader={waterVertex}
        fragmentShader={waterFragment}
        uniforms={uniforms as unknown as ShaderMaterial['uniforms']}
      />
    </mesh>
  )
}
