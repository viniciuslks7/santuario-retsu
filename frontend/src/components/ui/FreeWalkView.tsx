import { useWaypoint } from '../../store/useWaypoint'
import { pathBetween } from '../../data/pathStories'
import { usePathChoices } from '../../store/usePathChoices'
import { WalkDiscovery } from './WalkDiscovery'
import { WalkChart } from './WalkChart'
import { WaypointGuide } from './WaypointGuide'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentProps, MouseEvent as MouseInput, PointerEvent as PointerInput } from 'react'
import { watchCheckpoint } from '../../lib/walkCheckpoint'
import { freeWalkPose, useFreeWalk } from '../../store/useFreeWalk'
import './free-walk.css'

type Move = 'forward' | 'back' | 'left' | 'right' | 'turn-left' | 'turn-right'

const bindings: Record<string, Move> = {
  w: 'forward', arrowup: 'forward', s: 'back', arrowdown: 'back', a: 'left', d: 'right',
  arrowleft: 'turn-left', arrowright: 'turn-right',
}
const pad: readonly { direction: Move; label: string; symbol: string }[] = [
  { direction: 'forward', label: 'Andar para a frente', symbol: '↑' },
  { direction: 'left', label: 'Dar um passo à esquerda', symbol: '←' },
  { direction: 'back', label: 'Andar para trás', symbol: '↓' },
  { direction: 'right', label: 'Dar um passo à direita', symbol: '→' },
]

function axis(positive: boolean, negative: boolean) { return positive === negative ? 0 : positive ? 1 : -1 }

function turnByPixels(dx: number, dy: number) {
  useFreeWalk.getState().face(dx * .0049, -dy * .0035)
}

// A quick tap after dragging the camera may end without a synthesized click.
function WalkAction({ activate, ...props }: Omit<ComponentProps<'button'>, 'onClick'> & { activate: () => void }) {
  const touch = useRef<{ identifier: number; clientX: number; clientY: number } | null>(null)
  return <button type="button" {...props} onClick={activate}
    onTouchStart={(event) => { touch.current = event.touches.length === 1 ? event.touches[0] : null }}
    onTouchCancel={() => { touch.current = null }}
    onTouchEnd={(event) => {
      // Consume the tap before switching views, so its click cannot hit the next screen.
      event.preventDefault()
      const start = touch.current
      touch.current = null
      const end = event.changedTouches[0]
      if (start && start.identifier === end.identifier && Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) < 8) activate()
    }} />
}

