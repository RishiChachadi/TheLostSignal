import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry,
  CylinderGeometry, DoubleSide, InstancedMesh, LinearFilter, Matrix4, MeshLambertMaterial,
  Object3D, PlaneGeometry, Quaternion, RepeatWrapping, ShaderMaterial, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Quality } from '../../state/settings'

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

function ridgedFbm(x: number, z: number, octaves = 5): number {
  let sum = 0
  let amp = 0.56
  let freq = 1
  let weight = 1
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise(x * freq, z * freq) * 2 - 1
    let ridge = 1 - Math.abs(n)
    ridge = ridge * ridge * weight
    weight = Math.max(0.18, Math.min(1, ridge * 1.55))
    sum += ridge * amp
    freq *= 2.11
    amp *= 0.52
  }
  return sum
}

/** Deterministic geological alpine elevation (1 unit = 1 m) with facility pads carved clean. */
export function sampleAlpineElevation(x: number, z: number): number {
  const warpX = x + (valueNoise(x * 0.022, z * 0.022) - 0.5) * 26
  const warpZ = z + (valueNoise(x * 0.022 + 19.3, z * 0.022 - 7.1) - 0.5) * 26
  const primaryRidge = ridgedFbm(warpX * 0.017 + 4.1, warpZ * 0.017 + 2.7, 5)
  const spurNoise = ridgedFbm(warpX * 0.042 - 3.4, warpZ * 0.042 + 8.9, 4)

  // North mountainside backing the facility (Z < -4) & West crag (X < -15)
  const northCliff = Math.max(0, (-z - 3) * 0.48) * (0.78 + 0.45 * spurNoise) + Math.max(0, (-x - 16) * 0.38)
  // East cliff anchoring the timber departure tunnel (X > 20, Z ~ 12)
  const eastCliff = Math.max(0, (x - 19.5) * 0.58) * Math.exp(-Math.pow((z - 12) / 18, 2)) * (0.8 + 0.35 * spurNoise)

  // Deep glacial canyon trough along Z ~ 34
  const valleyCenter = 33 + Math.sin(x * 0.026) * 11
  const valleyDist = Math.abs(z - valleyCenter)
  const valleyDepth = -23 * Math.exp(-Math.pow(valleyDist / 20, 2))

  // Opposite cliff shoulder (Z in 52..115) & distant high alpine peaks (Z > 110)
  const oppositeShoulder = Math.max(0, (z - 50) * 0.34) * (0.42 + primaryRidge * 1.05)
  const distantRise = Math.max(0, (z - 108) * 0.46) * (0.45 + primaryRidge * 1.15)

  let y =
    -11 +
    primaryRidge * 22 +
    spurNoise * 6.5 +
    northCliff +
    eastCliff +
    valleyDepth +
    oppositeShoulder +
    distantRise

  // Signature jagged alpine peaks matching 01-hero.png & 03-exterior.png
  const heroEastD = Math.hypot((x - 52) * 0.78, z - 178)
  const heroEastShape = Math.max(0, 76 - heroEastD * 0.68)
  y += heroEastShape * (0.68 + 0.56 * ridgedFbm(x * 0.032 + 1.7, z * 0.032 - 2.3, 4))

  const heroCenterD = Math.hypot((x - 6) * 0.85, z - 205)
  y += Math.max(0, 66 - heroCenterD * 0.62) * (0.65 + 0.5 * spurNoise)

  const westPeakD = Math.hypot((x + 74) * 0.82, z - 168)
  y += Math.max(0, 62 - westPeakD * 0.64) * (0.68 + 0.48 * primaryRidge)

  // Flat shelf carved cleanly for the distant opposite-cliff research outpost [48, 76]
  const outpostD = Math.hypot((x - 48) / 8.5, (z - 76) / 6.5)
  if (outpostD < 1.35) {
    const blend = Math.max(0, Math.min(1, (1.35 - outpostD) / 0.55))
    y = y * (1 - blend) + 7.5 * blend
  }

  // Carve safe clearance beneath playable Cold Storage rooms, terrace, stairs, and lower walkway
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
  return y
}

