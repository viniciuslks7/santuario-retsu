import { useEffect, useRef } from 'react'
import type { FortressRoom } from '../scene/fortress/fortressViews'
import { FORTRESS_NAME, FORTRESS_ROOMS, FORTRESS_STORY, SOLEIRA_LETTER } from '../../data/fortress'
import { isSoundEnabled } from '../../lib/audioContext'
import { playRoomAmbience } from '../../lib/expeditionAudio'
import { setWindEnabled } from '../../lib/windAudio'
import { useFortress } from '../../store/useFortress'
import { returnFromFortress } from '../../store/useFreeWalk'
import { useObservatory } from '../../store/useObservatory'
import { NarrationButton } from './NarrationButton'
import './fortress-chapter.css'

export function FortressChapter({ room }: { room: FortressRoom }) {
  const opened = useFortress((s) => s.opened)
  const activate = useFortress((s) => s.activate)
  const go = useFortress((s) => s.go)
  const sceneReady = useObservatory((s) => s.sceneReady)
  const heading = useRef<HTMLHeadingElement>(null)
  const index = FORTRESS_ROOMS.indexOf(room)
  const story = FORTRESS_STORY[room]
  const activated = opened > index
  const next = FORTRESS_ROOMS[index + 1]
  const copy = activated ? story.discovery : story.detail
  const finished = room === 'heart' && activated

  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [room])

  useEffect(() => {
    if (!window.AudioContext) return
    setWindEnabled(false)
    return () => setWindEnabled(isSoundEnabled() && !document.hidden)
  }, [])

  useEffect(() => {
    let stop: ReturnType<typeof playRoomAmbience>
    const sync = () => {
      stop?.()
      stop = document.hidden ? undefined : playRoomAmbience(room)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      stop?.()
    }
  }, [room])

  useEffect(() => {
    const interact = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.code !== 'KeyF' || event.repeat || event.metaKey || event.ctrlKey || event.altKey || activated) return
      event.preventDefault()
      activate()
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [activate, activated])

  return <section className="fortress-chapter" aria-labelledby="fortress-title" data-room={room} data-activated={activated}>
    <div className="fortress-arrival" key={room} aria-hidden="true" />
    <header className="fortress-heading">
      <div>
        <p>{FORTRESS_NAME}</p>
        <h1 id="fortress-title" tabIndex={-1} ref={heading}>{story.title}</h1>
        {!sceneReady && <p className="fortress-format" role="status">Cenário ilustrado</p>}
      </div>
      {!finished && <button className="fortress-exit" onClick={returnFromFortress} aria-keyshortcuts="Escape">
        <span aria-hidden="true">↖</span> {sceneReady ? 'Voltar à caminhada' : 'Voltar à travessia'}
      </button>}
    </header>
    <div className="fortress-notes">
      <nav className="fortress-rooms" aria-label="Cômodos da Biblioteca">
        {FORTRESS_ROOMS.map((id, position) => <button type="button" key={id} aria-current={id === room ? 'location' : undefined}
          disabled={position > opened} onClick={() => go(id)}>{FORTRESS_STORY[id].title}</button>)}
      </nav>
      <div className="fortress-copy" aria-live="polite" tabIndex={finished ? 0 : undefined}>
        <p>{copy}</p>
        {finished && <blockquote>
          <strong>{SOLEIRA_LETTER.title}</strong>
          <p>{SOLEIRA_LETTER.quote}</p>
          <cite>– {SOLEIRA_LETTER.signature}</cite>
        </blockquote>}
      </div>
      <div className="fortress-actions">
        <NarrationButton key={copy} text={finished ? copy + ' ' + SOLEIRA_LETTER.quote : copy} pace={.88} />
        <button className="fortress-action" key={room}
          aria-keyshortcuts={finished ? 'Escape' : activated ? undefined : 'F'}
          onClick={!activated ? activate : next ? () => go(next) : returnFromFortress}>
          {!activated ? story.action : 'ahead' in story ? story.ahead : sceneReady ? 'Voltar à caminhada' : 'Voltar à travessia'}
          {!activated && <kbd aria-hidden="true">F</kbd>}
          {activated && <span aria-hidden="true">{next ? '→' : '↖'}</span>}
        </button>
      </div>
    </div>
  </section>
}
