import { useEffect, useId, useRef, type CSSProperties } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER } from '../../data/constellations'
import { lensBearing } from '../../lib/skyDirections'
import { traceCount, useObservatory, type ConstellationId } from '../../store/useObservatory'
import './sky-tracing.css'

function SkyTrace({ id }: { id: ConstellationId }) {
  const count = useObservatory((state) => traceCount(state, id))
  const feedback = useObservatory((state) => state.traceFeedback)
  const { name, color, stars, clue } = CONSTELLATIONS[id]
  const titleId = useId()
  const clueId = useId()
  const memory = useRef<HTMLButtonElement>(null)
  const instructions = useRef<HTMLDivElement>(null)
  const complete = count === stars.length
  const choices = stars.map(({ name }, index) => ({ name, index })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  useEffect(() => {
    if (complete) memory.current?.focus({ preventScroll: true })
  }, [complete])

  useEffect(() => {
    const notes = instructions.current
    if (notes) notes.scrollTop = feedback ? notes.scrollHeight : 0
  }, [feedback])

  return <section className="sky-trace" data-trace-count={count} data-complete={complete}
    aria-labelledby={titleId} style={{ '--trace-gold': color } as CSSProperties}>
    <header className="sky-trace-header">
      <h2 id={titleId}>{name}</h2>
      <p aria-live="polite" aria-atomic="true">{count} de {stars.length} ligadas</p>
    </header>
    <progress value={count} max={stars.length} aria-hidden="true" className="sky-trace-progress" />
    {complete ? <div className="sky-trace-complete">
      <p>Constelação registrada.</p>
      <button ref={memory} className="sky-trace-memory" onClick={() => useObservatory.getState().open(id)}>
        Ler a memória <span aria-hidden="true">↗</span>
      </button>
    </div> : <div className="sky-trace-body">
      <div className="sky-trace-context" ref={instructions}>
        <p className="sky-trace-clue" id={clueId}>{clue}</p>
        <p className="sky-trace-feedback" role="status" aria-atomic="true">{feedback}</p>
      </div>
      <div className="sky-trace-controls">
        <div className="sky-trace-rail" role="group" aria-label="Ligar estrelas pelo nome" aria-describedby={clueId}>
          {choices.map(({ name, index }) => <button key={index} type="button" data-sky-star-index={index}
            aria-pressed={index < count} onClick={() => useObservatory.getState().traceStar(index)}>
            <span className="sky-trace-spark" aria-hidden="true" />{name}
          </button>)}
        </div>
        <div className="sky-trace-actions">
          <button type="button" disabled={count === 0} onClick={() => useObservatory.getState().rewindTrace(count - 1)}>Desfazer</button>
          <button type="button" disabled={count === 0} onClick={() => useObservatory.getState().rewindTrace(0)}>Recomeçar</button>
        </div>
      </div>
    </div>}
  </section>
}

export function SkyView({ id }: { id: ConstellationId }) {
  const completed = useObservatory((s) => s.completed)
  const starIndex = useObservatory((s) => s.starIndex)
  const inscription = useObservatory((s) => s.inscription)
  const tracing = useObservatory((s) => s.tracing)
  const { stars, name } = CONSTELLATIONS[id]
  const bearing = lensBearing(id)
  const visible = CONSTELLATION_ORDER.filter((key) => completed.includes(key))
  const finished = visible.length === CONSTELLATION_ORDER.length
  const back = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  useEffect(() => { back.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const selected = nav.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [id, inscription, tracing])

  function step(delta: number) {
    useObservatory.getState().focusStar((starIndex + delta + stars.length) % stars.length)
  }

  return <section className="sky-view" data-tracing={tracing} aria-label={tracing ? 'Traçar no céu em 3D' : 'Vista do céu em 3D'}>
    <button ref={back} className="sky-back" onClick={() => useObservatory.getState().open(id)}>Voltar à carta</button>
    <dl className="sky-bearing" aria-label="Orientação da lente">
      <div><dt>Azimute</dt><dd>{bearing.azimuth}°</dd></div>
      <div><dt>Altura</dt><dd>{bearing.altitude}°</dd></div>
    </dl>
    {tracing ? <SkyTrace key={id} id={id} /> : <div className="sky-legend">
      <p>Lente do observatório</p>
      <h2 aria-live="polite">{inscription ? 'LYANA' : name}</h2>
      {!inscription && <div className="sky-stars" role="group" aria-label="Inspecionar estrelas">
        <button onClick={() => step(-1)} aria-label="Estrela anterior">‹</button>
        <p aria-live="polite"><span>Estrela {starIndex + 1} de {stars.length}</span> {stars[starIndex].name}</p>
        <button onClick={() => step(1)} aria-label="Próxima estrela">›</button>
      </div>}
      {visible.length > 1 && <nav ref={nav} aria-label="Constelações visíveis">
        {visible.map((key) => <button key={key} aria-pressed={!inscription && id === key} onClick={() => useObservatory.getState().viewSky(key)}>{CONSTELLATIONS[key].shortName}</button>)}
        {finished && <button aria-pressed={inscription} onClick={() => useObservatory.getState().viewInscription()}>LYANA</button>}
      </nav>}
    </div>}
  </section>
}
