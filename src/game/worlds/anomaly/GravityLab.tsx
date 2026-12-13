import { Bend } from './gravity'
import { rect } from './market'
export const lab = new Bend(-3, 6)
export const labSpawn = { id: 'lab', x: 0, y: 0, z: 0, yaw: 0, pitch: 0.12 }
export const labWorld = {
  floors: [rect(0, -8, 4, 20)],
  obstacles: [
    rect(-1, -2, 0.6, 0.6),
    rect(1, -14, 0.6, 0.6),
    ...[-2, 2].map((x) => rect(x, -8, 0.1, 20)),
    ...[-18, 2].map((z) => rect(0, z, 4, 0.1)),
  ],
  ceilings: [{ ...rect(0, -16, 4, 1), bottomY: 2.05 }],
}
export function GravityLab() {
  return (
    <>
      <color attach="background" args={['#131c29']} />
      {Array.from({ length: 80 }, (_, i) => {
        const z = 1.875 - i * 0.25
        return (
          <group key={i} position={lab.point(0, 0, z)} quaternion={lab.rotation(z)}>
            <mesh position={[0, -0.05, 0]}>
              <boxGeometry args={[4, 0.1, 0.256]} />
              <meshBasicMaterial color={i % 4 ? '#415a67' : '#79959a'} />
            </mesh>
            {[-2, 2].map((x) => (
              <mesh key={x} position={[x, 0.48, 0]}>
                <boxGeometry args={[0.1, 0.96, 0.26]} />
                <meshBasicMaterial color={i % 4 ? '#273842' : '#ffad51'} />
              </mesh>
            ))}
          </group>
        )
      })}
      {labWorld.obstacles
        .slice(0, 2)
        .concat(labWorld.obstacles.slice(4), labWorld.ceilings)
        .map((b, i) => {
          const z = (b.minZ + b.maxZ) / 2
          return (
            <mesh
              key={i}
              position={lab.point((b.minX + b.maxX) / 2, i === 4 ? 2.15 : 0.55, z)}
              quaternion={lab.rotation(z)}
            >
              <boxGeometry args={[b.maxX - b.minX, i === 4 ? 0.2 : 1.1, b.maxZ - b.minZ]} />
              <meshBasicMaterial color="#d77b43" />
            </mesh>
          )
        })}
    </>
  )
}
