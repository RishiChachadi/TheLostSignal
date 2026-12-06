import { useEffect, useMemo } from 'react'
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, Object3D, RepeatWrapping, RGBAFormat,
  SRGBColorSpace,
} from 'three'
import { randomGenerator } from '../../rendering/staticGeometry'
import { Vista } from '../../rendering/Vista'
import { buildRoom } from './buildRoom'
import { buildExterior } from './exterior'

function noiseLattice(width: number, height: number, random: () => number) {
  const grid = Array.from({ length: width * height }, random)
  const value = (x: number, y: number) => grid[(y % height) * width + x % width]
  return (u: number, v: number) => {
    const x = Math.floor(u * width)
    const y = Math.floor(v * height)
    const fx = u * width - x
    const fy = v * height - y
    const a = value(x, y) * (1 - fx) + value(x + 1, y) * fx
    const b = value(x, y + 1) * (1 - fx) + value(x + 1, y + 1) * fx
    return a * (1 - fy) + b * fy
  }
}

function surfaceTexture(surface: 'concrete' | 'wood') {
  const edge = 128
  const random = randomGenerator(surface === 'concrete' ? 3980 : 981)
  const grain = new Uint8Array(edge * edge * 4)
  const mottling = noiseLattice(7, 8, random)
  const pores = noiseLattice(35, 42, random)
  const streak = noiseLattice(surface === 'concrete' ? 31 : 57, 3, random)
  for (let y = 0; y < edge; y++) {
    for (let x = 0; x < edge; x++) {
      const u = x / edge
      const v = y / edge
      const speckle = random()
      const weather = mottling(u, v)
      const vein = streak(u, v)
      const tone = surface === 'concrete'
        ? 186 + weather * 41 + pores(u, v) * 16 + vein * 18 + speckle * 12
          - (speckle < 0.008 ? 26 : 0) - (x % 31 === 0 ? 9 : 0)
        : 160 + weather * 29 + vein * 53 + speckle * 15 - (vein < 0.22 ? 17 : 0)
      const index = (y * edge + x) * 4
      grain[index] = grain[index + 1] = grain[index + 2] = Math.min(255, Math.round(tone))
      grain[index + 3] = 255
    }
  }
  const texture = new DataTexture(grain, edge, edge, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function Receiver() {
  const room = useMemo(buildRoom, [])
  const exterior = useMemo(buildExterior, [])
  const concrete = useMemo(() => surfaceTexture('concrete'), [])
  const wood = useMemo(() => surfaceTexture('wood'), [])
  const concreteMaterial = useMemo(() => new MeshLambertMaterial({ vertexColors: true, map: concrete }), [concrete])
  const lampTarget = useMemo(() => {
    const target = new Object3D()
    target.position.set(-4.90, 0.77, -0.59)
    return target
  }, [])
  useEffect(() => () => {
    concrete.dispose()
    concreteMaterial.dispose()
    wood.dispose()
    for (const geometry of [...Object.values(room), exterior.concrete, exterior.distant, exterior.cables, ...exterior.staircase]) {
      geometry.dispose()
    }
  }, [room, exterior, concrete, concreteMaterial, wood])
  return (
    <>
      <fog attach="fog" args={['#576c7b', 19, 128]} />
      <hemisphereLight args={['#d1dfe7', '#89969a', 1.44]} />
      <directionalLight color="#caddea" intensity={1.34} position={[11, 18, 7]} />
      <primitive object={lampTarget} />
      <spotLight color="#ffd09a" intensity={16.1} distance={3.5} decay={2} angle={0.88}
        penumbra={0.75} position={[-4.879, 1.475, -0.105]} target={lampTarget} />
      <Vista />
      {[room.masonry, exterior.concrete, exterior.distant, ...exterior.staircase].map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} material={concreteMaterial} />
      ))}
      <mesh geometry={room.wood}>
        <meshLambertMaterial vertexColors map={wood} />
      </mesh>
      <mesh geometry={room.props}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room.metal}>
        <meshPhongMaterial vertexColors shininess={26} specular="#3a3935" />
      </mesh>
      <mesh geometry={room.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={exterior.cables}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  )
}
