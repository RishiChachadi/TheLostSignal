import { CubicBezierCurve3, Curve, CurvePath, LineCurve3, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three'
import type { StaticGeometry } from '../../rendering/staticGeometry'
import { exteriorPiers, type Triplet } from './layout'

const floorRadius = 0.019
const floorPitch = 0.05
const floorHeight = 0.019
const floorStart: Triplet = [-5.44, floorHeight, -0.57]
const floorEnd: Triplet = [5.52, floorHeight, 1.65]
const jacket = ['#1d2529', '#283135']
const bracket = '#38464c'

function roundedFloorRoute() {
  const waypoints: Triplet[] = [
    floorStart, [-4.13, floorHeight, -0.57], [-4.13, floorHeight, 0.6],
    [-2.71, floorHeight, 0.6], [-2.44, floorHeight, -0.57], [1.65, floorHeight, -0.63],
    [3.29, floorHeight, -0.25], [4.62, floorHeight, 1.56], floorEnd,
  ]
  const corners = waypoints.map((point) => new Vector3(...point))
  const path = new CurvePath<Vector3>()
  let start = corners[0]
  for (let i = 1; i < corners.length - 1; i++) {
    const corner = corners[i]
    const previous = corners[i - 1]
    const next = corners[i + 1]
    const distance = Math.min(0.45, corner.distanceTo(previous) * 0.46, corner.distanceTo(next) * 0.46)
    const entry = corner.clone().lerp(previous, distance / corner.distanceTo(previous))
    const exit = corner.clone().lerp(next, distance / corner.distanceTo(next))
    path.add(new LineCurve3(start, entry))
    path.add(new QuadraticBezierCurve3(entry, corner, exit))
    start = exit
  }
  path.add(new LineCurve3(start, corners[corners.length - 1]))
  return path
}

class FloorCable extends Curve<Vector3> {
  private tangent = new Vector3()

  constructor(private readonly centerline: CurvePath<Vector3>, private readonly offset: number) {
    super()
  }

  getPoint(t: number, target = new Vector3()) {
    const point = this.centerline.getPoint(t)!
    const tangent = this.centerline.getTangent(t, this.tangent)
    return target.set(point.x - tangent.z * this.offset, point.y, point.z + tangent.x * this.offset)
  }
}

export function floorCablePaths() {
  const centerline = roundedFloorRoute()
  return Array.from({ length: 5 }, (_, lane) => new FloorCable(centerline, (lane - 2) * floorPitch))
}

function tube(batch: StaticGeometry, path: Curve<Vector3>, radius: number, segments: number, color: string) {
  batch.add(new TubeGeometry(path, segments, radius, 5), [0, 0, 0], color)
}

export function addInteriorCables(fixtures: StaticGeometry, jackets = fixtures) {
  // One service box under the workstation, one feeding through the slab below the east edge.
  for (const end of [floorStart, floorEnd]) {
    fixtures.chamferBox([end[0], 0.048, end[2]], [0.34, 0.094, 0.32], 0.016, bracket)
    fixtures.box([end[0], 0.096, end[2]], [0.251, 0.014, 0.258], '#67716f')
    for (const offset of [-0.099, 0.099]) {
      fixtures.box([end[0] + offset, 0.106, end[2]], [0.026, 0.008, 0.018], '#3f4848')
    }
  }
  fixtures.chamferBox([-5.35, 1.07, -1.12], [0.045, 0.13, 0.16], 0.011, bracket)

  const paths = floorCablePaths()
  paths.forEach((path, lane) => tube(jackets, path, floorRadius, 54, jacket[lane % 2]))
  const center = paths[2]
  for (const t of [0.19, 0.445, 0.65, 0.94]) {
    const at = center.getPoint(t)
    const direction = center.getTangent(t)
    fixtures.chamferBox([at.x, 0.032, at.z], [0.076, 0.023, 0.268], 0.009, '#545b59',
      [0, Math.atan2(-direction.z, direction.x), 0])
  }

  // Receiver leads round the back of the desk, then peel into the service box below it.
  for (const offset of [-0.024, 0.024]) {
    const path = new CurvePath<Vector3>()
    const bend = new Vector3(-5.567, 0.86, -0.96 + offset)
    path.add(new CubicBezierCurve3(
      new Vector3(-5.359, 1.07, -1.12 + offset), new Vector3(-5.52, 1.07, -1.12 + offset),
      new Vector3(-5.567, 1.04, -1.047 + offset), bend,
    ))
    path.add(new CubicBezierCurve3(
      bend, new Vector3(-5.567, 0.62, -0.844 + offset),
      new Vector3(-5.567, 0.13, -0.71 + offset), new Vector3(-5.48, 0.076, -0.58 + offset),
    ))
    tube(jackets, path, 0.009, 17, jacket[0])
  }
}

function pierAnchor([x, , width]: readonly [number, number, number, number], side: -1 | 1, y: number, z: number): Triplet {
  return [x + side * (width / 2 + 0.065), y, z]
}

export function addExteriorCables(wires: StaticGeometry) {
  const [west, centre, northeast, east] = exteriorPiers
  const spans: { from: Triplet; to: Triplet; sag: number }[] = [
    { from: pierAnchor(west, 1, 8.45, -10.14), to: pierAnchor(centre, -1, 6.9, -14.03), sag: 5.2 },
    { from: pierAnchor(centre, 1, 7.25, -14.93), to: pierAnchor(northeast, -1, 8.3, -14.93), sag: 4.9 },
    { from: [6.065, -0.59, floorEnd[2]], to: pierAnchor(east, -1, 5.04, -1.29), sag: 6.4 },
  ]

  for (const { from, to, sag } of spans) {
    for (const [x, y, z] of [from, to]) {
      wires.chamferBox([x, y, z], [0.26, 0.48, 0.72], 0.036, bracket)
      for (const side of [-1, 1]) {
        wires.box([x, y + side * 0.275, z], [0.174, 0.078, 0.81], '#60696b')
      }
    }
    for (let lane = 0; lane < 4; lane++) {
      const offsetY = (lane - 1.5) * 0.115
      const offsetZ = (lane - 1.5) * 0.14
      const start = new Vector3(from[0], from[1] + offsetY, from[2] + offsetZ)
      const end = new Vector3(to[0], to[1] + offsetY, to[2] + offsetZ)
      // The control point sits twice the sag below the chord, giving a smooth gravity-like arc.
      const control = start.clone().lerp(end, 0.5)
      control.y -= sag * 2
      tube(wires, new QuadraticBezierCurve3(start, control, end), 0.047, 22, jacket[lane % 2])
    }
  }
}
