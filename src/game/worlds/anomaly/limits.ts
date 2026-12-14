import { type Kit, iron, silver, trim, dark } from './kit'
import { passage } from './arrivalLayout'
import { alleys } from './layout'

export function limits(k: Kit, connected: boolean) {
  // Closed service lanes. A gate at the actual boundary gives a clear turnaround.
  for (const [s, z] of alleys) {
    k.box([s * 5.93, -0.011, z], [3.68, 0.182, 2], 0x726e66, 'stone')
    k.box([s * 7.87, 3, z], [0.28, 6, 2.2], 0x948973, 'stone')
    for (let j = -10; j <= 10; j++) k.box([s * 7.69, 1.23, z + j * 0.093], [0.09, 2.36, 0.083], 0x654534, 'wood')
    for (const y of [0.28, 2.19]) k.box([s * 7.62, y, z], [0.073, 0.11, 2], iron)
    for (const dz of [-0.95, 0.95]) {
      k.rod([s * 5.96, 0.08, z + dz], [s * 5.96, 5.72, z + dz], 0.061, iron, 10)
      for (let j = 0; j < 13; j++)
        k.box([s * (4.03 + j * 0.27), 3.51, z + dz], [0.26, 1.22, 0.14], j % 3 ? 0x545559 : trim)
      k.box([s * 5.6, 4.22, z + dz], [3.8, 0.085, 0.53], iron)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        k.box([s * (4.43 + i * 0.79), 0.36, z + side * 0.953], [0.77, 0.56, 0.099], 0x8b857e, 'stone')
      }
      k.rod([s * 4.13, 2.43, z + side * 0.88], [s * 7.81, 2.43, z + side * 0.88], 0.051, trim)
      for (const x of [4.24, 5.7, 7.41]) k.box([s * x, 2.43, z + side * 0.933], [0.048, 0.136, 0.19], iron)
    }
    k.box([s * 7.68, 2.83, z], [0.27, 0.32, 0.91], iron)
    k.halos.push({ pos: [s * 7.37, 2.8, z], size: 1.48, color: 0xffbd70 })
    k.box([s * 7.55, 2.8, z], [0.21, 0.19, 0.76], 0xffddaa, 'glow')
  }
  // Exterior access stair on the east apartment. The closed gate is below the landing.
  for (let j = 0; j < 15; j++) {
    const z = -25.29 - j * 0.208,
      y = 0.08 + (j + 1) * 0.19
    k.box([3.24, (y + 0.08) / 2, z], [0.91, y - 0.08, 0.208], 0x7e817e, 'stone')
    k.box([3.24, y, z + 0.081], [0.94, 0.028, 0.046], iron)
    k.rod([2.827, y, z], [2.827, y + 0.92, z], 0.021, iron)
  }
  k.rod([2.827, 1.19, -25.29], [2.827, 3.85, -28.202], 0.034, iron)
  k.box([3.24, 2.84, -28.72], [0.94, 0.18, 0.88], trim)
  k.box([3.24, 1.44, -28.71], [0.89, 2.76, 0.78], 0x665648, 'wood')
  k.box([3.24, 0.69, -25.15], [0.93, 1.24, 0.059], iron)
  for (const z of [-28.32, -29.12]) k.rod([2.827, 2.92, z], [2.827, 3.85, z], 0.021, iron)
  k.rod([2.827, 3.85, -28.2], [2.827, 3.85, -29.12], 0.03, iron)
  k.rod([2.827, 3.85, -29.12], [3.7, 3.85, -29.12], 0.03, iron)
  // Rear shutter and utility access
  if (connected) arrivalPassage(k)
  else {
    k.box([0, 4.3, 6.54], [8, 8.6, 1.08], 0x948775, 'stone')
    for (let i = 0; i < 38; i++)
      k.box([0, 0.04 + i * 0.078, 5.986], [4.24, 0.073, 0.08], 0x6c6a66)
  }
  k.box([0, 3.19, 5.79], [4.9, 0.24, 0.83], iron)
  k.box([0, 3.03, 5.66], [1.4, 0.081, 0.13], 0xc2deff, 'glow')
  for (const x of [-2.25, 2.25]) {
    k.box([x, 1.54, 5.961], [0.24, 3.08, 0.13], iron)
    k.box([x, 4.91, 5.97], [1.67, 1.45, 0.12], 0x474d59)
    for (let i = -5; i <= 5; i++) k.box([x + i * 0.156, 4.91, 5.87], [0.032, 1.48, 0.072], iron)
  }
  for (const s of [-1, 1]) {
    k.rod([s * 2.12, 0, -44], [s * 2.12, 4.83, -44], 0.075, iron, 10)
    k.box([s * 2.12, 3.41, -43.94], [0.36, 0.93, 0.31], iron)
    for (let i = 0; i < 3; i++)
      k.rod(
        [s * 2.12, 3.14 + i * 0.27, -43.8],
        [s * 2.12, 3.14 + i * 0.27, -43.74],
        0.109,
        i === 2 ? 0xff391c : dark,
        16,
        1,
        i === 2 ? 'glow' : 'metal',
      )
    k.halos.push({ pos: [s * 2.12, 3.68, -43.71], color: 0xff3012, size: 1.5 })
    for (let j = 0; j < 6; j++) k.box([s * (0.32 + j * 0.61), 0.006, -45.48], [0.36, 0.012, 1.78], silver)
  }
  k.rod([-2.12, 4.46, -44], [0.06, 4.46, -44], 0.043, iron)
  k.box([-1.02, 4.46, -43.98], [1.85, 0.46, 0.096], silver)
}

function arrivalPassage(k: Kit) {
  const { width, mouth, end, height } = passage
  const center = (mouth + end) / 2
  const length = end - mouth
  const half = width / 2
  k.box([0, -.16, center], [width + .52, .32, length + .012], 0x8c867b, 'stone')
  k.box([0, height + .24, center], [width + .52, .48, length], 0x8d8e8b, 'stone')
  k.box([0, (height + 8.6) / 2, 6.54], [8, 8.6 - height, 1.08], 0x948775, 'stone')
  k.box([0, height / 2, end + .16], [width + .52, height, .32], 0x777d82, 'stone')
  for (const sign of [-1, 1]) {
    k.box([sign * (4 + half) / 2, height / 2, 6.54], [4 - half, height, 1.08], 0x948775, 'stone')
    k.box([sign * (half + .13), height / 2, center], [.26, height, length], 0x92918a, 'stone')
    k.box([sign * (half - .045), .145, center], [.09, .29, length], 0x575e60, 'stone')
    k.box([sign * (half - .13), .004, center], [.075, .008, length], 0xb79c65)
  }
  for (const z of [6.85, 9.7, 12.65, 14.7]) {
    const color = z > 12 ? 0xaad5e8 : 0xf7cf91
    k.box([0, height + .027, z], [1.2, .1, .15], iron)
    k.box([0, height - .027, z], [1.03, .03, .091], color, 'glow')
    k.halos.push({ pos: [0, height - .065, z], size: 1.13, color })
    for (const side of [-1, 1])
      k.box([side * (half + .025), height / 2, z], [.12, height, .16], z > 12 ? 0x69594c : iron, 'wood')
  }
  for (let j = 0; j < 9; j++)
    k.box([0, .002, mouth + j + .42], [width, .006, .026], 0x515761)
}
