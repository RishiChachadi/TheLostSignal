import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CanvasTexture, LatheGeometry, SRGBColorSpace, Vector2 } from 'three'
import type { Instrument } from '../../../ui/useInstrument'
import { amplification, TICK, tuning } from '../../signal/receiverSignal'
import { receiverTransmission } from '../../signal/transmissions'
import { CathodeScreen } from './CathodeScreen'
import { radio, type Triplet } from './layout'

const [[, y, z]] = radio
const front = -4.817

export function knobRotation(fraction: number) {
  return 2.32 - 4.64 * fraction
}

export function buildKnob(radius: number) {
  const half = radius * 0.395
  const profile = [[0, -half], [radius * 0.78, -half], [radius * 0.91, -half * 0.88],
    [radius, -half * 0.55], [radius, half * 0.65], [radius * 0.88, half], [0, half]]
  const teeth = radius > 0.05 ? 24 : 16
  const geometry = new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), teeth * 2)
  const position = geometry.getAttribute('position')
  for (let ring = 1; ring < teeth * 2; ring += 2) {
    for (const edge of [3, 4]) {
      const i = ring * profile.length + edge
      position.setXYZ(i, position.getX(i) * 0.91, position.getY(i), position.getZ(i) * 0.91)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

function Knob({ position, radius, fraction, enabled, step, adjust, onSelect }: {
  position: Triplet; radius: number; fraction: number; enabled: boolean;
  step: number; adjust?: (value: number, relative: boolean) => void; onSelect?: () => void
}) {
  const geometry = useMemo(() => buildKnob(radius), [radius])
  useEffect(() => () => geometry.dispose(), [geometry])
  const drag = useRef<{ id: number; x: number; y: number; remainder: number; moved: boolean } | null>(null)
  useEffect(() => { if (!enabled) drag.current = null }, [enabled])
  const capture = (event: ThreeEvent<PointerEvent>) => event.target as Element
  function finishDrag(target: Element, pointerId: number, release: boolean) {
    const pointer = drag.current
    if (!pointer || pointer.id !== pointerId) return
    if (release && !pointer.moved) adjust?.(step, true)
    drag.current = null
    if (release) target.releasePointerCapture(pointerId)
    onSelect?.()
  }
  return <group position={position} rotation-x={knobRotation(fraction)}
    onPointerDown={(event) => {
      if (!enabled || event.button !== 0 || drag.current) return
      event.stopPropagation()
      capture(event).setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, remainder: 0, moved: false }
    }}
    onPointerMove={(event) => {
      const pointer = drag.current
      if (!enabled || pointer?.id !== event.pointerId) return
      event.stopPropagation()
      pointer.remainder += event.clientX - pointer.x + pointer.y - event.clientY
      pointer.x = event.clientX
      pointer.y = event.clientY
      const clicks = Math.trunc(pointer.remainder / 10)
      if (!clicks) return
      pointer.remainder -= clicks * 10
      pointer.moved = true
      adjust?.(clicks * step, true)
    }}
    onPointerUp={(event) => {
      if (drag.current?.id !== event.pointerId) return
      event.stopPropagation()
      finishDrag(capture(event), event.pointerId, true)
    }}
    onPointerCancel={() => { drag.current = null }}
    onLostPointerCapture={(event) => { finishDrag(capture(event), event.pointerId, false) }}>
    <mesh geometry={geometry} rotation-z={Math.PI / 2}>
      <meshStandardMaterial color={radius > 0.05 ? '#c3b6a1' : '#655346'}
        roughness={radius > 0.05 ? 0.38 : 0.5} metalness={radius > 0.05 ? 0.58 : 0} />
    </mesh>
    <mesh position={[radius * 0.402, radius * 0.62, 0]}>
      <boxGeometry args={[0.003, radius * 0.45, radius * 0.11]} />
      <meshBasicMaterial color="#302b23" />
    </mesh>
  </group>
}

function makeSurface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = texture.magFilter
  return { context, texture }
}

function makeScopeBackdrop(width: number, height: number, withGrid: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const shade = ctx.createRadialGradient(256, 140, 15, 256, 147, 292)
  shade.addColorStop(0, '#152e27')
  shade.addColorStop(1, '#081310')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, width, height)
  const glass = ctx.createLinearGradient(0, 0, 70, 175)
  glass.addColorStop(0, '#d9cd9b18')
  glass.addColorStop(0.38, '#c6d8b810')
  glass.addColorStop(0.76, '#b6d5bb00')
  ctx.fillStyle = glass
  ctx.fillRect(0, 0, width, height)
  if (withGrid) {
    ctx.strokeStyle = '#39564a'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 24; x <= 488; x += 58) { ctx.moveTo(x, 42); ctx.lineTo(x, 250) }
    for (let j = 42; j <= 250; j += 34) { ctx.moveTo(24, j); ctx.lineTo(488, j) }
    ctx.stroke()
  }
  return canvas
}

