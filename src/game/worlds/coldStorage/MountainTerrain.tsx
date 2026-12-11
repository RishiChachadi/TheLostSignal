import { useEffect, useMemo, useRef } from 'react'
import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, InstancedMesh,
  Matrix4, MeshLambertMaterial, Object3D, PlaneGeometry, Quaternion, ShaderMaterial, Vector3,
} from 'three'
import type { Quality } from '../../state/settings'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BoxGeometry, CylinderGeometry } from 'three'

function hash2(ix: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263)
  n = (n ^ (n >> 13)) >>> 0
  n = Math.imul(n, 1274126177) >>> 0
  return ((n ^ (n >> 16)) >>> 0) / 4294967296
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function ridgedFbm(x: number, z: number, octaves = 4): number {
  let sum = 0
  let amp = 0.55
  let freq = 1
  let weight = 1
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise(x * freq, z * freq) * 2 - 1
    let ridge = 1 - Math.abs(n)
    ridge = ridge * ridge * weight
    weight = Math.max(0.15, Math.min(1, ridge * 1.45))
    sum += ridge * amp
    freq *= 2.07
    amp *= 0.52
  }
  return sum
}

/** Deterministic elevation function (1 unit = 1 m) keeping playable facility pads carved clean. */
export function sampleAlpineElevation(x: number, z: number): number {
  const warpX = x + (valueNoise(x * 0.028, z * 0.028) - 0.5) * 18
  const warpZ = z + (valueNoise(x * 0.028 + 19.3, z * 0.028 - 7.1) - 0.5) * 18
  const baseRidge = ridgedFbm(warpX * 0.022 + 4.1, warpZ * 0.022 + 2.7, 4)

  // North mountainside backing the facility (Z < -5) & west crag (X < -15)
  const northCliff = Math.max(0, (-z - 3) * 0.42) + Math.max(0, (-x - 16) * 0.35)
  // East departure cliff face (X > 20, Z in [-10..20])
  const eastCliff = Math.max(0, (x - 19.5) * 0.52) * Math.exp(-Math.pow((z - 12) / 18, 2))
  // Deep glacial canyon trough along Z ~ 34
  const valleyDist = Math.abs(z - 32 - Math.sin(x * 0.03) * 10)
  const valleyDepth = -22 * Math.exp(-Math.pow(valleyDist / 22, 2))

  // Opposite ridge & distant alpine peaks (Z > 54)
  const oppositeShoulder = Math.max(0, (z - 52) * 0.36) * (0.45 + baseRidge * 0.95)
  const highPeaks = Math.max(0, (z - 98) * 0.48) * (0.5 + ridgedFbm(warpX * 0.015 + 11, warpZ * 0.015 + 5, 4))

  let y = -10 + baseRidge * 18 + northCliff + eastCliff + valleyDepth + oppositeShoulder + highPeaks

  // Hero central-east peak silhouette matching concept art (around X=48, Z=155)
  const peakD = Math.hypot((x - 42) * 0.9, z - 152)
  y += Math.max(0, 62 - peakD * 0.72) * (0.72 + 0.38 * ridgedFbm(x * 0.04, z * 0.04, 3))

  // Secondary western peak (X=-64, Z=145)
  const westPeakD = Math.hypot((x + 64) * 0.85, z - 145)
  y += Math.max(0, 44 - westPeakD * 0.65)

  // Carve safe clearance beneath playable Cold Storage rooms, terrace, stairs, and lower walkway
  const padUpper = Math.max(
    Math.min(1, Math.max(0, 1 - Math.hypot((x + 4) / 14, (z + 1) / 7.5))),
    0,
  )
  if (x >= -22.5 && x <= 14.5 && z >= -8.5 && z <= 6.2) {
    const fadeX = Math.min(1, Math.min(x + 22.5, 14.5 - x) / 3.0)
    const fadeZ = Math.min(1, Math.min(z + 8.5, 6.2 - z) / 2.4)
    const blend = Math.max(0, Math.min(fadeX, fadeZ))
    const maxAllowed = x < -14 ? 2.6 : 1.4
    y = y * (1 - blend) + Math.min(y, maxAllowed) * blend
  }
  if (x >= 2.0 && x <= 26.5 && z >= 4.0 && z <= 19.5) {
    const fadeX = Math.min(1, Math.min(x - 2.0, 26.5 - x) / 2.6)
    const fadeZ = Math.min(1, Math.min(z - 4.0, 19.5 - z) / 2.4)
    const blend = Math.max(0, Math.min(fadeX, fadeZ))
    y = y * (1 - blend) + Math.min(y, -1.6) * blend
  }
  void padUpper
  return y
}