export function FreeWalkView() {
  const [mapOpen, setMapOpen] = useState(false)
  const reading = useFreeWalk(s => s.examining)
  const setReading = useFreeWalk(s => s.examine)
  const examine = useRef<HTMLButtonElement>(null)
  const origin = useWaypoint(s => s.origin)
  const arrived = useWaypoint(s => s.arrived)
  const mapButton = useRef<HTMLButtonElement>(null)
  const cruising = useFreeWalk((s) => s.cruising)
  const pinned = useWaypoint((s) => s.site)
  const path = pinned && origin && pathBetween(origin, pinned)
  const chosen = usePathChoices(s => path ? s.choices[path] !== undefined : false)
  const blocked = useFreeWalk((s) => s.blocked)
  const site = useFreeWalk((s) => s.target)
  const compass = useFreeWalk((s) => s.compass)
  const exitButton = useRef<HTMLButtonElement>(null)
  const lookSurface = useRef<HTMLDivElement>(null)
  const keys = useRef(new Set<string>())
  const hands = useRef(new Map<number, Move>())
  const keyboardPulses = useRef(new Map<Move, number>())
  const cameraDrag = useRef<{ pointer: number; x: number; y: number }>(null)
  const mouse = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => watchCheckpoint(() => useFreeWalk.getState().active ? { kind: 'free', ...freeWalkPose, examining: useFreeWalk.getState().examining ?? undefined } : null), [])

  const sync = useCallback(() => {
    const current = new Set<Move>()
    for (const key of keys.current) current.add(bindings[key])
    for (const move of hands.current.values()) current.add(move)
    for (const move of keyboardPulses.current.keys()) current.add(move)
    useFreeWalk.getState().input(
      axis(current.has('forward'), current.has('back')),
      axis(current.has('right'), current.has('left')),
      axis(current.has('turn-right'), current.has('turn-left')),
    )
  }, [])

  useEffect(() => {
    if (mapOpen || reading) return
    if (document.activeElement !== mapButton.current && document.activeElement !== examine.current) exitButton.current?.focus({ preventScroll: true })
    const down = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.toLowerCase()
      if (key === 'm' && !event.repeat) {
        event.preventDefault()
        mapButton.current?.focus({ preventScroll: true })
        setMapOpen(true)
        return
      }
      if (key === 'f' || key === 'e') {
        event.preventDefault()
        if (!event.repeat) useFreeWalk.getState().interact()
      } else if (Object.hasOwn(bindings, key)) {
        event.preventDefault()
        keys.current.add(key)
        sync()
      }
    }
    const up = (event: KeyboardEvent) => {
      if (keys.current.delete(event.key.toLowerCase())) sync()
    }
    const release = () => {
      useFreeWalk.getState().setCruising(false)
      keys.current.clear()
      hands.current.clear()
      for (const timeout of keyboardPulses.current.values()) clearTimeout(timeout)
      keyboardPulses.current.clear()
      cameraDrag.current = null
      mouse.current = null
      sync()
    }
    const surface = lookSurface.current
    let captured = false
    const lockChanged = () => {
      const locked = surface !== null && document.pointerLockElement === surface
      if (captured && !locked) {
        release()
        // Some browsers consume Escape to release the mouse before delivering a key event.
        if (document.hasFocus() && !document.hidden && useFreeWalk.getState().active) useFreeWalk.getState().close()
      }
      captured = locked
    }
    const lockedLook = (event: MouseEvent) => {
      if (surface && document.pointerLockElement === surface) {
        turnByPixels(event.movementX, event.movementY)
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    window.addEventListener('pagehide', release)
    document.addEventListener('freeze', release)
    document.addEventListener('visibilitychange', release)
    document.addEventListener('pointerlockchange', lockChanged)
    document.addEventListener('mousemove', lockedLook)
    return () => {
      release()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
      window.removeEventListener('pagehide', release)
      document.removeEventListener('freeze', release)
      document.removeEventListener('visibilitychange', release)
      document.removeEventListener('pointerlockchange', lockChanged)
      document.removeEventListener('mousemove', lockedLook)
      if (surface && document.pointerLockElement === surface) document.exitPointerLock()
    }
  }, [mapOpen, reading, sync])

  function hold(event: PointerInput<HTMLButtonElement>, direction: Move) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    hands.current.set(event.pointerId, direction)
    sync()
  }

  function release(event: PointerInput<HTMLButtonElement>) {
    hands.current.delete(event.pointerId)
    sync()
  }

  function step(direction: Move) {
    clearTimeout(keyboardPulses.current.get(direction))
    keyboardPulses.current.set(direction, window.setTimeout(() => {
      keyboardPulses.current.delete(direction)
      sync()
    }, 220))
    sync()
  }

  function mouseLook(event: MouseInput<HTMLDivElement>) {
    if (document.pointerLockElement) return
    const previous = mouse.current
    if (previous) turnByPixels(event.clientX - previous.x, event.clientY - previous.y)
    mouse.current = { x: event.clientX, y: event.clientY }
  }

  function beginLook(event: PointerInput<HTMLDivElement>) {
    if (event.pointerType === 'mouse') {
      if (event.button === 0 && !document.pointerLockElement) {
        // Browsers without capture (including embedded visits) still support mouseLook.
        try { event.currentTarget.requestPointerLock?.()?.catch(() => {}) } catch { /* Keep the cursor free. */ }
      }
      return
    }
    if (cameraDrag.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    cameraDrag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function touchLook(event: PointerInput<HTMLDivElement>) {
    const position = cameraDrag.current
    if (position?.pointer !== event.pointerId) return
    turnByPixels(event.clientX - position.x, event.clientY - position.y)
    position.x = event.clientX
    position.y = event.clientY
  }

  return <section className="free-walk" aria-label="Caminhada livre pelo santuário">
    <div ref={lookSurface} className="free-walk-look" aria-hidden="true" onPointerDown={beginLook}
    onMouseMove={mouseLook} onMouseLeave={() => { mouse.current = null }} onPointerMove={touchLook}
    onLostPointerCapture={(event) => { if (cameraDrag.current?.pointer === event.pointerId) cameraDrag.current = null }} />
    <header className="free-walk-heading">
      <WalkAction ref={exitButton} activate={() => useFreeWalk.getState().close()}>Voltar à vista geral</WalkAction>
      <WalkAction ref={mapButton} aria-keyshortcuts="M" aria-haspopup="dialog" activate={() => setMapOpen(true)}>Mapa</WalkAction>
      <output aria-label="Direção" className="free-walk-compass">{compass}</output>
    </header>
    {reading && <WalkDiscovery path={reading} close={() => {
      setReading(null)
      requestAnimationFrame(() => examine.current?.focus({ preventScroll: true }))
    }} />}
    {mapOpen && <WalkChart showPosition onClose={() => setMapOpen(false)} onPick={() => setMapOpen(false)} />}
    <div className="free-guide-position"><WaypointGuide /></div>
    <div className="free-walk-marker" aria-hidden="true">◇</div>
    <div className="free-walk-dock">
      {(site || blocked || !pinned) && <div className="free-walk-target">
        <p role="status">{blocked && 'Contorne o obstáculo. '}{site?.name ?? (!blocked && 'Aproxime-se de um lugar ou de uma lâmina.')}</p>
        {site && <WalkAction aria-label="Interagir" aria-keyshortcuts="F" activate={() => useFreeWalk.getState().interact()}>
          Interagir <kbd>F</kbd>
        </WalkAction>}
        {arrived && path && <WalkAction ref={examine} className="walk-examine" activate={() => setReading(path)}>{chosen ? 'Rever marco' : 'Examinar marco'}</WalkAction>}
      </div>}
      <div className="free-walk-pad" role="group" aria-label="Mover no santuário">
        <WalkAction className="walk-cruise" aria-pressed={cruising} aria-label="Passo contínuo"
          activate={() => useFreeWalk.getState().setCruising(!cruising)}>{cruising ? 'Parar' : 'Passo contínuo'}</WalkAction>
        {pad.map(({ direction, label, symbol }) => <button key={direction} data-move={direction}
          aria-label={label} onPointerDown={(event) => hold(event, direction)} onPointerUp={release}
          onPointerCancel={release} onLostPointerCapture={release}
          onClick={(event) => { if (event.detail === 0) step(direction) }}>{symbol}</button>)}
      </div>
      <p className="free-walk-help">WASD para andar. Mova o mouse ou use ←/→ para olhar. F para interagir. M abre o mapa. Clique no cenário para girar sem limite. Esc para sair.</p>
      <p className="free-walk-touch-help">Segure uma seta para andar. Arraste o cenário para olhar.</p>
    </div>
  </section>
}
