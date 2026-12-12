import { type Kit, iron, trim, silver } from './kit'

export function crossing(k: Kit) {
  for (const s of [-1, 1]) {
    // Short perpendicular lanes return to the block behind closed roll-up gates.
    k.box([s * 8.38, 3.27, -46.5], [0.76, 6.54, 5.2], 0x9c9286, 'stone')
    k.box([s * 5.94, 3.01, -43.8], [4.53, 6.02, 0.4], 0xa09387, 'stone')
    for (let j = 0; j < 35; j++) k.box([s * 7.962, 0.041 + j * 0.077, -46.5], [0.11, 0.072, 4.385], 0x6d6863)
    k.box([s * 7.91, 2.86, -46.5], [0.39, 0.34, 4.57], trim)
    k.box([s * 7.688, 2.871, -46.5], [0.062, 0.1, 1.57], 0xffd296, 'glow')
    for (let j = 0; j < 3; j++) {
      const x = s * (4.23 + j * 1.473)
      k.box([x, 4.41, -48.94], [1.17, 1.62, 0.158], iron)
      k.box([x, 4.41, -48.85], [1.016, 1.47, 0.057], j === 0 && s < 0 ? 0xffc589 : 0x485863, 'glow')
      k.box([x, 4.41, -48.799], [0.047, 1.489, 0.053], iron)
      k.box([x, 1.48, -48.921], [1.45, 2.77, 0.202], trim)
      // Paper screens over timber kick boards opposite the closed noodle counter.
      if (s < 0) {
        k.box([x, 1.76, -48.809], [1.321, 1.944, 0.044], j === 1 ? 0xffb359 : 0xd79159, 'glow')
        for (let r = -2; r <= 2; r++) k.box([x + r * 0.234, 1.46, -48.77], [0.027, 2.691, 0.052], trim)
        for (let r = 0; r < 5; r++) k.box([x, 0.796 + r * 0.378, -48.758], [1.381, 0.043, 0.061], trim)
        k.box([x + 0.47, 1.15, -48.704], [0.031, 0.31, 0.055], silver)
      } else {
        for (let r = 0; r < 32; r++)
          k.box([x, 0.072 + r * 0.087, -48.783], [1.37, 0.082, 0.112], r % 7 ? 0x85837b : 0x7a7a73)
        for (let r = -1; r <= 1; r++) {
          k.box([x + r * 0.45, 2.397, -48.636], [0.44, 0.686, 0.099], 0x334854, 'wood')
          k.box([x + r * 0.45, 2.631, -48.58], [0.44, 0.033, 0.022], silver)
        }
      }
    }
    if (s > 0) k.rod([3.61, 2.779, -48.641], [8, 2.779, -48.641], 0.051, trim)
    k.box([s * 5.841, 3.059, -48.742], [4.52, 0.386, 0.98], iron)
    for (let i = 0; i < 52; i++) {
      const z = -49.5 - i
      k.box([s * 3.044, 0.018, z], [1.493, 0.124, 0.999], 0x9e978d, 'stone')
      k.box([s * 2.326, 0.031, z], [0.126, 0.103, 0.995], silver, 'stone')
      k.box([s * 2.16, 0.001, z], [0.192, 0.011, 0.993], 0x595857, 'stone')
      if (i % 7 === 2)
        for (let j = -5; j <= 5; j++) k.box([s * 2.16, 0.009, z + j * 0.052], [0.19, 0.016, 0.026], iron)
    }
    for (let j = 0; j < 5; j++) k.box([s * (0.285 + j * 0.573), 0.003, -70.8], [0.354, 0.006, 1.623], silver)
  }
  for (const z of [-51.22, -66.43, -84.51, -94.75]) {
    k.rod([0.746, 0, z], [0.746, 0.008, z], 0.319, iron, 36)
    for (const r of [0.097, 0.212, 0.298]) k.ring([0.746, 0.009, z], r, 0.008, trim, [Math.PI / 2, 0, 0])
  }
}
