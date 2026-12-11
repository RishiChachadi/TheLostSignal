import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group, MeshBasicMaterial, PointLight } from 'three'
import { tapeReel, thawDeck } from './archiveModels'
import { restorationDurationMs, type RestorationPhase } from './records'

export function RestorationHardware({
  detailed, phase, restored,
}: {
  detailed: boolean
  phase: RestorationPhase
  restored: boolean
}) {
  const reels = useMemo(() => [tapeReel(detailed, true), tapeReel(detailed, false)], [detailed])
  useEffect(() => () => { for (const reel of reels) reel.dispose() }, [reels])
  const spools = useRef<(Group | null)[]>([])
  const wash = useRef<PointLight>(null)
  const frost = useRef<MeshBasicMaterial>(null)
  const temperature = useRef<MeshBasicMaterial>(null)
  const elapsed = useRef(0)
  const motion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const statusColor = useMemo(() => ({
    idle: '#788a98', armed: '#e19e48', running: '#f6c462', restored: '#a7dab8',
  }), [])

  useFrame((_, delta) => {
    const running = phase === 'running'
    elapsed.current = running ? elapsed.current + Math.min(delta, 0.08) : 0
    const progress = restored ? 1 : Math.min(elapsed.current * 1000 / restorationDurationMs, 1)
    const heat = 1 - (1 - progress) ** 2
    if (frost.current) frost.current.opacity = 0.52 * (1 - heat)
    if (wash.current) wash.current.intensity = 4.2 + 4.5 * heat
    if (temperature.current) temperature.current.color.set(statusColor[restored ? 'restored' : phase])
    for (const [index, spool] of spools.current.entries()) {
      if (!spool) continue
      if (running && elapsed.current > 1.1 && !motion.matches) {
        spool.rotation.z -= delta * (index === 0 ? 2.3 : 3.1) * Math.min((elapsed.current - 1.1) * 0.7, 1)
      } else if (!running && !restored) {
        spool.rotation.z = 0
      }
    }
  })

  return (
    <group>
      <pointLight ref={wash} position={[-14.15, 4.60, -2.52]} color="#ffc289" intensity={4.2} distance={3.25} decay={1.75} />
      <group position={[thawDeck.x, thawDeck.y, thawDeck.z]}>
        <mesh position={[0.28, 0.218, 0.153]}>
          <boxGeometry args={[0.025, 0.012, 0.005]} />
          <meshBasicMaterial ref={temperature} color={statusColor[restored ? 'restored' : phase]} />
        </mesh>
        {reels.map((geometry, i) => (
          <group key={i} position={[i === 0 ? -0.146 : 0.146, 0.374, 0.174]}
            ref={(node) => { spools.current[i] = node }}>
            <mesh geometry={geometry}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.146, 0.374, 0.182]}>
          <ringGeometry args={[0.091, 0.128, detailed ? 26 : 14, 2, 0.24, 4.61]} />
          <meshBasicMaterial ref={frost} color="#b9d8db" opacity={restored ? 0 : 0.52} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
