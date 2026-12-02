import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER } from '../../data/constellations'
import { useObservatory, type ConstellationId } from '../../store/useObservatory'
import { StarKeepsake } from './StarKeepsake'
import { playStarNote } from '../../lib/starNotes'
import './star-chart.css'

// Fixed coordinates keep faint background stars in place while the visitor
// draws. These are part of the plate illustration, not targets to select.
const dust = Array.from({ length: 88 }, (_, i) => ({
  x: ((i * 149 + i * i * 31 + 17) % 997) / 10,
  y: ((i * 199 + i * i * 47 + 71) % 839) / 10,
  r: i % 9 === 0 ? .25 : .12,
}))

function Plate({ chapter, count, onStar }: {
  chapter: ConstellationId
  count: number
  onStar: (index: number) => void
}) {
  const { stars, name } = CONSTELLATIONS[chapter]
  const points = stars.slice(0, count).map(({ x, y }) => x + ',' + y * .85).join(' ')
  return <div className="star-plate" role="group" aria-label={'Estrelas de ' + name} aria-describedby="star-chart-clue">
    <svg viewBox="0 0 100 85" preserveAspectRatio="none" aria-hidden="true">
      <g className="star-graticule">
        <ellipse cx="50" cy="42.5" rx="64" ry="35" transform="rotate(-27 50 42.5)" />
        <ellipse cx="50" cy="42.5" rx="64" ry="46" transform="rotate(-27 50 42.5)" />
        <ellipse cx="50" cy="42.5" rx="21" ry="62" transform="rotate(36 50 42.5)" />
        <circle cx="50" cy="42.5" r="38" /><circle cx="50" cy="42.5" r="39.1" strokeDasharray=".2 1.7"/>
        <path d="M50 2v6m0 69v6M3 42.5h5m84 0h5" />
      </g>
      <g fill="#c4ded7">{dust.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r}/>)}</g>
      <polyline points={points} className="star-segments" />
    </svg>
    {stars.map((star, i) => <button key={star.name} type="button"
      className="star-target" data-star-index={i}
      data-lit={i < count} aria-label={star.name} aria-pressed={i < count}
      style={{ left: star.x + '%', top: star.y + '%' }}
      onClick={() => onStar(i)}>
      <span className="star-light" aria-hidden="true" /><span className="star-label">{star.name}</span>
      {i === count - 1 && <span className="star-ripple" aria-hidden="true"/>}
    </button>)}
  </div>
}