function createTerrainDetailTexture(): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const img = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n1 = valueNoise(x * 0.22, y * 0.22)
        const n2 = valueNoise(x * 0.55 + 17, y * 0.55 + 31)
        const strata = Math.sin((y * 0.38 + n1 * 4.2)) * 0.5 + 0.5
        const v = Math.round(196 + (n1 * 0.45 + n2 * 0.35 + strata * 0.2) * 58)
        const i = (y * size + x) * 4
        img.data[i] = v
        img.data[i + 1] = Math.min(255, v + 3)
        img.data[i + 2] = Math.min(255, v + 8)
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

function buildTerrainPatch(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  segX: number,
  segZ: number,
  hazeBlend = 0,
): BufferGeometry {
  const geom = new PlaneGeometry(maxX - minX, maxZ - minZ, segX, segZ)
  geom.rotateX(-Math.PI / 2)
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const pos = geom.attributes.position as BufferAttribute
  const uv = geom.attributes.uv as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx
    const wz = pos.getZ(i) + cz
    pos.setXYZ(i, wx, sampleAlpineElevation(wx, wz), wz)
    uv.setXY(i, wx * 0.08, wz * 0.08)
  }
  geom.computeVertexNormals()

  const norm = geom.attributes.normal as BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const rockDark = new Color('#364255')
  const rockSlate = new Color('#54647a')
  const snowShadow = new Color('#8ea9cc')
  const snowBright = new Color('#e4eef9')
  const alpenglow = new Color('#e3b1b6')
  const distantHaze = new Color('#6e7c9e')
  const tmp = new Color()

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i)
    const wy = pos.getY(i)
    const wz = pos.getZ(i)
    const nx = norm.getX(i)
    const ny = norm.getY(i)

    const rockTone = valueNoise(wx * 0.14, wz * 0.14)
    tmp.copy(rockDark).lerp(rockSlate, rockTone)

    // Snow settles into gullies & slopes; steep cliff ribs expose slate granite
    const gullyBonus = Math.max(0, (0.72 - ny) * 0.15) * valueNoise(wx * 0.06, wz * 0.06)
    const slopeSnow = Math.max(0, Math.min(1, (ny - 0.54 + gullyBonus) / 0.22))
    const snowNoise = valueNoise(wx * 0.08 + 7, wz * 0.08 + 3)
    const snowMask = Math.max(0, Math.min(1, slopeSnow * (0.78 + snowNoise * 0.42)))

    const snowShade = Math.max(0, Math.min(1, 0.36 + nx * 0.42 + (wy > 8 ? 0.24 : 0)))
    const snowCol = snowShadow.clone().lerp(snowBright, snowShade)

    // Warm lavender-pink alpenglow on upper SE-facing ridges
    if (wy > 18) {
      const sunCatch = Math.max(0, nx * 0.7 + 0.3)
      const duskFactor = Math.min(0.55, ((wy - 18) / 48) * sunCatch * 0.65)
      snowCol.lerp(alpenglow, duskFactor)
    }

    tmp.lerp(snowCol, snowMask)
    if (hazeBlend > 0) {
      const altDrop = Math.max(0, Math.min(1, 1 - (wy + 10) / 55))
      tmp.lerp(distantHaze, hazeBlend * (0.35 + 0.65 * altDrop))
    }
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }
  geom.setAttribute('color', new BufferAttribute(colors, 3))
  geom.computeBoundingSphere()
  return geom
}

