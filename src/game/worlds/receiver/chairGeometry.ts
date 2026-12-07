import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'
import type { StaticGeometry } from '../../rendering/staticGeometry'
import { chair, type Triplet } from './layout'
import { pipe, rod, rounded } from './propGeometry'

export function addChair(fabric: StaticGeometry, enamel: StaticGeometry, hardware: StaticGeometry, rubber: StaticGeometry) {
  const [[x, , z]] = chair
  const at = (dx: number, y: number, dz: number): Triplet => [x + dx, y, z + dz]
  const dark = '#4f4b41'
  const piping = '#706044'
  const tilt: Triplet = [0, 0, -0.14]

  rounded(enamel, at(-0.018, 0.422, 0), [0.51, 0.068, 0.51], 0.029, '#53463b', undefined, 1)
  rounded(fabric, at(-0.020, 0.482, 0), [0.566, 0.124, 0.561], 0.059, '#a88851')
  const seatEdge: Triplet[] = [
    at(-0.292, 0.463, -0.176), at(-0.23, 0.466, -0.268), at(0.15, 0.466, -0.267),
    at(0.252, 0.465, -0.162), at(0.253, 0.465, 0.164), at(0.146, 0.466, 0.271),
    at(-0.23, 0.466, 0.270), at(-0.292, 0.463, 0.174), at(-0.298, 0.463, 0),
    at(-0.292, 0.463, -0.176),
  ]
  pipe(rubber, seatEdge, 0.0038, piping, 32)

  const back = at(0.217, 0.795, 0)
  rounded(fabric, back, [0.126, 0.464, 0.534], 0.061, '#89724b', tilt)
  rounded(fabric, at(0.167, 0.802, 0), [0.095, 0.412, 0.481], 0.047, '#a78951', tilt)
  const angle = new Euler(...tilt)
  const backCenter = new Vector3(...back)
  const backEdge = [
    [0.050, -0.193, -0.198], [0.051, -0.115, -0.253], [0.052, 0.149, -0.250],
    [0.051, 0.218, -0.188], [0.051, 0.218, 0.188], [0.052, 0.149, 0.250],
    [0.051, -0.115, 0.253], [0.050, -0.193, 0.198], [0.051, -0.215, 0],
    [0.050, -0.193, -0.198],
  ].map(([a, b, c]) => new Vector3(a, b, c).applyEuler(angle).add(backCenter).toArray())
  pipe(rubber, backEdge, 0.0038, '#544835', 32)

  rounded(enamel, at(0.066, 0.375, 0), [0.30, 0.055, 0.36], 0.020, dark, undefined, 1)
  rod(enamel, at(0.14, 0.385, 0), at(0.243, 0.682, 0), 0.026, dark, 10, 0.019)
  rod(hardware, at(0, 0.156, 0), at(0, 0.353, 0), 0.026, '#999585', 12)
  rod(enamel, at(0, 0.083, 0), at(0, 0.253, 0), 0.059, '#47433c', 14, 0.046)
  rod(hardware, at(0.056, 0.386, -0.11), at(0.092, 0.356, -0.238), 0.006, '#a68c66')
  rounded(rubber, at(0.095, 0.358, -0.255), [0.035, 0.022, 0.052], 0.009, '#332c25', undefined, 1)

  for (let foot = 0; foot < 5; foot++) {
    const heading = foot * Math.PI * 2 / 5 + Math.PI / 9
    const footAt = (r: number, y: number, lateral = 0) =>
      at(Math.cos(heading) * r - Math.sin(heading) * lateral, y,
        Math.sin(heading) * r + Math.cos(heading) * lateral)
    rounded(enamel, footAt(0.151, 0.082), [0.257, 0.058, 0.060], 0.022, '#55564d',
      [0, -heading, -0.13], 1)
    rod(hardware, footAt(0.265, 0.041), footAt(0.265, 0.088), 0.014, '#8e8670')
    for (const lateral of [-0.016, 0.016]) {
      const wheel = new CylinderGeometry(0.030, 0.030, 0.023, 10)
      wheel.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0),
        new Vector3(-Math.sin(heading), 0, Math.cos(heading))))
      rubber.add(wheel, footAt(0.268, 0.031, lateral), '#222322')
    }
    rod(hardware, footAt(0.268, 0.031, -0.032), footAt(0.268, 0.031, 0.032), 0.010, '#746c59')
  }

  for (const side of [-1, 1]) {
    const arm = side * 0.251
    pipe(hardware, [at(0.163, 0.408, arm * 0.71), at(0.225, 0.524, arm),
      at(0.195, 0.633, arm), at(0.095, 0.674, arm), at(-0.217, 0.674, arm)], 0.011, '#756653', 13)
    rod(enamel, at(-0.178, 0.433, arm * 0.76), at(-0.201, 0.653, arm), 0.012, dark)
    rounded(rubber, at(-0.067, 0.688, arm), [0.341, 0.046, 0.069], 0.022, '#5c4735',
      [0, side * 0.045, 0], 1)
  }
}