function ChartReading({ chapter, count, setCount, finished, next }: {
  chapter: ConstellationId
  count: number
  setCount: (n: number) => void
  finished: boolean
  next?: ConstellationId
}) {
  const chart = CONSTELLATIONS[chapter]
  const complete = useObservatory((s) => s.complete)
  const sceneReady = useObservatory((s) => s.sceneReady)
  const [message, setMessage] = useState('')
  const revealHeading = useRef<HTMLHeadingElement>(null)
  const justTraced = useRef(false)
  const total = chart.stars.length
  const revealed = count === total

  useEffect(() => {
    if (revealed && justTraced.current) {
      justTraced.current = false
      revealHeading.current?.focus()
    }
  }, [revealed])

  function pick(index: number) {
    if (revealed || index < count) return
    if (index !== count) {
      setMessage('Procure a estrela ' + chart.stars[count].name + ' antes de ligar ' + chart.stars[index].name + '.')
      return
    }
    setMessage('')
    playStarNote(chapter, index)
    if (count + 1 === total) {
      justTraced.current = true
      complete(chapter)
    }
    setCount(count + 1)
  }

  function redraw(n: number) {
    setMessage('')
    setCount(n)
  }

  return <section className="star-reading" data-trace-length={count}
    style={{ '--star-color': chart.color } as CSSProperties} aria-label={chart.name}>
    <div className="star-instrument">
      <header className="star-caption">
        <h3>{chart.name}</h3><span aria-live="polite" aria-atomic="true">{count} de {total} ligadas</span>
      </header>
      <p id="star-chart-clue" className="star-chart-clue">{chart.clue}</p>
      <Plate chapter={chapter} count={count} onStar={pick}/>
      <p className="star-hint" role="status">{message}</p>
      <div className="star-tools">
        {revealed ? <button onClick={() => redraw(0)}>Traçar novamente</button> : <>
          <button disabled={count === 0} onClick={() => redraw(count - 1)}>Desfazer</button>
          <button disabled={count === 0} onClick={() => redraw(0)}>Recomeçar</button>
        </>}
      </div>
    </div>
    <div className="star-folio">
      <p className="star-source">{chart.source}</p>
      <blockquote>{chart.reading}</blockquote>
      {!revealed && <figure className="star-sketch">
        <svg viewBox="0 0 100 85" aria-hidden="true">
          <circle cx="50" cy="42.5" r="36" fill="none" stroke="#aa9271" strokeWidth=".25" strokeDasharray=".8 1.8" />
          <polyline points={chart.stars.map((s) => s.x + ',' + s.y * .85).join(' ')}
            fill="none" stroke="#77613f" strokeWidth=".69" strokeLinecap="round" strokeLinejoin="round" />
          {chart.stars.map((s) => <circle key={s.name} cx={s.x} cy={s.y * .85} r="1.5" fill="#6e5738" />)}
        </svg>
        <figcaption>Esboço da constelação no caderno</figcaption>
      </figure>}
      {revealed && <section className="star-discovery">
        <h4 ref={revealHeading} tabIndex={-1}>{chart.discovery}</h4>
        {chart.story.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {finished && <div className="star-coda">
          <h5>Na última folha</h5>
          <p>No verso das três cartas cabe o nome de quem fez o turno. Esta noite Lia assina. Antes de descer, cobre a lente com a mesma toalha torta que Tsumugi lhe emprestou para a mesa.</p>
          <StarKeepsake />
        </div>}
        {sceneReady && <button className="star-sky-action" onClick={() => useObservatory.getState().viewSky(chapter)}>Ver no céu 3D</button>}
        {next && <button className="star-next" onClick={() => useObservatory.getState().choose(next)}>Abrir {CONSTELLATIONS[next].name.toLocaleLowerCase('pt-BR')}</button>}
      </section>}
    </div>
  </section>
}

export function StarChart() {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useObservatory((s) => s.close)
  const chapter = useObservatory((s) => s.chapter)
  const completed = useObservatory((s) => s.completed)
  const [traces, setTraces] = useState<Partial<Record<ConstellationId, number>>>({})
  const count = traces[chapter] ?? (completed.includes(chapter) ? CONSTELLATIONS[chapter].stars.length : 0)
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element?.showModal()
    return () => {
      element?.close()
      if (trigger?.isConnected && !trigger.closest('[inert]')) trigger.focus({ preventScroll: true })
    }
  }, [])

  return <dialog ref={dialog} className="star-chart" aria-labelledby="observatory-title"
    onCancel={(event) => { event.preventDefault(); close() }}>
    <header className="star-heading">
      <div>
        <h2 id="observatory-title">Observatório</h2>
        <p>Ligue as estrelas na ordem da pista para ler as notas da vigília.</p>
      </div>
      <button className="star-close" aria-label="Fechar observatório" onClick={close}>×</button>
    </header>
    <div className="star-contents">
      <nav className="star-switcher" aria-label="Constelações">
        {CONSTELLATION_ORDER.map((id) => <button key={id}
          data-chart-id={id} aria-pressed={chapter === id}
          aria-label={CONSTELLATIONS[id].shortName + (completed.includes(id) ? ', registrada' : '')}
          onClick={() => useObservatory.getState().choose(id)}>
          <span aria-hidden="true">{completed.includes(id) ? '◆' : '◇'}</span>{CONSTELLATIONS[id].shortName}
        </button>)}
      </nav>
      <ChartReading key={chapter} chapter={chapter} count={count}
        setCount={(n) => setTraces((prev) => ({ ...prev, [chapter]: n }))}
        finished={completed.length === CONSTELLATION_ORDER.length}
        next={CONSTELLATION_ORDER.find((id) => id !== chapter && !completed.includes(id))}/>
    </div>
  </dialog>
}