function buildTerrainPatch(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  segX: number,
  segZ: number,
): BufferGeometry {
  const geom = new PlaneGeometry(maxX - minX, maxZ - minZ, segX, segZ)
  geom.rotateX(-Math.PI / 2)
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const pos = geom.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx
    const wz = pos.getZ(i) + cz
    pos.setXYZ(i, wx, sampleAlpineElevation(wx, wz), wz)
  }
  geom.computeVertexNormals()

  const norm = geom.attributes.normal as BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const rockDark = new Color('#1e2633')
  const rockSlate = new Color('#333f52')
  const snowShadow = new Color('#8ea4c2')
  const snowBright = new Color('#dce6f2')
  const duskRim = new Color('#c99ba6')
  const tmp = new Color()

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i)
    const wy = pos.getY(i)
    const wz = pos.getZ(i)
    const nx = norm.getX(i)
    const ny = norm.getY(i)

    const rockTone = valueNoise(wx * 0.14, wz * 0.14)
    tmp.copy(rockDark).lerp(rockSlate, rockTone)

    // Snow accumulates on flatter slopes and slightly higher shelves
    const slopeSnow = Math.max(0, Math.min(1, (ny - 0.56) / 0.24))
    const snowNoise = valueNoise(wx * 0.08 + 7, wz * 0.08 + 3)
    const snowMask = Math.max(0, Math.min(1, slopeSnow * (0.75 + snowNoise * 0.45)))

    const snowShade = Math.max(0, Math.min(1, 0.35 + nx * 0.45 + (wy > 10 ? 0.2 : 0)))
    const snowCol = snowShadow.clone().lerp(snowBright, snowShade)
    // Lavender-pink sunset rim kiss on high alpine flanks facing East/South-East
    if (wy > 16 && nx > 0.08) {
      const duskFactor = Math.min(0.45, ((wy - 16) / 45) * (0.2 + nx * 0.6))
      snowCol.lerp(duskRim, duskFactor)
    }

    tmp.lerp(snowCol, snowMask)
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }
  geom.setAttribute('color', new BufferAttribute(colors, 3))
  geom.computeBoundingSphere()
  return geom
}

