import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { BufferGeometry, Float32BufferAttribute, Group } from 'three'
import { paperBoatAnchor, WATER_Y } from './layout'
import type { WaterRipple } from './WaterBasin'

const reducedMotionQuery = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false }

/** Crisp origami boat silhouette (~16 triangles) matching concept-art/memory-tide/01-hero.png. */
function buildOrigamiBoatGeometry() {
  // Coordinates relative to water contact origin: length along Z (bow +Z, stern -Z), beam along X
  const vertices = new Float32Array([
    // Port outer hull
    0, 0.045, 0.24, -0.11, 0.075, 0.06, 0, 0.002, 0.13,
    -0.11, 0.075, 0.06, -0.105, 0.072, -0.11, 0, 0.002, 0.13,
    -0.105, 0.072, -0.11, 0, 0.002, -0.13, 0, 0.002, 0.13,
    -0.105, 0.072, -0.11, 0, 0.045, -0.23, 0, 0.002, -0.13,
    // Starboard outer hull
    0, 0.045, 0.24, 0, 0.002, 0.13, 0.11, 0.075, 0.06,
    0.11, 0.075, 0.06, 0, 0.002, 0.13, 0.105, 0.072, -0.11,
    0.105, 0.072, -0.11, 0, 0.002, 0.13, 0, 0.002, -0.13,
    0.105, 0.072, -0.11, 0, 0.002, -0.13, 0, 0.045, -0.23,
    // Inner deck folds
    0, 0.045, 0.24, -0.11, 0.075, 0.06, 0, 0.035, 0.02,
    0, 0.045, 0.24, 0, 0.035, 0.02, 0.11, 0.075, 0.06,
    0, 0.035, 0.02, -0.105, 0.072, -0.11, 0, 0.045, -0.23,
    0, 0.035, 0.02, 0, 0.045, -0.23, 0.105, 0.072, -0.11,
    // Central triangular sail peak
    0, 0.035, 0.09, -0.055, 0.055, -0.02, 0, 0.175, -0.01,
    0, 0.035, 0.09, 0, 0.175, -0.01, 0.055, 0.055, -0.02,
    0, 0.035, -0.10, 0, 0.175, -0.01, -0.055, 0.055, -0.02,
    0, 0.035, -0.10, 0.055, 0.055, -0.02, 0, 0.175, -0.01,
  ])
  const colors = new Float32Array((vertices.length / 3) * 3)
  for (let i = 0; i < vertices.length / 3; i++) {
    const shade = i * 3 >= 24 && i * 3 < 36 ? 0.84 : i * 3 >= 36 ? 0.96 : 0.92
    colors[i * 3] = 0.95 * shade
    colors[i * 3 + 1] = 0.91 * shade
    colors[i * 3 + 2] = 0.84 * shade
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Predetermined gentle path across the north-west basin toward the central pavilion margin
function evaluateBoatPose(progress: number) {
  const t = Math.max(0, Math.min(1, progress))
  const ease = t * t * (3 - 2 * t)
  const x = paperBoatAnchor[0] + ease * 4.5 + Math.sin(ease * Math.PI) * 0.45
  const z = paperBoatAnchor[2] + ease * 3.1 - Math.sin(ease * Math.PI * 1.2) * 0.35
  const dx = 4.5 + Math.cos(ease * Math.PI) * Math.PI * 0.45
  const dz = 3.1 - Math.cos(ease * Math.PI * 1.2) * Math.PI * 1.2 * 0.35
  const yaw = Math.atan2(dx, dz)
  return { x, z, yaw }
}

export const PaperBoat = memo(function PaperBoat({
  released,
  ripplesRef,
  nextRippleSlotRef,
}: {
  released: boolean
  ripplesRef: RefObject<WaterRipple[]>
  nextRippleSlotRef: RefObject<number>
}) {
  const boatRef = useRef<Group>(null)
  const geometry = useMemo(buildOrigamiBoatGeometry, [])
  const progressRef = useRef(released ? 1 : 0)
  const wasReleasedRef = useRef(released)
  const clockRef = useRef(0)
  const nextWakeRef = useRef(0)

  useEffect(() => () => geometry.dispose(), [geometry])

  useEffect(() => {
    if (released && !wasReleasedRef.current) {
      wasReleasedRef.current = true
      progressRef.current = reducedMotionQuery.matches ? 1 : 0
      // Emit immediate launch ripple right beside NW steps
      const slot = nextRippleSlotRef.current % 8
      nextRippleSlotRef.current += 1
      ripplesRef.current[slot] = {
        x: paperBoatAnchor[0],
        z: paperBoatAnchor[2],
        t0: clockRef.current,
        strength: 1.0,
      }
    }
    if (!released) {
      wasReleasedRef.current = false
      progressRef.current = 0
    }
  }, [released, ripplesRef, nextRippleSlotRef])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08)
    clockRef.current += dt
    if (released && progressRef.current < 1) {
      progressRef.current = reducedMotionQuery.matches
        ? 1
        : Math.min(1, progressRef.current + dt * 0.11)
    }
    const { x, z, yaw } = evaluateBoatPose(progressRef.current)
    const bob = reducedMotionQuery.matches ? 0 : Math.sin(clockRef.current * 1.9) * 0.008
    const roll = reducedMotionQuery.matches ? 0 : Math.sin(clockRef.current * 1.35) * 0.035

    if (boatRef.current) {
      boatRef.current.position.set(x, WATER_Y + 0.008 + bob, z)
      boatRef.current.rotation.set(roll * 0.4, yaw, roll)
    }

    if (clockRef.current >= nextWakeRef.current && !reducedMotionQuery.matches) {
      const moving = released && progressRef.current < 1
      nextWakeRef.current = clockRef.current + (moving ? 0.52 : 1.45)
      const slot = nextRippleSlotRef.current % 8
      nextRippleSlotRef.current += 1
      ripplesRef.current[slot] = {
        x,
        z,
        t0: clockRef.current,
        strength: moving ? 0.85 : 0.38,
      }
    }
  })

  return (
    <group ref={boatRef} position={paperBoatAnchor} rotation={[0, 0.9, 0]}>
      <mesh geometry={geometry} scale={1.32}>
        <meshLambertMaterial vertexColors side={2} />
      </mesh>
    </group>
  )
})
