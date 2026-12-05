import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { ENCOUNTERS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { canMeet, discoveryCount, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { MAP_POSITIONS, mapPosition } from '../../lib/mapPosition'
import { TerrainMap } from './TerrainMap'
import { CHAMBER_TITLE } from '../../data/cartographer'
import { INVESTIGATION_IDS, INVESTIGATIONS, type ChapterSite } from '../../data/investigations'
import { chamberRequirements, pendingWitnesses, useInvestigations } from '../../store/useInvestigations'
import { useObservatory } from '../../store/useObservatory'
import { useFortress } from '../../store/useFortress'
import { FORTRESS_NAME, FORTRESS_ROOMS } from '../../data/fortress'
import { CONSTELLATION_ORDER } from '../../data/constellations'
import './echo-atlas.css'

type Region = typeof EXPEDITION_REGIONS[number]['id']
const markers = { gate: '門', archive: '書', oasis: '水', dune: '◇' }
const labels = { gate: 'Portões', archive: 'Arquivo', oasis: 'Jardins', dune: 'Duna' }
const ReliefAtlas3D = lazy(() => import('./ReliefAtlas3D').then((module) => ({ default: module.ReliefAtlas3D })))

export function ExpeditionMap({ initialRegion, currentEncounter, location, storyLabel, onStory, onClose, onMeet, onSky, onField, onFortress, walkingAvailable }: {
  initialRegion: Region
  currentEncounter: EncounterId | null
  location?: string
  storyLabel?: string
  onStory: (walk: boolean) => void
  onClose: () => void
  onMeet: (id: EncounterId, walk?: boolean) => void
  onSky: (walk?: boolean) => void
  onField: (site: ChapterSite) => void
  onFortress: () => void
  walkingAvailable: boolean
}) {
  const answers = useExpedition((s) => s.answers)
  const discoveries = discoveryCount(answers)
  const skyOpen = observatoryUnlocked(answers)
  const field = useInvestigations((s) => s.active)
  const solved = useInvestigations((s) => s.solved)
  const verdict = useInvestigations((s) => s.verdict)
  const stars = useObservatory((s) => s.completed.length)
  const fortressFound = useFortress((s) => s.discovered)
  const fortressFinished = useFortress((s) => s.opened === FORTRESS_ROOMS.length)
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [selected, setSelected] = useState<Region>(initialRegion)
  const [walk, setWalk] = useState(false)
  const [relief, setRelief] = useState(false)
  const [reliefFailed, setReliefFailed] = useState(false)
  const region = EXPEDITION_REGIONS.find((item) => item.id === selected)!
  const available = region.encounters.filter((id) => canMeet(id, answers))
  const localTrials = INVESTIGATION_IDS.filter((id) => INVESTIGATIONS[id].region === selected)
  const goals = chamberRequirements(solved, answers, stars)
  const chamberOpen = goals.parts === 0 && goals.stars === 0 && !goals.chosen
  const locked = EXPEDITION_REGIONS.filter(({ encounters }) => !encounters.some((id) => canMeet(id, answers))).map(({ id }) => id as string)
  if (!skyOpen) locked.push('observatory')
  const completed = EXPEDITION_REGIONS.filter(({ id, encounters }) =>
    encounters.every((encounter) => answers[encounter] !== undefined) &&
    INVESTIGATION_IDS.filter((site) => INVESTIGATIONS[site].region === id).every((site) => solved.includes(site)),
  ).map(({ id }) => id as string)
  if (stars === CONSTELLATION_ORDER.length) completed.push('observatory')
  if (fortressFinished) completed.push('fortress')
  const fallBackToPlan = useCallback(() => {
    setRelief(false)
    setReliefFailed(true)
    closeButton.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const panel = dialog.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel?.showModal()
    return () => {
      panel?.close()
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])

  return <dialog className="echo-atlas expedition-map" ref={dialog} aria-labelledby="expedition-map-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header className="atlas-header">
      <div>
        <h2 id="expedition-map-title">Mapa da travessia</h2>
        <p>{location && <>{location} · </>}{discoveries} de 9 lembranças registradas</p>
      </div>
      <button className="atlas-close" ref={closeButton} aria-label="Fechar mapa" onClick={onClose}>×</button>
    </header>
    <div className="atlas-story">
      <strong>{storyLabel ? 'História principal' : 'História concluída'}</strong>
      {storyLabel && <button onClick={() => onStory(walk)}>{storyLabel} <span aria-hidden="true">→</span></button>}
    </div>
    {walkingAvailable && !reliefFailed && <div className="atlas-view-toggle" role="group" aria-label="Visualização do mapa">
      <button aria-pressed={!relief} onClick={() => setRelief(false)}>Planta</button>
      <button aria-pressed={relief} onClick={() => setRelief(true)}>Relevo 3D</button>
    </div>}
    {reliefFailed && <p className="atlas-plan-fallback" role="status">O relevo 3D ficou indisponível. A planta continua aberta.</p>}
    <div className="atlas-layout">
      <div className="atlas-terrain">
        {relief ? <Suspense fallback={<TerrainMap journey />}>
          <ReliefAtlas3D selected={selected} locked={locked} completed={completed} onFailure={fallBackToPlan}
            showFortress={fortressFound && walkingAvailable}
            onPick={(id) => {
              if (id === 'observatory') { if (skyOpen) onSky(walk) }
              else if (id === 'fortress') onFortress()
              else setSelected(id)
            }} />
        </Suspense> : <>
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
          aria-label="Observatório" aria-disabled={!skyOpen} onClick={() => { if (skyOpen) onSky(walk) }}>
          <b aria-hidden="true">✦</b><span>Observatório</span>
        </button>
        {fortressFound && walkingAvailable && <button className="atlas-pin atlas-fortress-pin"
          style={mapPosition(MAP_POSITIONS.fortress)} data-solved={fortressFinished}
          aria-label="Caminhar perto da Biblioteca do Fim" onClick={onFortress}>
          <b aria-hidden="true">門</b><span>{FORTRESS_NAME}</span>
        </button>}
        </>}
      </div>
      <section className="atlas-log" aria-label="Encontros da região">
        <div>
          <h3>{region.name}</h3>
          <p>{available.length > 0 ? region.caption : selected === 'dune'
            ? 'Registre as nove lembranças para encontrar a Décima Irmã.'
            : selected === 'archive' ? 'Duas lembranças abrem o Arquivo.' : 'A sentinela dos Portões conhece o caminho.'}</p>
        </div>
        {relief && <label className="atlas-region-select">Região
          <select aria-label="Região no mapa" value={selected} onChange={(event) => {
            const region = EXPEDITION_REGIONS.find(({ id }) => id === event.target.value)
            if (region) setSelected(region.id)
          }}>
            {EXPEDITION_REGIONS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>}
        {walkingAvailable && <label className="atlas-walk-mode">
          <input type="checkbox" checked={walk} onChange={(event) => setWalk(event.target.checked)} />
          Caminhar entre regiões
        </label>}
        {available.length > 0 && <ol>{available.map((id) => <li key={id}>
          <button data-meet={id} onClick={() => onMeet(id, walk)}>
            <span className="atlas-marker" aria-hidden="true">{answers[id] === undefined ? '◇' : '◆'}</span>
            <span>{ENCOUNTERS[id].name}<small>{id === currentEncounter && selected === initialRegion ? 'Você está aqui' : answers[id] !== undefined ? 'Lembrança registrada' : ENCOUNTERS[id].title}</small></span>
          </button>
        </li>)}</ol>}
        {localTrials.map((id) => {
          const trial = INVESTIGATIONS[id]
          const pending = pendingWitnesses(id, answers)
          return <button key={id} className="atlas-field" data-field={id}
            disabled={pending.length > 0} onClick={() => onField(id)}>
            <span aria-hidden="true">{solved.includes(id) ? '◆' : '◇'}</span>
            <span>{trial.title}<small>{pending.length > 0
              ? 'Converse com ' + pending.map((witness) => ENCOUNTERS[witness].name.split(' ')[0]).join(' e ')
              : field === id ? 'Você está aqui' : solved.includes(id) ? 'Peça recuperada' : 'Investigar o mecanismo'}</small></span>
          </button>
        })}
        {selected === 'dune' && fortressFound && walkingAvailable && <button className="atlas-field" onClick={onFortress}>
          <span aria-hidden="true">{fortressFinished ? '◆' : '◇'}</span>
          <span>{FORTRESS_NAME}<small>Exploração opcional · Caminhar até a passagem</small></span>
        </button>}
        <button className="quest-map-sky" disabled={!skyOpen} onClick={() => onSky(walk)}>
          {skyOpen ? '✦  Subir ao Observatório' : 'Observatório · ' + discoveries + '/3 lembranças'}
        </button>
        {solved.length > 0 && <button className="atlas-field" data-field="chamber" disabled={!chamberOpen} onClick={() => onField('chamber')}>
          <span aria-hidden="true">{verdict ? '◆' : '◇'}</span>
          <span>{CHAMBER_TITLE}<small>{chamberOpen ? verdict ? 'Mapa guardado na caderneta' : 'Entrada liberada' :
            [goals.parts > 0 && goals.parts + ' peças restantes',
              goals.stars > 0 && goals.stars + ' constelações restantes',
              goals.chosen && 'Encontre Chosen'].filter(Boolean).join(' · ')}</small></span>
        </button>}
      </section>
    </div>
  </dialog>
}