const MIST_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const MIST_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
  float radial = smoothstep(0.5, 0.08, length(vUv - vec2(0.5)));
  gl_FragColor = vec4(0.36, 0.44, 0.58, radial * 0.36);
}
`

export function MountainTerrain({ quality }: { quality: Quality }) {
  const forestRef = useRef<InstancedMesh>(null)
  const detailed = quality !== 'low'

  const { nearCliff, alpineRange, outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat, treeCount, treeMatrices } =
    useMemo(() => {
      const nearSeg = detailed ? 68 : 44
      const farSeg = detailed ? 80 : 52
      const nearCliff = buildTerrainPatch(-58, 66, -42, 46, nearSeg, nearSeg)
      const alpineRange = buildTerrainPatch(-210, 220, 38, 250, farSeg, farSeg)

      // Distant opposite-cliff research outpost & cable-car pylons (around X=48, Z=76)
      const baseY = sampleAlpineElevation(48, 76) - 0.6
      const pylonAY = sampleAlpineElevation(36, 66) - 0.5
      const pylonBY = sampleAlpineElevation(62, 92) - 0.5
      const parts: BufferGeometry[] = []
      const glows: BufferGeometry[] = []

      const cabin = new BoxGeometry(5.6, 3.6, 3.8)
      cabin.translate(48, baseY + 1.1, 76)
      parts.push(cabin)
      const roof = new BoxGeometry(6.2, 0.35, 4.4)
      roof.translate(48, baseY + 3.0, 76)
      parts.push(roof)

      const win = new BoxGeometry(3.8, 0.85, 0.15)
      win.translate(48, baseY + 1.65, 74.05)
      glows.push(win)

      for (const [px, py, pz, h] of [
        [36, pylonAY, 66, 9.0],
        [62, pylonBY, 92, 10.5],
      ]) {
        const mast = new CylinderGeometry(0.24, 0.52, h, 5)
        mast.translate(px, py + h / 2, pz)
        parts.push(mast)
        const arm = new BoxGeometry(3.2, 0.22, 0.28)
        arm.translate(px, py + h - 0.4, pz)
        parts.push(arm)
      }

      // Exact cable span connecting pylon A to pylon B
      const pA = new Vector3(36, pylonAY + 8.6, 66)
      const pB = new Vector3(62, pylonBY + 10.1, 92)
      const cableDir = pB.clone().sub(pA)
      const cableSpan = new CylinderGeometry(0.04, 0.04, cableDir.length(), 4)
      cableSpan.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), cableDir.clone().normalize()))
      cableSpan.translate((pA.x + pB.x) / 2, (pA.y + pB.y) / 2, (pA.z + pB.z) / 2)
      parts.push(cableSpan)

      const outpostGeo = mergeGeometries(parts)!
      const outpostGlowGeo = mergeGeometries(glows)!

      // Spruce tree silhouette (merged 2-cone silhouette)
      const c1 = new ConeGeometry(0.78, 3.0, 5)
      c1.translate(0, 1.6, 0)
      const c2 = new ConeGeometry(0.54, 2.4, 5)
      c2.translate(0, 3.0, 0)
      const spruceGeo = mergeGeometries([c1, c2])!
      const spruceMat = new MeshLambertMaterial({ color: '#1f2e3e' })

      const treeCount = quality === 'low' ? 65 : quality === 'standard' ? 125 : 180
      const treeMatrices: Matrix4[] = []
      const dummy = new Object3D()
      let rng = 99417
      const next = () => {
        rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
        return rng / 4294967296
      }
      for (let i = 0; i < treeCount; i++) {
        const tx = -95 + next() * 200
        const tz = 26 + next() * 68
        const ty = sampleAlpineElevation(tx, tz)
        if (ty < -22 || ty > 8) {
          dummy.position.set(0, -500, 0)
        } else {
          const s = 0.8 + next() * 0.9
          dummy.position.set(tx, ty - 0.3, tz)
          dummy.scale.set(s, s * (0.9 + next() * 0.4), s)
          dummy.rotation.y = next() * Math.PI * 2
        }
        dummy.updateMatrix()
        treeMatrices.push(dummy.matrix.clone())
      }

      const mistMat = new ShaderMaterial({
        vertexShader: MIST_VERTEX,
        fragmentShader: MIST_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      })

      return { nearCliff, alpineRange, outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat, treeCount, treeMatrices }
    }, [detailed, quality])

  useEffect(() => {
    const mesh = forestRef.current
    if (!mesh) return
    for (let i = 0; i < treeCount; i++) {
      mesh.setMatrixAt(i, treeMatrices[i])
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [treeCount, treeMatrices])

  useEffect(() => () => {
    nearCliff.dispose()
    alpineRange.dispose()
    outpostGeo.dispose()
    outpostGlowGeo.dispose()
    mistMat.dispose()
    spruceGeo.dispose()
    spruceMat.dispose()
  }, [nearCliff, alpineRange, outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat])

  return (
    <group>
      <mesh geometry={nearCliff} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={alpineRange}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={outpostGeo}>
        <meshLambertMaterial color="#273242" />
      </mesh>
      <mesh geometry={outpostGlowGeo}>
        <meshBasicMaterial color="#ffbe6a" />
      </mesh>
      <instancedMesh ref={forestRef} args={[spruceGeo, spruceMat, treeCount]} frustumCulled={false} />
      <mesh position={[12, -13, 38]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[170, 75]} />
      </mesh>
      <mesh position={[35, -17, 56]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[210, 90]} />
      </mesh>
    </group>
  )
}
