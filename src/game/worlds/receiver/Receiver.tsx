import { useEffect, useMemo } from 'react'
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace,
} from 'three'
import { randomGenerator } from '../../rendering/staticGeometry'
import { Vista } from '../../rendering/Vista'
import { buildExterior, buildRoom } from './buildRoom'

function concreteTexture() {
  const edge = 128
  const random = randomGenerator(3980)
  const grain = new Uint8Array(edge * edge * 4)
  const lattice = Array.from({ length: 64 }, () => random())
  const value = (x: number, y: number) => lattice[(y % 8) * 8 + x % 8]
  for (let y = 0; y < edge; y++) {
    for (let x = 0; x < edge; x++) {
      const gx = Math.floor(x / 16)
      const gy = Math.floor(y / 16)
      const fx = (x % 16) / 16
      const fy = (y % 16) / 16
      const a = value(gx, gy) * (1 - fx) + value(gx + 1, gy) * fx
      const b = value(gx, gy + 1) * (1 - fx) + value(gx + 1, gy + 1) * fx
      const tone = 180 + 56 * (a * (1 - fy) + b * fy) + 25 * random() - (x % 32 === 0 ? 16 : 0)
      const index = (y * edge + x) * 4
      grain[index] = grain[index + 1] = grain[index + 2] = tone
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
  const texture = useMemo(concreteTexture, [])
  useEffect(() => () => {
    texture.dispose()
    for (const geometry of [...Object.values(room), ...Object.values(exterior)]) geometry.dispose()
  }, [room, exterior, texture])
  return (
    <>
      <fog attach="fog" args={['#394c5a', 15, 79]} />
      <hemisphereLight args={['#d9e8f2', '#829298', 1.6]} />
      <directionalLight color="#bdd8ed" intensity={1.36} position={[12, 19, -13]} />
      <pointLight color="#ffbc73" intensity={26} distance={5.8} decay={2} position={[-4.61, 1.52, -0.12]} />
      <Vista />
      <mesh geometry={room.masonry}>
        <meshLambertMaterial vertexColors map={texture} />
      </mesh>
      <mesh geometry={room.props}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={exterior.concrete}>
        <meshLambertMaterial vertexColors map={texture} />
      </mesh>
      <mesh geometry={exterior.wires}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  )
}
