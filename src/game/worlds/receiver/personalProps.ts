import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'
import { artifacts } from '../../../content/artifacts'
import { randomGenerator, type StaticGeometry } from '../../rendering/staticGeometry'
import { artifactPlacements, type Triplet } from './layout'

export function addPersonalProps(batch: StaticGeometry) {
  for (const artifact of artifacts) {
    const placement = artifactPlacements[artifact.id]
    if (!placement) continue
    const [[x, y, z]] = placement
    const box = (offset: Triplet, size: Triplet, color: string, rotation?: Triplet) => {
      batch.box([x + offset[0], y + offset[1], z + offset[2]], size, color, rotation)
    }
    switch (artifact.appearance) {
      case 'deck': {
        const angle: Triplet = [0, -0.12, 0]
        batch.chamferBox([x, y - 0.0035, z], [0.092, 0.039, 0.068], 0.004, '#a4967c', angle)
        for (let i = 0; i < 5; i++) {
          box([0, -0.0165 + 0.006 * i, 0], [0.092 + (i % 2) * 0.002, 0.001, 0.069], '#665e4d', angle)
        }
        box([0.002, 0.0185, -0.001], [0.091, 0.005, 0.067], '#d8c9a4', angle)
        box([0.002, 0.0215, -0.001], [0.077, 0.001, 0.055], '#8e5041', angle)
        box([0.003, 0.0235, -0.001], [0.025, 0.001, 0.024], '#d3ad84', [0, Math.PI / 4 - 0.12, 0])
        break
      }
      case 'postcard': {
        box([0, -0.0046, 0], [0.174, 0.0026, 0.105], '#dacfaa')
        const bands = [
          [-0.051, 0.057, '#9db4b6'], [-0.009, 0.028, '#4e858e'],
          [0.016, 0.024, '#80a7a2'], [0.046, 0.037, '#bf976c'],
          [0.024, 0.005, '#e9dbb8'],
        ] as const
        for (const [offset, width, color] of bands) box([offset, -0.0031, 0], [width, 0.0004, 0.089], color)
        batch.add(new CylinderGeometry(0.009, 0.009, 0.0004, 12), [x - 0.06, y - 0.00275, z - 0.023], '#e5c39a')
        for (let i = 0; i < 5; i++) {
          box([0.001 + i * 0.003, -0.0027, -0.033 + i * 0.016], [0.002, 0.00035, 0.012], '#d2dccc', [0, 0.16, 0])
        }
        break
      }
      case 'catalogue': {
        for (const [i, color] of ['#4f645c', '#8a604b', '#6a6553'].entries()) {
          const offset = -0.087 + i * 0.081
          const rotation: Triplet = [0, 0, -0.09 + i * 0.09]
          box([offset, 0, -i * 0.006], [0.103, 0.155, 0.024], color, rotation)
          box([offset, 0.026, -0.014 - i * 0.006], [0.077, 0.057, 0.004], '#c5b898', rotation)
          box([offset, 0.03, -0.017 - i * 0.006], [0.048, 0.008, 0.002], '#655b49', rotation)
          box([offset, -0.048, -0.014 - i * 0.006], [0.058, 0.016, 0.004], '#282f2c', rotation)
        }
        break
      }
      case 'interests': {
        box([-0.020, 0, 0], [0.042, 0.328, 0.425], '#473a2f')
        box([0.004, 0, 0], [0.008, 0.303, 0.398], '#967554')
        box([0.012, 0.054, 0.088], [0.009, 0.143, 0.153], '#cbb89b', [0.12, 0, 0])
        box([0.012, 0.066, -0.082], [0.009, 0.109, 0.145], '#4b6967', [-0.09, 0, 0])
        const strokes = randomGenerator(151)
        for (let i = 0; i < 8; i++) {
          box([0.019, 0.025 + (i % 3) * 0.025, 0.042 + Math.floor(i / 3) * 0.038],
            [0.003, 0.003, 0.019 + strokes() * 0.014], '#655844', [strokes() - 0.5, 0, 0])
        }
        const trace = [-0.02, 0.013, 0.021, -0.01, 0.008, 0.025, 0.01]
        for (let i = 1; i < trace.length; i++) {
          const dy = trace[i] - trace[i - 1]
          box([0.019, 0.069 + (trace[i] + trace[i - 1]) / 2, -0.136 + (i - 0.5) * 0.018],
            [0.002, 0.003, Math.hypot(dy, 0.018)], '#d6ae73', [-Math.atan2(dy, 0.018), 0, 0])
        }
        box([0.036, -0.139, 0], [0.10, 0.017, 0.35], '#574536')
        const pawn = [[0, 0], [0.017, 0], [0.018, 0.006], [0.010, 0.015], [0.007, 0.029],
          [0.011, 0.031], [0.009, 0.037], [0.011, 0.045], [0.008, 0.052], [0, 0.055]]
        batch.add(new LatheGeometry(pawn.map(([r, h]) => new Vector2(r, h)), 12),
          [x + 0.054, y - 0.13, z + 0.105], '#d7bd93')
        batch.add(new CylinderGeometry(0.035, 0.035, 0.009, 16),
          [x + 0.039, y - 0.094, z - 0.095], '#3a4541', [0, 0, Math.PI / 2])
        box([0.046, -0.094, -0.095], [0.003, 0.016, 0.017], '#b99d6f')
        batch.add(new SphereGeometry(0.022, 12, 8), [x + 0.056, y - 0.108, z + 0.011], '#ad8d66')
        batch.add(new CylinderGeometry(0.022, 0.022, 0.001, 12),
          [x + 0.056, y - 0.108, z + 0.011], '#6d5843', [0.4, 0, 0.3])
        break
      }
      case 'receipt': {
        const angle: Triplet = [0, 0.09, 0]
        box([-0.074, -0.007, 0], [0.285, 0.005, 0.074], '#d9d3bb', angle)
        box([0.074, -0.0062, -0.007], [0.015, 0.005, 0.074], '#cec6ae', [0, 0.09, -0.16])
        for (let i = 0; i < 7; i++) {
          box([0.056 - i * 0.014, -0.003, -0.005], [0.003, 0.001, i % 3 === 0 ? 0.046 : 0.028], '#7b7463', angle)
        }
        break
      }
      case 'letter': {
        box([0, -0.002, 0], [0.166, 0.013, 0.113], '#bfa789', [0, -0.12, 0])
        box([0.01, 0.005, 0], [0.135, 0.006, 0.113], '#dac5a2', [0, -0.12, 0])
        box([0.035, 0.01, 0.002], [0.034, 0.003, 0.023], '#80614d', [0, -0.12, 0])
        break
      }
    }
  }
}
