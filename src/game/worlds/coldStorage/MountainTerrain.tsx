import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry,
  CylinderGeometry, DoubleSide, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, MeshLambertMaterial,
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

// Summit, crest direction, extent down the glacier, flank widths and summit height.
const massifs = [
  [-101, 230, -0.38, 107, 37, 66, 67],
  [-53, 254, 0.48, 118, 53, 33, 89],
  [-23, 272, 0.36, 112, 38, 49, 79],
  [38, 274, -0.56, 139, 55, 37, 98],
  [73, 251, -0.24, 105, 43, 51, 72],
  [118, 304, 0.44, 135, 49, 75, 88],
  [169, 175, 0.35, 83, 37, 49, 59],
  [203, 158, 0.52, 77, 32, 36, 84],
  [222, 173, 0.46, 90, 48, 36, 100],
  [246, 154, 0.50, 74, 37, 49, 72],
  [295, 158, -0.50, 62, 34, 53, 71],
  [288, 245, -0.30, 116, 62, 58, 119],
  [27, 433, 0.28, 138, 90, 75, 124],
  [-156, 416, -0.42, 136, 75, 113, 120],
  [175, 462, -0.28, 143, 105, 100, 138],
] as const

function smoothstep(min: number, max: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)))
  return t * t * (3 - 2 * t)
}

function sculptAlpineElevation(x: number, z: number): number {
  const inherited = sampleAlpineElevation(x, z)
  const fissure = ridgedFbm(x * 0.125 + z * 0.053, z * 0.046, 4)
  // Cut diagonal shelves into the local rock outside the carved facility pads.
  const cliff = Math.max(smoothstep(4, 14, -z), smoothstep(26.2, 33, x) * (1 - smoothstep(23, 39, z)))
  const eastSpur = smoothstep(26.2, 49, x) * (1 - smoothstep(22, 48, z)) * smoothstep(-26, -5, z)
  const opposite = smoothstep(48, 61, z) * (1 - smoothstep(83, 107, z))
    * smoothstep(8, 15, Math.hypot(x - 48, z - 76))
  const ledges = ridgedFbm(x * 0.14 + z * 0.084 + 3.4, z * 0.066, 4)
  const local = inherited * (1 - 0.49 * eastSpur)
    + cliff * (13.5 * fissure + 3.4 * Math.sin(x * 0.25 + z * 0.44))
    + opposite * (10.5 * ledges - 2)
  const warp = (valueNoise(x * 0.075, z * 0.058) - 0.5) * 7
  let ridge = 0
  for (const [px, pz, direction, reach, west, east, height] of massifs) {
    const down = pz - z
    const cross = x - px - down * direction + warp
    const flank = Math.abs(cross) / (cross < 0 ? west : east)
    const length = Math.abs(down) / (down > 0 ? reach : reach * 0.56)
    const profile = Math.max(0, 1 - length * 0.83 - flank * 0.73)
    const erosion = Math.sin(cross * 0.37 + down * 0.035) * 2.8 + fissure * 10
    ridge = Math.max(ridge, profile ** 1.24 * (height + erosion))
  }
  const foothills = 5 + 19 * ridgedFbm(x * 0.019 + z * 0.008, z * 0.013 + 8.1)
  const skyline = foothills + ridge + fissure * (2 + ridge * 0.085)
  const blend = smoothstep(89, 149, z)
  return local * (1 - blend) + skyline * blend
}

