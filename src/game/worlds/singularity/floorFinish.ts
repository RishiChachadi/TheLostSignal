import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import type { Quality } from '../../state/settings'
import { armillary, bench, benchPoint, consoles, entryWidth, entryX, ribs, ribBaseX, telescope } from './layout'

const west = -12
const north = -19
const width = 24
const depth = 43

export function floorUV(x: number, z: number): [number, number] {
  return [(x - west) / width, 1 - (z - north) / depth]
}

export function createFloorFinish(quality: Quality) {
  const canvas = document.createElement('canvas')
  const low = quality === 'low'
  canvas.width = low ? 1024 : 1536
  canvas.height = low ? 2048 : 2560
  const c = canvas.getContext('2d')!
  c.setTransform(canvas.width / width, 0, 0, canvas.height / depth, -west * canvas.width / width, -north * canvas.height / depth)
  c.fillStyle = '#dbd9d0'
  c.fillRect(west, north, width, depth)

  function pool(x: number, z: number, rx: number, rz: number, centre: string, edge: string, angle = 0) {
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.scale(rx, rz)
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, centre)
    gradient.addColorStop(1, edge)
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }

  pool(2.3, -8.6, 5.3, 14, '#fff0cc', '#fff0cc00', .29)

  function rule(x1: number, z1: number, x2: number, z2: number, thickness: number) {
    c.lineWidth = thickness
    c.beginPath()
    c.moveTo(x1, z1)
    c.lineTo(x2, z2)
    c.stroke()
  }

  for (const colour of ['#67563d', '#b6a17b']) {
    const bevel = colour === '#67563d'
    c.strokeStyle = colour
    c.lineCap = 'butt'
    for (const z of [2.1, -7.75]) {
      for (const [radius, width] of [[1.13, .044], [2.15, .060], [2.25, .032], [3.65, .055], [3.88, .030]]) {
        c.lineWidth = width - (bevel ? 0 : .017)
        c.beginPath()
        c.arc(0, z, radius, 0, 2 * Math.PI)
        c.stroke()
      }
      for (let mark = 0; mark < 24; mark++) {
        const angle = mark * Math.PI / 12
        const radius = mark % 6 ? .12 : .22
        rule(Math.sin(angle) * (3.19 - radius), z + Math.cos(angle) * (3.19 - radius),
          Math.sin(angle) * (3.19 + radius), z + Math.cos(angle) * (3.19 + radius), bevel ? .034 : .018)
      }
    }
    for (const x of [-1.25, -1.12, 1.12, 1.25]) rule(x, -13.35, x, 6.95, bevel ? .047 : .027)
    for (const side of [-1, 1]) {
      const edge = entryX + side * (entryWidth / 2 - .16)
      rule(edge, 14.43, edge, 23.72, bevel ? .055 : .033)
      rule(entryX + side * .53, 12.225, entryX + side * .53, 14.575, bevel ? .045 : .027)
    }
  }

  for (const side of [-1, 1]) {
    pool(side * 11.5, -1.7, 4.25, 23, '#202a38a0', '#202a3800')
    for (const z of ribs) pool(side * ribBaseX, z, 1.43, 1.2, '#333123ae', '#33312300')
  }
  pool(bench.x, bench.z + .2, 2.66, .84, '#2c30384a', '#2c303800')
  for (const angle of [-.33, -.128, .128, .33]) {
    const [x, , z] = benchPoint(angle)
    pool(x, z, .46, .55, '#27232ac4', '#27232a00')
  }
  for (const { x, z } of [armillary, telescope, ...consoles]) {
    pool(x, z + .27, 1.54, 1.7, '#25283376', '#25283300')
    pool(x, z, 1.0, .95, '#252833a5', '#25283300')
  }

  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.minFilter = LinearMipmapLinearFilter
  map.anisotropy = low ? 4 : 8
  return map
}
