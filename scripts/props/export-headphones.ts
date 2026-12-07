import { mkdir, writeFile } from 'node:fs/promises'
import { Mesh, MeshStandardMaterial, Scene } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildHeadphones } from '../../src/game/worlds/receiver/headphoneGeometry'

// Node supplies Blob and ArrayBuffer but omits the browser's FileReader.
class BinaryReader {
  result: ArrayBuffer | null = null
  onloadend?: () => void

  readAsArrayBuffer(blob: Blob) {
    void blob.arrayBuffer().then((result) => {
      this.result = result
      this.onloadend?.()
    })
  }
}
Object.assign(globalThis, { FileReader: BinaryReader })

const scene = new Scene()
const finishes = {
  rubber: { roughness: 0.94, metalness: 0 },
  bakelite: { roughness: 0.50, metalness: 0 },
  hardware: { roughness: 0.38, metalness: 0.60 },
}
for (const [name, geometry] of Object.entries(buildHeadphones(true))) {
  const indexed = mergeVertices(geometry)
  const material = new MeshStandardMaterial({ name, vertexColors: true, ...finishes[name as keyof typeof finishes] })
  const mesh = new Mesh(indexed, material)
  mesh.name = name
  scene.add(mesh)
  geometry.dispose()
  console.log(name, (indexed.index?.count ?? indexed.getAttribute('position').count) / 3, 'triangles')
}
const asset = await new GLTFExporter().parseAsync(scene, { binary: true })
if (!(asset instanceof ArrayBuffer)) throw new Error('GLB export did not return binary data')
await mkdir('src/assets/props', { recursive: true })
await writeFile('src/assets/props/receiver-headphones.glb', new Uint8Array(asset))
console.log(asset.byteLength, 'bytes')
