export interface Input {
  keys: Set<string>
  touchX: number
  touchY: number
  inspect: boolean
  jump: boolean
}

export const movementKeys = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
])

export function createInput(): Input {
  return { keys: new Set(), touchX: 0, touchY: 0, inspect: false, jump: false }
}

export function clearInput(input: Input) {
  input.keys.clear()
  input.touchX = 0
  input.touchY = 0
  input.inspect = false
  input.jump = false
}

export function movement({ keys, touchX, touchY }: Input): [strafe: number, forward: number] {
  return [
    Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + touchX,
    Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) + touchY,
  ]
}
