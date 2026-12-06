import { Box3, Ray, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { findInspectable, inspectables, inspectionMessage, occluders, type Inspectable } from '../src/game/interactions/inspect'
import { EYE_HEIGHT } from '../src/game/worlds/receiver/layout'

function aim(from: [number, number, number], to: Vector3) {
  const origin = new Vector3(...from)
  return new Ray(origin, to.clone().sub(origin).normalize())
}

describe('Inspection ray', () => {
  it('accepts a surface exactly two metres away and declines farther or off-axis objects', () => {
    const boundaries = new Box3(new Vector3(-0.2, -0.2, -2.2), new Vector3(0.2, 0.2, -2))
    const item: Inspectable = { id: 'test', name: 'Test', message: '', bounds: boundaries }
    const ray = new Ray(new Vector3(), new Vector3(0, 0, -1))
    expect(findInspectable(ray, [item], [])).toBe(item)
    ray.origin.z = 0.01
    expect(findInspectable(ray, [item], [])).toBeNull()
    ray.origin.set(0.21, 0, 0)
    expect(findInspectable(ray, [item], [])).toBeNull()
  })

  it('selects the nearest intersected target and respects solid blockers', () => {
    const near: Inspectable = {
      id: 'near', name: 'Near', message: '', bounds: new Box3(new Vector3(0.5, -1, -1), new Vector3(1, 1, 1)),
    }
    const far: Inspectable = {
      ...near, id: 'far', bounds: near.bounds.clone().translate(new Vector3(0.8, 0, 0)),
    }
    const ray = new Ray(new Vector3(), new Vector3(1, 0, 0))
    expect(findInspectable(ray, [far, near], [])).toBe(near)
    expect(findInspectable(ray, [near], [near.bounds.clone().translate(new Vector3(-0.2, 0, 0))])).toBeNull()
  })

  it.each([
    ['receiver', [-3.8, EYE_HEIGHT, -1.33]],
    ['archive', [-0.4, EYE_HEIGHT, 2.54]],
    ['exit', [3.25, EYE_HEIGHT, 3.05]],
  ] as const)('can inspect the %s from the walkable side', (id, from) => {
    const item = inspectables.find((candidate) => candidate.id === id)!
    const ray = aim([...from], item.bounds.getCenter(new Vector3()))
    expect(findInspectable(ray, inspectables, occluders)?.id).toBe(id)
  })

  it('does not let players read the cabinet through the L wall', () => {
    const archive = inspectables[1]
    const ray = aim([-2.28, EYE_HEIGHT, 3.85], archive.bounds.getCenter(new Vector3()))
    expect(findInspectable(ray, inspectables, occluders)).toBeNull()
  })

  it('updates receiver and archive messages after Transmission 001 recovery while keeping exit sealed', () => {
    expect(inspectionMessage('receiver', [])).toBe('Carrier detected. Source unresolved.')
    expect(inspectionMessage('archive', [])).toBe('The cabinet holds empty folders and a blank transmission log.')
    expect(inspectionMessage('exit', [])).toBe('The next transmission has not yet been recovered.')

    expect(inspectionMessage('receiver', ['001'])).toBe('Transmission 001 locked. Origin: Earth, 2026. Record incomplete.')
    expect(inspectionMessage('archive', ['001'])).toBe('Transmission 001 is logged in the archive. The remaining folders are empty.')
    expect(inspectionMessage('exit', ['001'])).toBe('The next transmission has not yet been recovered.')
  })
})