function createTerrainDetailTexture(high: boolean): CanvasTexture {
  const size = high ? 256 : 128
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
        const grain = n1 * 0.38 + n2 * 0.34 + strata * 0.18 + hash2(x, y) * 0.10
        const v = high ? Math.round(141 + grain * 112) : Math.round(196 + (n1 * 0.45 + n2 * 0.35 + strata * 0.2) * 58)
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
  tex.minFilter = high ? LinearMipmapLinearFilter : LinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

export function buildTerrainPatch(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  segX: number,
  segZ: number,
  hazeBlend = 0,
  high = false,
  skirtEnd = minZ,
): PlaneGeometry {
  const geom = new PlaneGeometry(maxX - minX, maxZ - minZ, segX, segZ)
  geom.rotateX(-Math.PI / 2)
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const pos = geom.attributes.position as BufferAttribute
  const uv = geom.attributes.uv as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx
    const wz = pos.getZ(i) + cz
    let height = high ? sculptAlpineElevation(wx, wz) : sampleAlpineElevation(wx, wz)
    // Include a whole grid cell around the decks so coarse triangles cannot cut through them.
    if (minZ < 0) {
      const dx = (maxX - minX) / segX
      const dz = (maxZ - minZ) / segZ
      if (wx >= -21.4-dx && wx <= 13.2+dx && wz >= -7.2-dz && wz <= 4.2+dz)
        height = Math.min(height, 2.55)
      if (wx >= 3.2-dx && wx <= 26+dx && wz >= 4.2-dz && wz <= 17.6+dz)
        height = Math.min(height, -0.55)
    }
    const skirt = skirtEnd === minZ ? 1 : smoothstep(minZ, skirtEnd, wz)
    pos.setXYZ(i, wx, -36 + (height + 36) * skirt, wz)
    uv.setXY(i, wx * 0.10 + height * 0.015, wz * 0.078 + height * 0.065)
  }
  geom.computeVertexNormals()

  const norm = geom.attributes.normal as BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const rockDark = new Color(high ? '#384050' : '#364255')
  const rockSlate = new Color(high ? '#727179' : '#54647a')
  const snowShadow = new Color(high ? '#8e9db5' : '#8ea9cc')
  const snowBright = new Color(high ? '#edf0f0' : '#e4eef9')
  const alpenglow = new Color('#e3b1b6')
  const distantHaze = new Color(high ? '#8491ae' : '#6e7c9e')
  const tmp = new Color()
  const snowCol = new Color()

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i)
    const wy = pos.getY(i)
    const wz = pos.getZ(i)
    const nx = norm.getX(i)
    const ny = norm.getY(i)

    const bedding = Math.sin(wy * 1.28 + wx * 0.29 - wz * 0.14 + 2.4 * valueNoise(wx * 0.30, wz * 0.26))
    const rockTone = high ? 0.45 + 0.30 * bedding + 0.20 * valueNoise(wx * 0.82, wz * 0.46) : valueNoise(wx * 0.14, wz * 0.14)
    tmp.copy(rockDark).lerp(rockSlate, rockTone)

    // Snow settles into gullies & slopes; steep cliff ribs expose slate granite
    const gullyBonus = Math.max(0, (0.72 - ny) * 0.15) * valueNoise(wx * 0.06, wz * 0.06)
    const slopeSnow = Math.max(0, Math.min(1, (ny - 0.54 + gullyBonus) / 0.22))
    const snowNoise = valueNoise(wx * 0.08 + 7, wz * 0.08 + 3)
    const chute = ridgedFbm(wx * 0.11 + wz * 0.052, wz * 0.026 + 12, 3)
    const summitSnow = smoothstep(47, 102, wy)
    const snowMask = high
      ? smoothstep(0.72, 0.94, ny + 0.34 * chute + 0.10 * snowNoise + 0.13 * smoothstep(11, 74, wy) + summitSnow * 0.105 - 0.075 * bedding)
      : Math.max(0, Math.min(1, slopeSnow * (0.78 + snowNoise * 0.42)))

    const snowShade = Math.max(0, Math.min(1, 0.36 + nx * 0.42 + (wy > 8 ? 0.24 : 0)))
    snowCol.copy(snowShadow).lerp(snowBright, snowShade)

    // Warm lavender-pink alpenglow on upper SE-facing ridges
    if (wy > 18) {
      const sunCatch = Math.max(0, nx * 0.7 + 0.3)
      const duskFactor = Math.min(0.55, ((wy - 18) / 48) * sunCatch * 0.65)
      snowCol.lerp(alpenglow, duskFactor)
    }

    tmp.lerp(snowCol, snowMask)
    const haze = high ? 0.44 * smoothstep(82, 475, Math.hypot(wx, wz)) : hazeBlend
    if (haze > 0) {
      const altDrop = Math.max(0, Math.min(1, 1 - (wy + 10) / 55))
      tmp.lerp(distantHaze, haze * (0.48 + 0.52 * altDrop))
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

// Sample rendered triangles, including their diagonal, to root props on every preset.
function surfaceHeight(geometry: PlaneGeometry, x: number, z: number): number {
  const { width, height, widthSegments, heightSegments } = geometry.parameters
  const p = geometry.attributes.position
  const u = (x - p.getX(0)) / width * widthSegments
  const v = (z - p.getZ(0)) / height * heightSegments
  if (u < 0 || u > widthSegments || v < 0 || v > heightSegments) return -Infinity
  const j = Math.min(Math.floor(u), widthSegments - 1)
  const k = Math.min(Math.floor(v), heightSegments - 1)
  const a = k * (widthSegments + 1) + j
  const b = a + widthSegments + 1
  const fu = u - j
  const fv = v - k
  return fu + fv <= 1
    ? p.getY(a) * (1 - fu - fv) + p.getY(a + 1) * fu + p.getY(b) * fv
    : p.getY(b + 1) * (fu + fv - 1) + p.getY(b) * (1 - fu) + p.getY(a + 1) * (1 - fv)
}

function buildSpruce(high: boolean): BufferGeometry {
  const trunk = new CylinderGeometry(0.055, 0.16, high ? 4.9 : 1.8, 5)
  trunk.translate(0, high ? 2.45 : 0.9, 0)
  paintGeometry(trunk, '#3c3430')
  const boughs: BufferGeometry[] = [trunk]

  if (!high) {
    for (const [radius, height, y, color] of [
      [0.95, 2.2, 2.2, '#263a4c'], [0.72, 1.9, 3.3, '#32495e'], [0.45, 1.5, 4.3, '#8aa3be'],
    ] as const) {
      const tier = new ConeGeometry(radius, height, 6)
      tier.translate(0, y, 0)
      paintGeometry(tier, color)
      boughs.push(tier)
    }
  } else {
    // Stagger five upswept boughs around each whorl. Dark undersides are visible between snow caps.
    const positions: number[] = []
    const indices: number[] = []
    const colors: number[] = []
    const uvs: number[] = []
    const needle = new Color('#273f43')
    const dusted = new Color('#9eafba')
    for (let whorl = 0; whorl < 8; whorl++) {
      const height = 0.92 + whorl * 0.52
      for (let branch = 0; branch < 5; branch++) {
        const azimuth = branch * Math.PI * 0.4 + whorl * 1.51
        const reach = (1.43 - whorl * 0.147) * (0.71 + 0.46 * hash2(whorl, branch))
        const c = Math.cos(azimuth)
        const s = Math.sin(azimuth)
        const offset = positions.length / 3
        for (const [out, across, up, snow] of [
          [0, 0, 0, 0], [0.43, 0.28, -0.22, 0], [0.68, 0.17, -0.13, 0.18],
          [1, 0, 0.03, 0.28], [0.7, -0.15, -0.12, 0.15], [0.39, -0.28, -0.24, 0],
          [0.38, 0, 0.19, 0.86], [0.34, 0, -0.31, 0],
        ]) {
          positions.push((out * c - across * s) * reach, height + up * reach, (out * s + across * c) * reach)
          const tint = needle.clone().lerp(dusted, snow * (0.63 + 0.35 * hash2(branch + 13, whorl)))
          colors.push(tint.r, tint.g, tint.b)
          uvs.push(out, across + 0.5)
        }
        for (let edge = 0; edge < 6; edge++) {
          const next = (edge + 1) % 6
          indices.push(offset + edge, offset + next, offset + 6, offset + next, offset + edge, offset + 7)
        }
      }
    }
    const crown = new ConeGeometry(0.22, 0.84, 5)
    crown.translate(0.02, 4.68, -0.03)
    paintGeometry(crown, '#687f89')
    boughs.push(crown)
    const branches = new BufferGeometry()
    branches.setIndex(indices)
    branches.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    branches.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    branches.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
    branches.computeVertexNormals()
    boughs.push(branches)
  }

  const spruce = mergeGeometries(boughs)!
  for (const branch of boughs) branch.dispose()
  return spruce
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
  float radial = 1.0 - smoothstep(0.06, 0.5, length(vUv - vec2(0.5)));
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

    const high = quality === 'high'
    const nearCliff = high
      ? buildTerrainPatch(-76, 85, -68, 48, 158, 120, 0, true)
      : buildTerrainPatch(-58, 66, -42, 48, nearSeg, nearSeg)
    const midMountains = high
      ? buildTerrainPatch(-300, 355, 40, 201, 270, 100, 0.12, true, 48)
      : buildTerrainPatch(-250, 290, 40, 138, midSegX, midSegZ, 0.14, false, 48)
    const farPeaks = high
      ? buildTerrainPatch(-300, 355, 201, 570, 270, 168, 0.29, true)
      : buildTerrainPatch(-290, 330, 118, 290, farSegX, farSegZ, 0.36, false, 132)

    const detailTex = createTerrainDetailTexture(high)
    const terrainMat = new MeshLambertMaterial({ vertexColors: true, map: detailTex })
    if (high) {
      terrainMat.onBeforeCompile = (shader) => {
        const varyings = 'varying vec3 terrainPoint; varying vec3 terrainNormal;\n'
        shader.vertexShader = varyings + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n terrainPoint = position; terrainNormal = normal;',
        )
        shader.fragmentShader = varyings + shader.fragmentShader.replace(
          '#include <map_fragment>',
          `vec3 axis = pow(abs(normalize(terrainNormal)), vec3(4.0));
          axis /= axis.x + axis.y + axis.z;
          vec3 p = terrainPoint * 0.28;
          vec3 layersX = texture2D(map, vec2(p.z + p.y * 0.2, p.y - p.z * 0.24)).rgb;
          vec3 layersY = texture2D(map, p.xz * 0.7).rgb;
          vec3 layersZ = texture2D(map, vec2(p.x, p.y + p.x * 0.20)).rgb;
          vec3 minerals = layersX * axis.x + layersY * axis.y + layersZ * axis.z;
          diffuseColor.rgb *= mix(minerals * 1.14, vec3(1.0), axis.y * 0.52);`,
        ).replace(
          '#include <fog_fragment>',
          `#include <fog_fragment>
          // Valley haze hugs the ravine; let the snow crests retain their contrast.
          #ifdef USE_FOG
          float basin = (1.0 - smoothstep(-19.0, 19.0, terrainPoint.y)) * smoothstep(14.0, 150.0, vFogDepth);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, basin * 0.40);
          #endif`,
        )
      }
    }

    // Distant opposite-cliff research outpost & dual-cable aerial tramway (grounded on carved 7.5 m shelf)
    const ground = (x: number, z: number) => Math.max(surfaceHeight(nearCliff, x, z), surfaceHeight(midMountains, x, z))
    const baseY = ground(48, 76)
    const pylonAY = ground(36, 66)
    const pylonBY = ground(62, 92)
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
    for (const part of [...parts, ...glows]) part.dispose()

    const spruceGeo = buildSpruce(high)
    const spruceMat = new MeshLambertMaterial({ vertexColors: true })
    const groves: [number, number, number][] = [
      [-55, 42, 16], [-28, 34, 14], [4, 28, 12], [28, 34, 15], [58, 44, 18],
      [-42, 58, 16], [-12, 54, 14], [18, 52, 14], [46, 58, 14], [74, 56, 15],
    ]
    if (high) groves.push([-78, 76, 23], [-58, 105, 24], [5, 92, 24], [85, 92, 18], [109, 104, 25])
    const candidates = quality === 'low' ? 110 : high ? 650 : 190
    const treeMatrices: Matrix4[] = []
    const dummy = new Object3D()
    let rng = 99417
    const next = () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return rng / 4294967296
    }

    for (let i = 0; i < candidates; i++) {
      const [gx, gz, rad] = groves[i % groves.length]
      const angle = next() * Math.PI * 2
      const dist = Math.sqrt(next()) * rad
      const tx = gx + Math.cos(angle) * dist
      const tz = gz + Math.sin(angle) * dist
      const ty = ground(tx, tz)
      const slope = Math.hypot(ground(tx + 1.2, tz) - ty, ground(tx, tz + 1.2) - ty)
      if (!Number.isFinite(ty) || slope > (high ? 1.25 : 1.05) || ty < -24 || ty > (high ? 16 : 7) || tz < 22) continue
      if (Math.hypot(tx - 48, tz - 76) < 9 || Math.hypot(tx - 36, tz - 66) < 3 || Math.hypot(tx - 62, tz - 92) < 3) continue
      const scale = high ? 0.38 + next() ** 1.6 * 0.82 : 0.72 + next() * 0.78
      dummy.position.set(tx, ty - 0.32, tz)
      dummy.scale.set(scale, scale * (0.86 + next() * 0.40), scale)
      dummy.rotation.y = next() * Math.PI * 2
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
      outpostGeo, outpostGlowGeo, mistMat, spruceGeo, spruceMat, treeCount: treeMatrices.length, treeMatrices,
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
      {quality !== 'high' && <mesh position={[8, -13, 38]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[185, 78]} />
      </mesh>}
      {quality !== 'high' && <mesh position={[30, -17, 62]} rotation={[-Math.PI / 2, 0, 0]} material={mistMat}>
        <planeGeometry args={[230, 96]} />
      </mesh>}
    </group>
  )
}
