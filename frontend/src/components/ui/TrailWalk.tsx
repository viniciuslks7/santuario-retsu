import { PathChoice } from './PathChoice'
import { PATH_STORIES, pathBetween } from '../../data/pathStories'
import { usePathChoices } from '../../store/usePathChoices'
import { WaypointGuide } from './WaypointGuide'
import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { ENCOUNTERS } from '../../data/expedition'
import { playExpeditionCue } from '../../lib/expeditionAudio'
import { useTrail, type TrailLeg } from '../../store/useTrail'
import './trail-walk.css'

const movements = new Set(['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])

export function TrailWalk({ leg, arrive, cancel }: { leg: TrailLeg; arrive: () => void; cancel: () => void }) {
  const path = pathBetween(leg.from, leg.to)!
  const progress = useTrail((s) => s.progress)
  const savedMark = usePathChoices(s => s.choices[path] !== undefined)
  const examined = useTrail(s => s.examined)
  const reading = useTrail((s) => s.inspecting)
  const title = useRef<HTMLHeadingElement>(null)
  const note = useRef<HTMLHeadingElement>(null)
  const touchStarted = useRef(0)
  const arrowTimer = useRef(0)
  const goal = leg.destination.kind === 'meet' ? ENCOUNTERS[leg.destination.id].name : 'Observatório'
  const closeToMarker = progress >= 92

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    const pressed = new Set<string>()
    const sync = () => {
      const up = pressed.has('w') || pressed.has('arrowup')
      const down = pressed.has('s') || pressed.has('arrowdown')
      const left = pressed.has('a') || pressed.has('arrowleft')
      const right = pressed.has('d') || pressed.has('arrowright')
      useTrail.getState().hold(up === down ? 0 : up ? 1 : -1)
      useTrail.getState().turn(left === right ? 0 : left ? 1 : -1)
    }
    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (event.altKey || event.ctrlKey || event.metaKey ||
        event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement ||
        document.querySelector('dialog[open]')) return
      const trail = useTrail.getState()
      if (key === 'e' && !event.repeat && trail.progress >= 92 && !trail.inspecting) {
        event.preventDefault()
        trail.inspectMark()
        playExpeditionCue('dialogue')
        return
      }
      if (!movements.has(key) || trail.inspecting) return
      event.preventDefault()
      pressed.add(key)
      sync()
    }
    const keyUp = (event: KeyboardEvent) => {
      if (pressed.delete(event.key.toLowerCase())) sync()
    }
    const clear = () => { pressed.clear(); sync() }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', clear)
    document.addEventListener('visibilitychange', clear)
    document.addEventListener('freeze', clear)
    window.addEventListener('pagehide', clear)
    return () => {
      clear()
      window.clearTimeout(arrowTimer.current)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
      document.removeEventListener('freeze', clear)
      window.removeEventListener('pagehide', clear)
    }
  }, [])

  useEffect(() => { if (reading) note.current?.focus({ preventScroll: true }) }, [reading])

  function hold(event: ReactPointerEvent<HTMLButtonElement>, delta: 1 | -1) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    touchStarted.current = event.timeStamp
    useTrail.getState().hold(delta)
  }

  function stop(delta: 1 | -1, releasedAt?: number) {
    useTrail.getState().hold(0)
    if (releasedAt !== undefined && releasedAt - touchStarted.current < 180) useTrail.getState().step(delta * 1.3)
  }

  function turn(delta: 1 | -1) {
    window.clearTimeout(arrowTimer.current)
    useTrail.getState().turn(delta)
    arrowTimer.current = window.setTimeout(() => useTrail.getState().turn(0), 245)
  }

  return <section className="trail-stage" aria-labelledby="trail-title">
    <div className="trail-banner">
      <div><p>Caminho pelo deserto</p><h1 id="trail-title" ref={title} tabIndex={-1}>{goal}</h1></div>
      {!reading && <WaypointGuide destination={leg.to} />}
      <button onClick={cancel}>Voltar</button>
    </div>
    <div className="trail-dock" data-inspecting={reading}>
      {reading && <aside className="trail-note" aria-labelledby="trail-note-title">
        <h2 id="trail-note-title" ref={note} tabIndex={-1}>{PATH_STORIES[path].title}</h2>
        <PathChoice path={path} />
      </aside>}
      <div className="trail-status">
        <label htmlFor="trail-progress">{closeToMarker ? 'Você chegou' : 'Siga os marcos de bronze'}</label>
        <progress id="trail-progress" value={progress} max={100} />
        <p>Use W/S ou ↑/↓ para caminhar. Use A/D ou ←/→ para olhar.</p>
      </div>
      <div className="trail-controls" role="group" aria-label="Controles da trilha">
        <button disabled={reading} onClick={() => turn(1)} aria-label="Olhar à esquerda">‹</button>
        {([-1, 1] as const).map((direction) => <button key={direction}
          className={direction === 1 ? 'trail-forward' : ''}
          disabled={reading}
          onPointerDown={(event) => hold(event, direction)}
          onPointerUp={(event) => stop(direction, event.timeStamp)}
          onPointerCancel={() => stop(direction)}
          onLostPointerCapture={() => stop(direction)}
          onClick={(event) => { if (event.detail === 0) useTrail.getState().step(direction * 2) }}>
          {direction === 1 ? 'Avançar' : 'Recuar'}
        </button>)}
        <button disabled={reading} onClick={() => turn(-1)} aria-label="Olhar à direita">›</button>
      </div>
      <div className="trail-next">
        {closeToMarker && <button aria-expanded={reading} onClick={() => {
          if (reading) { useTrail.getState().hideMark(); return }
          useTrail.getState().inspectMark()
          playExpeditionCue('dialogue')
        }}>{reading ? 'Fechar anotação' : (savedMark || examined) ? 'Rever marco' : 'Examinar marco'}</button>}
        <button className="quest-primary" onClick={arrive}>{closeToMarker ? 'Continuar' : 'Ir direto'}</button>
      </div>
    </div>
  </section>
}
