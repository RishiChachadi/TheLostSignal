import { CatmullRomCurve3, LatheGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { StaticGeometry } from '../../rendering/staticGeometry'
import type { Triplet } from './layout'
import { axial, pipe, rod } from './propGeometry'

export const headphoneAnchor: Triplet = [-4.727, 0.845, -0.087]

export function buildHeadphones(detail: boolean) {
  const rubber = new StaticGeometry()
  const bakelite = new StaticGeometry()
  const hardware = new StaticGeometry()
  const sides = detail ? 16 : 10
  const track = [
    [-0.052, 0.063, -0.132], [-0.15, 0.076, -0.155], [-0.244, 0.090, -0.118],
    [-0.294, 0.093, -0.023], [-0.267, 0.087, 0.074], [-0.178, 0.076, 0.142], [-0.054, 0.062, 0.132],
  ].map(([x, y, z]) => new Vector3(x, y, z))
  const band = new TubeGeometry(new CatmullRomCurve3(track), detail ? 26 : 14, 0.019, 6)
  band.scale(1, 0.64, 1)
  band.translate(0, 0.028, 0)
  rubber.add(band, [0, 0, 0], '#342b25')
  if (detail) {
    const spine = track.map((point): Triplet => [point.x, point.y + 0.004, point.z])
    pipe(hardware, spine, 0.0045, '#796753', 23)
  }

  for (const side of [-1, 1]) {
    const z = side * 0.130
    const cup: Triplet = [0.002, 0.007, z]
    const tilt: Triplet = [side * 0.15, 0, -0.12]
    const lathe = (batch: StaticGeometry, profile: number[][], color: string) => {
      const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides)
      geometry.scale(0.91, 1, 1.12)
      batch.add(geometry, cup, color, tilt)
    }
    lathe(rubber, [[0.032, 0.012], [0.039, 0.004], [0.050, 0.003], [0.059, 0.010],
      [0.061, 0.022], [0.057, 0.033], [0.049, 0.038], [0.039, 0.031], [0.032, 0.024]], '#292623')
    lathe(bakelite, [[0, 0.029], [0.047, 0.029], [0.054, 0.034], [0.055, 0.041],
      [0.050, 0.055], [0.039, 0.062], [0, 0.065]], '#4c3d30')
    if (detail) {
      lathe(hardware, [[0.038, 0.058], [0.039, 0.061], [0.034, 0.065], [0.029, 0.066]], '#8f8069')
      lathe(bakelite, [[0.030, 0.064], [0.027, 0.069], [0, 0.070]], '#5c5749')
    }
    rod(hardware, [-0.081, 0.069, z], [-0.043, 0.063, z], 0.008, '#99866b')
    pipe(hardware, [[-0.047, 0.064, z], [-0.031, 0.055, z + side * 0.041],
      [0.008, 0.049, z + side * 0.069], [0.033, 0.041, z + side * 0.052]], 0.0045, '#87785e', detail ? 10 : 6)
    axial(hardware, [-0.042, 0.058, z], 0.009, 0.009, '#ac9476', 8)
  }
  pipe(rubber, [[0.043, 0.031, -0.16], [0.097, 0.012, -0.177], [0.143, 0.0042, -0.144],
    [0.150, 0.0042, -0.074], [0.093, 0.0042, -0.045], [0.045, 0.0045, -0.077]],
  0.0035, '#302b26', detail ? 22 : 12)
  rod(hardware, [0.045, 0.0045, -0.077], [0.029, 0.0045, -0.086], 0.004, '#a48c69')
  return { rubber: rubber.finish(), bakelite: bakelite.finish(), hardware: hardware.finish() }
}
