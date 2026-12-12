import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

// Original fictional shop and equipment lettering. No external font requests.
const plates = [
  ['つきの商店', -4.61, 3.03, -47.5, 0, 4.87, 0.49, '#492e20', '#ffd692'],
  ['珈琲とパン', 5.54, 3.03, -47.49, 0, 4.86, 0.49, '#153438', '#bee2db'],
  ['営業中', -2.36, 1.98, -48.12, 0, 0.96, 0.34, '#ffe2ae', '#a14029'],
  ['青葉クリーニング', 3.167, 2.83, -13.5, -1, 3.62, 0.32, '#3b5359', '#aba68e'],
  ['月の水', 2.684, 0.812, -10.21, -1, 0.47, 0.25, '#213b58', '#89bccc'],
  ['つめたい', 3.11, 1.27, -9.825, 0, 0.59, 0.36, '#c0dde2', '#3a5866'],
  ['二丁目  8', -2.396, 1.98, -9, 1, 0.215, 0.156, '#d9e0dc', '#255456'],
  ['〒  郵便', -3.248, 1.14, -5.1, 1, 0.29, 0.094, '#312922', '#83786b'],
  ['自転車', -2.828, 2.76, -21.45, 1, 2.44, 0.27, '#efd8ac', '#22473e'],
  ['止まれ', -1.02, 4.46, -43.92, 0, 1.79, 0.4, '#ffffff', '#36606b'],
] as const
export function Signs() {
  const labels = useMemo(
    () =>
      plates.map(([message, , , , , w, h, ink, paper]) => {
        const c = document.createElement('canvas')
        c.width = 512
        c.height = Math.max(48, Math.round((c.width * h) / w))
        const ctx = c.getContext('2d')!
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold ' + Math.floor(c.height * 0.69) + 'px sans-serif'
        ctx.fillText(message.split('').join(' '), c.width / 2, c.height * 0.54, c.width * 0.9)
        const map = new CanvasTexture(c)
        map.colorSpace = SRGBColorSpace
        map.anisotropy = 4
        return map
      }),
    [],
  )
  useEffect(() => () => labels.forEach((t) => t.dispose()), [labels])
  return (
    <>
      {plates.map(([text, x, y, z, r, w, h], i) => (
        <mesh key={text} position={[x, y, z]} rotation={[0, (r * Math.PI) / 2, 0]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={labels[i]} />
        </mesh>
      ))}
    </>
  )
}
