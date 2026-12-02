import { useEffect, useRef } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER } from '../../data/constellations'
import { lensBearing } from '../../lib/skyDirections'
import { useObservatory, type ConstellationId } from '../../store/useObservatory'

export function SkyView({ id }: { id: ConstellationId }) {
  const completed = useObservatory((s) => s.completed)
  const starIndex = useObservatory((s) => s.starIndex)
  const { stars, name } = CONSTELLATIONS[id]
  const bearing = lensBearing(id)
  const visible = CONSTELLATION_ORDER.filter((key) => completed.includes(key))
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => { back.current?.focus({ preventScroll: true }) }, [])

  function step(delta: number) {
    useObservatory.getState().focusStar((starIndex + delta + stars.length) % stars.length)
  }

  return <section className="sky-view" aria-label="Vista do céu em 3D">
    <button ref={back} className="sky-back" onClick={() => useObservatory.getState().open(id)}>Voltar à carta</button>
    <dl className="sky-bearing" aria-label="Orientação da lente">
      <div><dt>Azimute</dt><dd>{bearing.azimuth}°</dd></div>
      <div><dt>Altura</dt><dd>{bearing.altitude}°</dd></div>
    </dl>
    <div className="sky-legend">
      <p>Lente do observatório</p>
      <h2 aria-live="polite">{name}</h2>
      <div className="sky-stars" role="group" aria-label="Inspecionar estrelas">
        <button onClick={() => step(-1)} aria-label="Estrela anterior">‹</button>
        <p aria-live="polite"><span>Estrela {starIndex + 1} de {stars.length}</span> {stars[starIndex].name}</p>
        <button onClick={() => step(1)} aria-label="Próxima estrela">›</button>
      </div>
      {visible.length > 1 && <nav aria-label="Constelações visíveis">
        {visible.map((key) => <button key={key} aria-pressed={id === key} onClick={() => useObservatory.getState().viewSky(key)}>{CONSTELLATIONS[key].shortName}</button>)}
      </nav>}
    </div>
  </section>
}
