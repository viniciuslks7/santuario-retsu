import { useCallback, useEffect, useRef } from 'react'
import type { PointerEvent as PointerInput } from 'react'
import { useFreeWalk } from '../../store/useFreeWalk'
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

export function FreeWalkView() {
  const site = useFreeWalk((s) => s.target)
  const compass = useFreeWalk((s) => s.compass)
  const exitButton = useRef<HTMLButtonElement>(null)
  const keys = useRef(new Set<string>())
  const hands = useRef(new Map<number, Move>())
  const keyboardPulses = useRef(new Map<Move, number>())
  const cameraDrag = useRef<{ pointer: number; x: number; y: number }>(null)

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
    exitButton.current?.focus({ preventScroll: true })
    const down = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.toLowerCase()
      if (key === 'e') {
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
      keys.current.clear()
      hands.current.clear()
      for (const timeout of keyboardPulses.current.values()) clearTimeout(timeout)
      keyboardPulses.current.clear()
      cameraDrag.current = null
      sync()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', release)
    return () => {
      release()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', release)
    }
  }, [sync])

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

  function look(event: PointerInput<HTMLDivElement>) {
    const position = cameraDrag.current
    if (position?.pointer !== event.pointerId) return
    useFreeWalk.getState().face((event.clientX - position.x) * .0049, (position.y - event.clientY) * .0035)
    position.x = event.clientX
    position.y = event.clientY
  }

  return <section className="free-walk" aria-label="Caminhada livre pelo santuário">
    <div className="free-walk-look" aria-hidden="true" onPointerDown={(event) => {
      if (cameraDrag.current) return
      event.currentTarget.setPointerCapture(event.pointerId)
      cameraDrag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
    }} onPointerMove={look}
    onLostPointerCapture={(event) => { if (cameraDrag.current?.pointer === event.pointerId) cameraDrag.current = null }} />
    <header className="free-walk-heading">
      <button ref={exitButton} onClick={() => useFreeWalk.getState().close()}>Voltar à vista geral</button>
      <output aria-label="Direção" className="free-walk-compass">{compass}</output>
    </header>
    <div className="free-walk-marker" aria-hidden="true">◇</div>
    <div className="free-walk-dock">
      <div className="free-walk-target">
        <p role="status">{site?.name ?? 'Aproxime-se de um lugar ou de uma lâmina.'}</p>
        {site && <button aria-label="Interagir" onClick={() => useFreeWalk.getState().interact()}>
          Interagir <kbd>E</kbd>
        </button>}
      </div>
      <div className="free-walk-pad" role="group" aria-label="Mover no santuário">
        {pad.map(({ direction, label, symbol }) => <button key={direction} data-move={direction}
          aria-label={label} onPointerDown={(event) => hold(event, direction)} onPointerUp={release}
          onPointerCancel={release} onLostPointerCapture={release}
          onClick={(event) => { if (event.detail === 0) step(direction) }}>{symbol}</button>)}
      </div>
      <p className="free-walk-help">WASD para andar. Arraste ou use ←/→ para olhar.</p>
      <p className="free-walk-touch-help">Segure uma seta para andar. Arraste o cenário para olhar.</p>
    </div>
  </section>
}