function paintGeometry(geom: BufferGeometry, hex: string) {
  const count = geom.attributes.position.count
  const c = new Color(hex)
  const cols = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    cols[i * 3] = c.r
    cols[i * 3 + 1] = c.g
    cols[i * 3 + 2] = c.b
  }
  geom.setAttribute('color', new BufferAttribute(cols, 3))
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
  float radial = smoothstep(0.5, 0.06, length(vUv - vec2(0.5)));
  gl_FragColor = vec4(0.46, 0.55, 0.72, radial * 0.44);
}
`

export function MountainTerrain({ quality }: { quality: Quality }) {
  const forestRef = useRef<InstancedMesh>(null)
  const detailed = quality !== 'low'

  const {
    nearCliff, midMountains, farPeaks, detailTex, terrainMat,
    outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat, treeCount, treeMatrices,
  } = useMemo(() => {
    const nearSeg = detailed ? 82 : 54
    const midSegX = detailed ? 88 : 58
    const midSegZ = detailed ? 64 : 42
    const farSegX = detailed ? 92 : 60
    const farSegZ = detailed ? 60 : 40

  const nearCliff = buildTerrainPatch(-58, 66, -42, 46, nearSeg, nearSeg, 0)
  const midMountains = buildTerrainPatch(-250, 290, 38, 138, midSegX, midSegZ, 0.14)
  const farPeaks = buildTerrainPatch(-290, 330, 118, 290, farSegX, farSegZ, 0.36)
  // Taper the front skirt of farPeaks down below midMountains so no floating horizon edge is ever visible
  const farPos = farPeaks.attributes.position as BufferAttribute
  for (let i = 0; i < farPos.count; i++) {
    const fz = farPos.getZ(i)
    if (fz < 132) {
      const t = Math.max(0, (fz - 118) / 14)
      farPos.setY(i, -34 * (1 - t) + farPos.getY(i) * t)
    }
  }
  farPeaks.computeVertexNormals()

    const detailTex = createTerrainDetailTexture()
    const terrainMat = new MeshLambertMaterial({ vertexColors: true, map: detailTex })

    // Distant opposite-cliff research outpost & dual-cable aerial tramway (grounded on carved 7.5 m shelf)
    const baseY = sampleAlpineElevation(48, 76)
    const pylonAY = sampleAlpineElevation(36, 66)
    const pylonBY = sampleAlpineElevation(62, 92)
    const parts: BufferGeometry[] = []
    const glows: BufferGeometry[] = []

    const foundation = new BoxGeometry(6.8, 6.0, 5.0)
    foundation.translate(48, baseY - 2.6, 76)
    parts.push(foundation)
    const cabin = new BoxGeometry(5.6, 2.8, 3.8)
    cabin.translate(48, baseY + 1.4, 76)
    parts.push(cabin)
    const roof = new BoxGeometry(6.2, 0.35, 4.4)
    roof.translate(48, baseY + 2.95, 76)
    parts.push(roof)
    const mastTop = new CylinderGeometry(0.06, 0.09, 2.6, 5)
    mastTop.translate(49.5, baseY + 4.3, 76.5)
    parts.push(mastTop)

    const win = new BoxGeometry(4.0, 0.9, 0.16)
    win.translate(48, baseY + 1.55, 74.02)
    glows.push(win)
    const beacon = new BoxGeometry(0.32, 0.32, 0.32)
    beacon.translate(49.5, baseY + 5.65, 76.5)
    glows.push(beacon)

    for (const [px, py, pz, h] of [
      [36, pylonAY, 66, 9.5],
      [62, pylonBY, 92, 11.0],
    ]) {
      const footing = new BoxGeometry(1.6, 4.0, 1.6)
      footing.translate(px, py - 1.6, pz)
      parts.push(footing)
      const mast = new CylinderGeometry(0.22, 0.52, h + 1.0, 5)
      mast.translate(px, py + h / 2 - 0.5, pz)
      parts.push(mast)
      const arm = new BoxGeometry(3.2, 0.24, 0.3)
      arm.translate(px, py + h - 0.5, pz)
      parts.push(arm)
    }

    // Dual cables + two suspended cable-car gondolas along pylon span
    const pA = new Vector3(36, pylonAY + 8.4, 66)
    const pB = new Vector3(62, pylonBY + 9.9, 92)
    const cableDir = pB.clone().sub(pA)
    const upVec = new Vector3(0, 1, 0)
    const cableQuat = new Quaternion().setFromUnitVectors(upVec, cableDir.clone().normalize())
    for (const sideOffset of [-0.75, 0.75]) {
      const cableSpan = new CylinderGeometry(0.035, 0.035, cableDir.length(), 4)
      cableSpan.applyQuaternion(cableQuat)
      cableSpan.translate((pA.x + pB.x) / 2 + sideOffset, (pA.y + pB.y) / 2, (pA.z + pB.z) / 2 - sideOffset * 0.4)
      parts.push(cableSpan)
    }
    for (const t of [0.34, 0.72]) {
      const gx = pA.x + (pB.x - pA.x) * t - 0.75
      const gy = pA.y + (pB.y - pA.y) * t - 0.9
      const gz = pA.z + (pB.z - pA.z) * t + 0.3
      const hanger = new CylinderGeometry(0.03, 0.03, 1.1, 4)
      hanger.translate(gx, gy + 0.45, gz)
      parts.push(hanger)
      const car = new BoxGeometry(1.0, 0.9, 1.3)
      car.translate(gx, gy - 0.35, gz)
      parts.push(car)
    }

    const outpostGeo = mergeGeometries(parts)!
    const outpostGlowGeo = mergeGeometries(glows)!

    // Clustered 3-tier alpine spruce silhouette with bark trunk & snow-dusted boughs
    const trunk = new CylinderGeometry(0.12, 0.2, 1.8, 5)
    trunk.translate(0, 0.9, 0)
    paintGeometry(trunk, '#2e2520')
    const tier1 = new ConeGeometry(0.95, 2.2, 6)
    tier1.translate(0, 2.2, 0)
    paintGeometry(tier1, '#263a4c')
    const tier2 = new ConeGeometry(0.72, 1.9, 6)
    tier2.translate(0, 3.3, 0)
    paintGeometry(tier2, '#32495e')
    const tier3 = new ConeGeometry(0.45, 1.5, 6)
    tier3.translate(0, 4.3, 0)
    paintGeometry(tier3, '#8aa3be')
    const spruceGeo = mergeGeometries([trunk, tier1, tier2, tier3])!
    const spruceMat = new MeshLambertMaterial({ vertexColors: true })

    // Group trees into natural forest groves along lower valley shelves
    const groves: readonly [number, number, number][] = [
      [-55, 42, 16], [-28, 34, 14], [4, 28, 12], [28, 34, 15], [58, 44, 18],
      [-42, 58, 16], [-12, 54, 14], [18, 52, 14], [46, 58, 14], [74, 56, 15],
    ]
    const treeCount = quality === 'low' ? 110 : quality === 'standard' ? 190 : 260
    const treeMatrices: Matrix4[] = []
    const dummy = new Object3D()
    let rng = 99417
    const next = () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return rng / 4294967296
    }

    for (let i = 0; i < treeCount; i++) {
      const [gx, gz, rad] = groves[i % groves.length]
      const angle = next() * Math.PI * 2
      const dist = Math.sqrt(next()) * rad
      const tx = gx + Math.cos(angle) * dist
      const tz = gz + Math.sin(angle) * dist
      const ty = sampleAlpineElevation(tx, tz)
      // Estimate slope to avoid placing trees on vertical rock cliffs or inside playable structures
      const slopeDx = Math.abs(sampleAlpineElevation(tx + 1.2, tz) - ty)
      const slopeDz = Math.abs(sampleAlpineElevation(tx, tz + 1.2) - ty)
      const tooSteep = Math.hypot(slopeDx, slopeDz) > 1.05
      if (tooSteep || ty < -23 || ty > 7 || tz < 22) {
        dummy.position.set(0, -500, 0)
        dummy.scale.set(0.01, 0.01, 0.01)
      } else {
        const s = 0.72 + next() * 0.78
        dummy.position.set(tx, ty - 0.65, tz)
        dummy.scale.set(s, s * (0.88 + next() * 0.36), s)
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

    return {
      nearCliff, midMountains, farPeaks, detailTex, terrainMat,
      outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat, treeCount, treeMatrices,
    }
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
    midMountains.dispose()
    farPeaks.dispose()
    detailTex.dispose()
    terrainMat.dispose()
    outpostGeo.dispose()
    outpostGlowGeo.dispose()
    mistMat.dispose()
    spruceGeo.dispose()
    spruceMat.dispose()
  }, [nearCliff, midMountains, farPeaks, detailTex, terrainMat, outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat])

  return (
    <group>
      <mesh geometry={nearCliff} material={terrainMat} receiveShadow />
      <mesh geometry={midMountains} material={terrainMat} />
      <mesh geometry={farPeaks} material={terrainMat} />
      <mesh geometry={outpostGeo}>
        <meshLambertMaterial color="#344256" />
      </mesh>
      <mesh geometry={outpostGlowGeo}>
        <meshBasicMaterial color="#ffc474" />
      </mesh>
      <instancedMesh ref={forestRef} args={[spruceGeo, spruceMat, treeCount]} frustumCulled={false} />
      <mesh position={[8, -13, 38]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[185, 78]} />
      </mesh>
      <mesh position={[30, -17, 62]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[230, 96]} />
      </mesh>
    </group>
  )
}