function Markings({ label, width, height, position }: { label: string; width: number; height: number; position: Triplet }) {
  const surface = useMemo(() => {
    const widthInPixels = Math.round(64 * width / height)
    const result = makeSurface(widthInPixels, 64)
    const ctx = result.context
    ctx.fillStyle = '#413a2d'
    ctx.fillRect(0, 0, widthInPixels, 64)
    ctx.fillStyle = '#e9d8ad'
    ctx.textAlign = 'center'
    ctx.font = `bold ${height < 0.03 ? 48 : 37}px monospace`
    ctx.fillText(label, widthInPixels / 2, height < 0.03 ? 49 : 45)
    return result
  }, [label, width, height])
  useEffect(() => () => surface.texture.dispose(), [surface])
  return <mesh position={position} rotation-y={Math.PI / 2}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial map={surface.texture} />
  </mesh>
}

function ActiveScope({ instrument }: { instrument: Instrument }) {
  const { invalidate } = useThree()
  const surface = useMemo(() => makeSurface(512, 294), [])
  const backdrops = useMemo(() => ({
    plain: makeScopeBackdrop(512, 294, false),
    grid: makeScopeBackdrop(512, 294, true),
  }), [])
  const lastDraw = useRef(-Infinity)
  useEffect(() => () => surface.texture.dispose(), [surface])

  function drawScope(recovered: boolean) {
    const { context: ctx, texture } = surface
    ctx.drawImage(recovered ? backdrops.plain : backdrops.grid, 0, 0)
    ctx.fillStyle = '#c3e7bb'
    if (recovered) {
      ctx.font = 'bold 27px monospace'
      receiverTransmission.lines.forEach((line, i) => ctx.fillText(line, 24, 38 + 31 * i))
    } else {
      ctx.font = '22px monospace'
      ctx.fillText(`${instrument.frequency} Hz`, 25, 29)
      ctx.fillText(`GAIN ${instrument.gain}%`, 340, 29)
      ctx.fillText(instrument.reading.status.toUpperCase(), 25, 280)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.beginPath()
      const wave = instrument.signal.waveform
      for (let i = 0; i < 80; i++) {
        const j = i < 40 ? i : 128 + i - 40
        const x = 24 + i * 464 / 79
        const height = 145 - wave[j] * 101
        if (i === 0 || i === 40) ctx.moveTo(x, height)
        else ctx.lineTo(x, height)
      }
      // Dual-pass phosphor trace avoids slow CPU shadowBlur stalls at high resolutions.
      ctx.save()
      ctx.strokeStyle = '#88cf9f'
      ctx.globalAlpha = 0.22
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.restore()
      ctx.strokeStyle = '#c3e7bb'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    texture.needsUpdate = true
  }

  useLayoutEffect(() => {
    if (!instrument.recovered) return
    lastDraw.current = Infinity
    drawScope(true)
    invalidate()
  }, [instrument.recovered, invalidate])

  useFrame(() => {
    const now = performance.now()
    if (now - lastDraw.current < TICK || (instrument.recovered && lastDraw.current === Infinity)) return
    lastDraw.current = instrument.recovered ? Infinity : now
    drawScope(instrument.recovered)
  })
  return <mesh position={[-4.8025, y + 0.045, z - 0.172]} rotation-y={Math.PI / 2}>
    <planeGeometry args={[0.405, 0.233]} />
    <meshBasicMaterial map={surface.texture} />
  </mesh>
}

export function InstrumentFace({ active = false, instrument, onFocusControl }: {
  active?: boolean; instrument?: Instrument; onFocusControl?: (control: 'frequency' | 'gain') => void
}) {
  const adjustable = active && !instrument?.recovered
  const lit = instrument?.recovered || (active && (instrument?.reading.held ?? 0) > 0)
  return <>
    <Knob position={[front + 0.047, y + 0.091, z + 0.252]} radius={0.087} enabled={adjustable}
      fraction={((instrument?.frequency ?? tuning.initial) - tuning.min) / (tuning.max - tuning.min)}
      step={tuning.step} adjust={instrument?.tune} onSelect={() => onFocusControl?.('frequency')} />
    <Knob position={[front + 0.026, y - 0.113, z + 0.14]} radius={0.033} enabled={adjustable}
      fraction={((instrument?.gain ?? amplification.initial) - amplification.min) / (amplification.max - amplification.min)}
      step={amplification.step} adjust={instrument?.amplify} onSelect={() => onFocusControl?.('gain')} />
    <Markings label="RF TUNER  /  Hz" width={0.29} height={0.042} position={[front + 0.005, y + 0.235, z + 0.252]} />
    <Markings label="GAIN" width={0.11} height={0.024} position={[front + 0.005, y - 0.158, z + 0.14]} />
    {instrument && (active || instrument.recovered) ? <ActiveScope instrument={instrument} /> : <CathodeScreen />}
    {[0.169, 0.226, 0.283].map((offset, index) => (
      <mesh key={offset} position={[front + 0.017, y - 0.202, z + offset]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.009, 0.009, 0.006, 8]} />
        <meshBasicMaterial color={index === 0 ? '#d3975b' : index === 1
          ? (lit ? '#cbf7a8' : '#586142')
          : (active && instrument?.reading.status.startsWith('Overload') ? '#ff9863' : '#644139')} />
      </mesh>
    ))}
  </>
}
