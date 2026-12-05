import { useEffect, useRef, useState } from 'react'
import { ENCOUNTERS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { canMeet, discoveryCount, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { MAP_POSITIONS, mapPosition } from '../../lib/mapPosition'
import { TerrainMap } from './TerrainMap'
import './echo-atlas.css'

type Region = typeof EXPEDITION_REGIONS[number]['id']
const markers = { gate: '門', archive: '書', oasis: '水', dune: '◇' }
const labels = { gate: 'Portões', archive: 'Arquivo', oasis: 'Jardins', dune: 'Duna' }

export function ExpeditionMap({ onClose, onMeet, onSky }: {
  onClose: () => void
  onMeet: (id: EncounterId) => void
  onSky: () => void
}) {
  const active = useExpedition((s) => s.active)
  const answers = useExpedition((s) => s.answers)
  const discoveries = discoveryCount(answers)
  const skyOpen = observatoryUnlocked(answers)
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<Region>(active ? ENCOUNTERS[active].region : 'gate')
  const region = EXPEDITION_REGIONS.find((item) => item.id === selected)!
  const available = region.encounters.filter((id) => canMeet(id, answers))

  useEffect(() => {
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [])

  return <dialog className="echo-atlas expedition-map" ref={dialog} aria-labelledby="expedition-map-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header className="atlas-header">
      <div>
        <h2 id="expedition-map-title">Mapa da travessia</h2>
        <p>{discoveries} de 9 lembranças registradas</p>
      </div>
      <button className="atlas-close" aria-label="Fechar mapa" onClick={onClose}>×</button>
    </header>
    <div className="atlas-layout">
      <div className="atlas-terrain">
        <TerrainMap journey />
        <span className="atlas-north" aria-hidden="true">N<i /></span>
        {EXPEDITION_REGIONS.map(({ id, name, encounters }) => <button
          key={id} className="atlas-pin" style={mapPosition(MAP_POSITIONS[id])}
          aria-pressed={selected === id} aria-label={name}
          data-locked={!encounters.some((encounter) => canMeet(encounter, answers))}
          onClick={() => setSelected(id)}
        >
          <b aria-hidden="true">{markers[id]}</b><span>{labels[id]}</span>
        </button>)}
        <button className="atlas-pin expedition-sky-pin" style={mapPosition(MAP_POSITIONS.observatory)}
          aria-label="Observatório" aria-disabled={!skyOpen} onClick={() => { if (skyOpen) onSky() }}>
          <b aria-hidden="true">✦</b><span>Observatório</span>
        </button>
      </div>
      <section className="atlas-log" aria-label="Encontros da região">
        <div>
          <h3>{region.name}</h3>
          <p>{available.length > 0 ? region.caption : selected === 'dune'
            ? 'Registre as nove lembranças para encontrar a Décima Irmã.'
            : selected === 'archive' ? 'Duas lembranças abrem o Arquivo.' : 'A sentinela dos Portões conhece o caminho.'}</p>
        </div>
        {available.length > 0 && <ol>{available.map((id) => <li key={id}>
          <button data-meet={id} onClick={() => onMeet(id)}>
            <span className="atlas-marker" aria-hidden="true">{answers[id] === undefined ? '◇' : '◆'}</span>
            <span>{ENCOUNTERS[id].name}<small>{id === active ? 'Você está aqui' : answers[id] !== undefined ? 'Lembrança registrada' : ENCOUNTERS[id].title}</small></span>
          </button>
        </li>)}</ol>}
        <button className="quest-map-sky" disabled={!skyOpen} onClick={onSky}>
          {skyOpen ? '✦  Subir ao Observatório' : 'Observatório · ' + discoveries + '/3 lembranças'}
        </button>
      </section>
    </div>
  </dialog>
}
