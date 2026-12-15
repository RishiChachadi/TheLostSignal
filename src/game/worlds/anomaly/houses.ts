import { type Kit, type Finish, type P, iron, trim, silver, dark } from './kit'
import { lots } from './layout'

export function houses(k: Kit) {
  for (const [s, a, b, type, door, x] of lots) {
    const mid = (a + b) / 2,
      width = a - b,
      h = type === 2 ? 8.7 : 5.84
    const narrow = width < 8.3
    const plaster = [0xcab9a5, 0xe4d6c0, 0x988e7c, 0xafaaa0][type]
    // Positive offsets project from the facade towards the road.
    const at = (u: number, y: number, z: number): P => [s * (x - u), y, z]
    function block(
      u: number,
      y: number,
      z: number,
      w: number,
      v: number,
      d: number,
      c: number,
      f: Finish = 'metal',
      rot?: P,
      gain = 1,
    ) {
      k.box(at(u, y, z), [w, v, d], c, f, rot, gain)
    }
    function pipe(u: number, y: number, z: number, v: number, r: number, c = iron) {
      k.rod(at(u, y, z), at(u, v, z), r, c, 10)
    }
    function guard(y: number, z: number, d: number, u: number) {
      for (const h of [y, y + 0.79]) block(u, h, z, 0.047, 0.043, d, iron)
      for (const end of [-1, 1]) block(u / 2, y + 0.79, z + end * (d / 2 - 0.02), u, 0.04, 0.045, iron)
      const count = Math.ceil(d / 0.135)
      for (let i = 0; i <= count; i++) block(u, y + 0.39, z - d / 2 + (i * d) / count, 0.022, 0.79, 0.022, iron)
    }
    function windowBay(y: number, z: number, d: number, warm: boolean, balcony = false) {
      const height = type === 0 && y > 3 ? 1.12 : type === 2 ? 1.62 : narrow ? 1.35 : 1.49
      block(0.002, y - 0.12, z + 0.063, 0.006, height + 0.48, d + 0.36, 0x222126, 'shade')
      if (!k.low) block(0.006, y - 0.036, z + 0.034, 0.006, height + 0.36, d + 0.27, 0x332e27, 'shade')
      block(0.046, y, z, 0.11, height + 0.18, d + 0.2, trim)
      block(0.112, y, z, 0.04, height, d, dark)
      const folds = Math.ceil(d / (k.low ? 0.098 : 0.058))
      for (let i = 0; i < folds; i++) {
        const light = 0.57 + 0.19 * Math.sin(i * 1.52) + 0.09 * Math.sin(i * 0.37) + 0.09 * Math.cos(i * 2.4)
        block(
          0.14,
          y,
          z - d / 2 + ((i + 0.5) * d) / folds,
          0.023,
          height - 0.05,
          d / folds + 0.001,
          warm ? 0xffcb8c : 0x657382,
          warm ? 'glow' : 'stone',
          undefined,
          warm ? light * 0.88 : light * 0.8,
        )
      }
      for (const j of [-0.5, 0, 0.5]) block(0.175, y, z + j * d, 0.066, height, 0.047, iron)
      for (const j of [-1, 1]) block(0.159, y + (j * height) / 2, z, 0.17, 0.065, d + 0.13, iron)
      block(0.22, y + 0.88, z, 0.49, 0.064, d + 0.39, trim, 'metal', [0, 0, s * 0.16])
      block(0.41, y + 0.81, z, 0.044, 0.092, d + 0.39, iron)
      if (y < 3) {
        for (let j = -d / 2; j <= d / 2; j += 0.108) block(0.232, y, z + j, 0.047, 1.54, 0.032, iron)
      } else {
        block(
          balcony ? 0.5 : 0.19,
          y - 0.87,
          z,
          balcony ? 1.13 : 0.43,
          0.136,
          d + 0.36,
          balcony ? 0xa39a89 : iron,
          'stone',
        )
        guard(y - 0.804, z, d + 0.27, balcony ? 1 : 0.34)
        if (balcony)
          for (const side of [-1, 1])
            for (let i = 1; i < 8; i++)
              block(i * 0.125, y - 0.41, z + side * ((d + 0.27) / 2 - 0.02), 0.025, 0.79, 0.025, iron)
        if (balcony)
          for (const dz of [-0.41, 0.41])
            k.rod(at(0, y - 1.56, z + d * dz), at(0.87, y - 0.91, z + d * dz), 0.051, trim)
      }
    }
    block(-2.5, 0.15, mid, 5, 0.3, width - 0.012, 0x867e74, 'stone')
    block(-2.68, h / 2 + 0.15, mid, 4.65, h - 0.3, width - 0.018, plaster, 'stone')
    for (const [l, r] of [
      [b, door - 1.09],
      [door + 1.09, a],
    ]) {
      block(-0.18, 1.53, (l + r) / 2, 0.36, 2.55, r - l - 0.008, plaster, 'stone')
    }
    block(-0.18, (h + 2.8) / 2, mid, 0.36, h - 2.8, width - 0.01, plaster, 'stone')
    if (type !== 1) block(0.01, 2.94, mid, 0.097, 0.095, width, trim)
    if (type === 1 || type === 3) {
      const dado = type === 1 ? 0.79 : .63
      for (const [l, r] of [[b, door - 1.09], [door + 1.09, a]]) {
        block(.018, dado / 2 + .18, (l + r) / 2, .042, dado, r - l - .013, 0x8b8980, 'stone')
        for (let i = 1; i <= 3; i++)
          block(.04, .22 + i * dado / 4, (l + r) / 2, .009, .018, r - l - .018, 0x606562, 'stone')
      }
    }
    block(0.009, 0.26, mid, 0.042, 0.12, width, trim)
    if (type === 3 && s === -1) {
      block(0.61, 3.13, door, 1.44, 0.08, 4.61, 0x226060, 'metal', [0, 0, s * 0.45])
      block(1.24, 2.7, door, 0.055, 0.31, 4.6, 0x24555a)
      for (const v of [-2.15, 2.15]) k.rod(at(0, 2.46, door + v), at(1.24, 2.79, door + v), 0.029, silver)
    }
    if (type === 2) {
      for (let i = 0; i < 37; i++)
        block(0.024, 3 + i * 0.151, mid, 0.06, 0.144, width - 0.02, i % 3 ? 0x826451 : 0x755747, 'wood')
    }
    if (type === 3) {
      block(0.025, 1.49, door, 0.12, 2.68, 3.75, iron)
      for (let i = 0; i < 42; i++) block(0.113, 0.21 + i * 0.061, door, 0.08, 0.057, 3.6, 0x9a9488)
      block(0.22, 2.83, door, 0.5, 0.36, 3.97, 0xafa99b, 'stone')
      for (const dz of [-1.75, 1.75]) block(0.18, 1.45, door + dz, 0.19, 2.66, 0.085, trim)
    } else {
      block(-0.29, 1.48, door, 0.16, 2.51, 2.18, 0x422f24, 'wood')
      block(-0.196, 1.67, door, 0.05, 1.9, 1.86, type === 2 ? 0x383637 : 0xcc9261, 'glow', undefined, 0.74)
      for (let i = -10; i <= 10; i++)
        block(-0.149, 1.37, door + i * 0.092, 0.067, 2.14, i % 10 ? 0.032 : 0.085, 0x70492f, 'wood')
      for (const j of [0.39, 1.11, 2.38, 2.69]) block(-0.126, j, door, 0.09, 0.097, 2.04, 0x5d3825, 'wood')
      block(-0.069, 1.25, door + 0.09, 0.064, 0.34, 0.034, silver)
      for (const dz of [-1.045, 1.045]) block(-0.073, 1.47, door + dz, 0.55, 2.65, 0.098, trim, 'wood')
      block(0.29, 0.115, door, 1.28, 0.23, 2.49, 0x877a6e, 'stone')
      for (let i = 0; i < 9; i++) block(0.3, 0.234, door + (i - 4) * 0.27, 1.23, 0.014, 0.265, 0xbea184, 'stone')
      block(0.44, 2.79, door, type === 1 ? 1.56 : 1.26, 0.149, type === 1 ? 3.52 : 2.99, 0x775741, 'wood', [
        0,
        0,
        s * 0.13,
      ])
      block(type === 1 ? 1.19 : 1.035, 2.69, door, 0.09, 0.16, type === 1 ? 3.55 : 3.02, iron)
      if (type === 1)
        for (let i = -10; i <= 10; i++)
          k.rod(at(1.21, 2.78, door + i * 0.17), at(-0.21, 2.97, door + i * 0.17), 0.058, iron)
      if (type === 0) {
        block(0.08, 1.18, door - 1.42, 0.19, 0.31, 0.55, 0x867563)
        block(0.189, 1.25, door - 1.42, 0.037, 0.052, 0.43, dark)
        block(0.19, 1.09, door - 1.51, 0.038, 0.071, 0.16, silver)
      }
      for (const dz of [-1.28, 1.28]) k.rod(at(0, 2.31, door + dz), at(0.87, 2.68, door + dz), 0.029, iron)
      pipe(0.45, 2.54, door, 2.8, 0.17, trim)
      k.rod(at(0.45, 2.46, door), at(0.45, 2.56, door), 0.142, 0xffe3af, 18, 1, 'glow')
      if (type !== 0) {
        block(0.14, 2.04, door - 1.24, 0.27, 0.39, 0.24, iron)
        block(0.159, 2.04, door - 1.24, 0.28, 0.28, 0.25, 0xffcf88, 'glow', undefined, 3)
        for (const dz of [-0.119, 0.119])
          for (const u of [0.055, 0.294]) pipe(u, 1.87, door - 1.24 + dz, 2.22, 0.012, iron)
        block(0.151, 2.258, door - 1.24, 0.356, 0.061, 0.336, trim)
        block(0.092, 1.31, door - 1.24, 0.19, 0.19, 0.134, iron)
        block(0.19, 1.34, door - 1.24, 0.01, 0.05, 0.06, silver)
        k.halos.push({ pos: at(0.35, 2.04, door - 1.24), size: 1.5, color: 0xffa04e })
      }
    }
    const stairHouse = s === 1 && a === -25
    if (type !== 3 && !stairHouse) {
      for (const z of [(a + door + 1.3) / 2, (b + door - 1.3) / 2])
        windowBay(1.66, z, 1.59, type === 1 && z > door)
    }
    if (stairHouse) {
      block(0.073, 4.04, -28.77, 0.17, 2.21, 0.91, trim, 'wood')
      block(0.18, 4.4, -28.77, 0.06, 0.93, 0.69, 0x90775e, 'glow')
      block(0.19, 3.91, -28.47, 0.054, 0.115, 0.055, silver)
    }
    for (let j = 4.32; j < h; j += 2.88) {
      if (stairHouse && j < 6) windowBay(j, -26.17, 1.51, false)
      else windowBay(j, mid + width * 0.235, type === 2 ? 2.55 : 1.87, type === 1 || (type === 2 && j > 6), type === 2)
      windowBay(j, mid - width * 0.22, narrow ? 1.25 : 2.01, type === 1 || type === 3, type === 2 && j < 6)
    }
    if (type === 1 || type === 0) {
      const u = a - 0.64
      pipe(0.12, 0.08, u, h, 0.047, iron)
      for (let i = 0; i < 4; i++) block(0.09, 0.53 + i * 1.49, u, 0.18, 0.045, 0.14, trim)
      block(0.106, 1.95, u - 0.29, 0.234, 0.54, 0.37, trim)
      k.cable(at(0.21, 1.72, u - 0.35), at(0.12, 1.42, u), 0.163, 0.019)
    }
    const drain = b + 0.28
    pipe(0.105, 0.085, drain, h, 0.063, trim)
    for (const y of [0.38, 2.36, 4.55]) block(0.09, y, drain, 0.2, 0.06, 0.16, iron)
    block(0.107, 1.78, drain + 0.39, 0.224, 0.48, 0.32, 0x736b5d)
    block(0.23, 1.85, drain + 0.39, 0.04, 0.14, 0.2, dark)
    k.cable(at(0.15, 1.56, drain + 0.39), at(0, 1.56, drain + 0.23), 0.24, 0.017)
    pipe(0.115, 1.95, drain + 0.39, h - 0.22, 0.02)
    k.rod(at(0.115, h - 0.22, drain + 0.39), at(0, h - 0.22, drain + 0.39), 0.02, iron)
    for (const y of [2.52, 4.79]) block(0.064, y, drain + 0.39, 0.152, 0.034, 0.063, trim)
    // Compressor, fan grille, support brackets and conduit
    const ac = stairHouse ? -33.39 : type === 1 ? b + 0.98 : type === 0 ? a - 0.87 : mid + 0.11
    block(0.27, 3.54, ac, 0.47, 0.63, 0.92, 0xc2b9a5)
    for (const j of [-0.33, 0.33]) {
      k.rod(at(.055, 3.03, ac + j), at(.432, 3.19, ac + j), .021, iron)
      block(0.25, 3.195, ac + j, 0.57, 0.063, 0.058, iron)
      block(0.065, 3.5, ac + j, 0.14, 0.68, 0.059, iron)
    }
    k.rod(at(0.5, 3.54, ac + 0.105), at(0.52, 3.54, ac + 0.105), 0.25, iron, 24)
    for (let j = 1; j <= (k.low ? 2 : 5); j++) k.ring(at(0.523, 3.54, ac + 0.105), 0.049 * j, 0.006, silver)
    for (let j = -3; j <= 3; j++) block(0.517, 3.54 + j * 0.064, ac - 0.32, 0.023, 0.024, 0.19, trim)
    k.cable(at(0.25, 3.24, ac - 0.23), at(0.02, 3.15, ac - 0.56), 0.19, 0.035, 7, silver)
    if (type === 3 && narrow) {
      block(-2.37, h + .24, mid, 5.47, .162, width + .22, 0x514e4b, 'metal', [0, 0, -s * .103])
      block(-2.48, h + .072, mid, 5.1, .16, width, plaster, 'stone')
      k.rod(at(.36, h-.02, b), at(.36, h-.02, a), .071, iron, 10)
    } else if (type === 2 || type === 3) {
      block(-2.5, h, mid, 5.6, 0.26, width + 0.29, trim, 'stone')
      block(0.12, h + 0.23, mid, 0.19, 0.48, width + 0.16, plaster, 'stone')
    } else {
      // Paired roof planes, raised tile seams and a ridge cap.
      for (const sign of [-1, 1]) {
        const u = -2.5 + sign * 1.54
        block(u, h + 0.495, mid, 3.26, 0.18, width + 0.24, 0x414042, 'metal', [0, 0, s * sign * 0.316])
        for (let z = b; z < a + 0.12; z += k.low ? 0.33 : 0.19)
          k.rod(at(-2.5, h + 1.1, z), at(-2.5 + sign * 3.08, h + 0.09, z), 0.053, 0x565454)
      }
      k.rod(at(-2.5, h + 1.09, b - 0.12), at(-2.5, h + 1.09, a + 0.12), 0.13, iron, 10)
      block(-2.5, h + 0.104, mid, 5, 0.21, width - 0.018, plaster, 'stone')
      for (let i = 0; i < 13; i++)
        block(-2.5, h + 0.235 + i * 0.063, mid, 5 - i * 0.378, 0.07, width - 0.018, plaster, 'stone')
      k.rod(at(0.54, h, b), at(0.54, h, a), 0.095, iron, 10)
      k.rod(at(0.54, h, drain), at(0.105, h - 0.21, drain), 0.061, trim)
    }
  }
}
