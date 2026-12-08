import { useRef, useState, type PointerEvent } from 'react'
import type { Input } from '../game/core/input'
import { look, type Player } from '../game/core/player'

export function DragLook({ player, sensitivity }: { player: Player; sensitivity: number }) {
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  function move(event: PointerEvent<HTMLDivElement>) {
    const previous = drag.current
    if (previous?.id !== event.pointerId) return
    look(player, event.clientX - previous.x, event.clientY - previous.y, sensitivity * 1.55)
    previous.x = event.clientX
    previous.y = event.clientY
  }
  return <div className="drag-look" aria-hidden="true"
    onPointerDown={(event) => {
      if (drag.current || event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }}
    onPointerMove={move}
    onLostPointerCapture={(event) => {
      if (drag.current?.id === event.pointerId) drag.current = null
    }}
  />
}

export function JumpButton({ input }: { input: Input }) {
  return (
    <button
      type="button"
      className="touch-jump"
      onPointerDown={(event) => {
        event.preventDefault()
        input.jump = true
      }}
    >
      Jump
    </button>
  )
}

export function MoveStick({ input }: { input: Input }) {
  const active = useRef<number | null>(null)
  const [offset, setOffset] = useState<[number, number]>([0, 0])
  function move(event: PointerEvent<HTMLDivElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - left - width / 2
    const y = event.clientY - top - height / 2
    const radius = width * 0.33
    const scale = Math.max(radius, Math.hypot(x, y))
    input.touchX = x / scale
    input.touchY = -y / scale
    setOffset([input.touchX * radius, -input.touchY * radius])
  }
  return <div className="move-stick" aria-hidden="true"
    onPointerDown={(event) => {
      if (active.current !== null || event.button !== 0) return
      active.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      move(event)
    }}
    onPointerMove={(event) => {
      if (active.current === event.pointerId) move(event)
    }}
    onLostPointerCapture={(event) => {
      if (active.current !== event.pointerId) return
      active.current = null
      input.touchX = input.touchY = 0
      setOffset([0, 0])
    }}
  ><span style={{ transform: `translate(${offset[0]}px, ${offset[1]}px)` }} /></div>
}
