import { type Kit, iron, silver, trim, dark } from './kit'
import { alleys } from './layout'
import { plants } from './props'

export function limits(k: Kit) {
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
  k.box([0, 4.3, 6.54], [8, 8.6, 1.08], 0x948775, 'stone')
  for (let i = 0; i < 38; i++) k.box([0, 0.04 + i * 0.078, 5.986], [4.24, 0.073, 0.08], 0x6c6a66)
  k.box([0, 3.19, 5.79], [4.9, 0.24, 0.83], iron)
  k.box([0, 3.03, 5.66], [1.4, 0.081, 0.13], 0xc2deff, 'glow')
  for (const x of [-2.25, 2.25]) {
    k.box([x, 1.54, 5.961], [0.24, 3.08, 0.13], iron)
    k.box([x, 4.91, 5.97], [1.67, 1.45, 0.12], 0x474d59)
    for (let i = -5; i <= 5; i++) k.box([x + i * 0.156, 4.91, 5.87], [0.032, 1.48, 0.072], iron)
  }
  // A lit shopping corner across the road. Leave a sliver of continuing street.
  for (const s of [-1, 1]) {
    k.box([s * 8, 4.14, -51.1], [12.64, 8.28, 5], s < 0 ? 0xbeb197 : 0x837772, 'stone')
    for (let i = 0; i < 6; i++) {
      const x = s * (2.81 + i * 2.06)
      for (const y of [4.31, 7.01]) {
        k.box([x, y, -48.54], [1.49, 1.54, 0.16], iron)
        k.box([x, y, -48.43], [1.31, 1.34, 0.09], i + y > 8 && i % 2 ? 0xd6995e : 0x43444a, 'glow')
        for (const j of [-1, 0, 1]) k.box([x + j * 0.64, y, -48.37], [0.039, 1.38, 0.076], iron)
      }
      k.box([x, 1.48, -48.5], [1.96, 2.67, 0.24], s === -1 ? 0xffce8e : 0x829da4, 'glow')
      for (let j = 0; j < 5; j++) {
        k.box([x, 0.54 + j * 0.364, -48.34], [1.94, 0.086, 0.12], trim)
        for (let u = 0; u < 7; u++)
          k.box(
            [x - 0.79 + u * 0.26, 0.71 + j * 0.364, -48.36],
            [0.19, 0.236, 0.081],
            [0xba7751, 0xffe3b7, 0x987d5b, 0x566b6c][(i * u + j + u) % 4],
            'glow',
          )
      }
      k.box([x, 1.46, -48.22], [0.068, 2.87, 0.17], iron)
      k.box([x + 0.97, 1.46, -48.22], [0.105, 2.87, 0.17], trim)
    }
    k.box([s * 7.98, 3.03, -48.14], [12.58, 0.57, 1.26], s < 0 ? 0xffbf79 : 0x98bac0, 'glow')
    k.box([s * 7.98, 3.36, -48.14], [12.68, 0.09, 1.35], dark)
    k.box([s * 8, 0.057, -48], [13, 0.114, 1.6], 0xa3a29a, 'stone')
    plants(k, s * 2.17, -47.65, 0.114, 0.94, 32)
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
    for (let j = 0; j < 5; j++)
      k.box([s * (7 + j * 4), 4.3 + j * 0.62, -57 - j], [6.7, 8.6 + j * 1.24, 8], 0x605c58, 'stone')
  }
  k.rod([-2.12, 4.46, -44], [0.06, 4.46, -44], 0.043, iron)
  k.box([-1.02, 4.46, -43.98], [1.85, 0.46, 0.096], silver)
  // Offset kiosk closes the central sightline while the lane turns east.
  k.box([-0.58, 4.1, -51.1], [2.24, 8.2, 5], 0x938374, 'stone')
  k.box([-0.58, 1.52, -48.42], [2.16, 2.93, 0.42], 0xffcf90, 'glow', undefined, 1.6)
  k.box([-0.58, 3.03, -48.14], [2.29, 0.57, 1.26], 0xffbf79, 'glow')
  for (const y of [4.31, 7.01]) {
    k.box([-0.58, y, -48.52], [1.59, 1.48, 0.23], iron)
    k.box([-0.58, y, -48.39], [1.38, 1.29, 0.06], 0x636369)
    k.box([-0.58, y, -48.33], [0.07, 1.4, 0.11], trim)
  }
  for (const x of [-1.64, -0.51, 0.5]) k.box([x, 1.42, -48.15], [0.096, 2.84, 0.17], iron)
  for (const y of [0.19, 1.06, 2.23]) k.box([-0.58, y, -48.08], [2.17, 0.082, 0.09], trim)
  for (let i = 0; i < 4; i++)
    k.box([-0.82, 1.56 + i * 0.106, -48.18], [0.34, 0.084, 0.072], i % 2 ? 0xd38f68 : 0xf5e1c4, 'glow')
  k.box([-0.59, 0.057, -48], [2.29, 0.114, 1.6], 0xb5a48f, 'stone')
  k.halos.push({ pos: [-0.62, 2.56, -47.44], size: 5.4, color: 0xffbf6b })
  k.box([0, 5, -57], [18, 10, 2], 0x716760, 'stone')
  for (let i = 0; i < 3; i++) {
    k.box([1.14, 1.9 + i * 2.52, -55.8], [1.36, 1.52, 0.47], iron)
    k.box([1.14, 1.9 + i * 2.52, -55.54], [1.12, 1.31, 0.091], i ? 0x957f61 : 0xffd595, 'glow')
  }
  // Linked pedestrian barrier, set exactly at the development limit.
  for (let j = -3; j <= 3; j++) {
    k.rod([j, 0, -44], [j, 0.73, -44], 0.047, trim)
    k.rod([j, 0.59, -44], [j, 0.69, -44], 0.05, silver)
    if (j < 3) k.cable([j, 0.53, -44], [j + 1, 0.53, -44], 0.18, 0.014, 10, silver)
  }
}
