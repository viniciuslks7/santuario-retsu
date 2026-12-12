import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { ENCOUNTERS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { canMeet, discoveryCount, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { MAP_POSITIONS, markDescription, SITE_LABELS, type MapSite } from '../../lib/mapPosition'
import { AtlasMarks, type AtlasGuidance } from './AtlasMarks'
import type { StoryDestination } from './Gamebook'
import { useDialogues } from '../../store/useDialogues'
import { ENCOUNTER_DIALOGUES } from '../../data/encounterDialogues'
import { ECHO_ORDER } from '../../data/echoes'
import { useEchoes } from '../../store/useEchoes'
import type { LandmarkId } from '../../store/useShrineStore'
import type { TrailStop } from '../../data/trails'
import { JourneyPlan } from './JourneyPlan'
import { useWaypoint } from '../../store/useWaypoint'
import { nearestSite, pathBetween } from '../../data/pathStories'
import { usePathChoices } from '../../store/usePathChoices'
import { useFreeWalk, freeWalkPose } from '../../store/useFreeWalk'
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
const ReliefAtlas3D = lazy(() => import('./ReliefAtlas3D').then((module) => ({ default: module.ReliefAtlas3D })))

export function ExpeditionMap({ origin, initialRegion, currentEncounter, location, story, onEcho, onStory, onClose, onMeet, onSky, onField, onFortress, walkingAvailable }: {
  origin: TrailStop
  initialRegion: Region
  currentEncounter: EncounterId | null
  location?: string
  story: (StoryDestination & { label: string }) | null
  onEcho: (id: LandmarkId) => void
  onStory: (walk: boolean) => void
  onClose: () => void
  onMeet: (id: EncounterId, walk?: boolean) => void
  onSky: (walk?: boolean) => void
  onField: (site: ChapterSite) => void
  onFortress: () => void
  walkingAvailable: boolean
}) {
  const answers = useExpedition((s) => s.answers)
  const records = useDialogues((s) => s.records)
  const choices = usePathChoices(s => s.choices)
  const echoes = useEchoes((s) => s.solved)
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
  const waypoint = useWaypoint((s) => s.site)
  const [marking, setMarking] = useState(false)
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
  const objective: AtlasGuidance['objective'] = !story ? null
    : story.kind === 'meet' ? (story.id === 'chosen' && answers.chosen === 1 ? 'gate' : ENCOUNTERS[story.id].region)
    : story.kind === 'field' ? (story.id === 'chamber' ? 'observatory' : INVESTIGATIONS[story.id].region)
    : story.kind === 'lia' ? 'gate' : 'observatory'
  const unread = (id: EncounterId) => answers[id] === undefined ? 0
    : ENCOUNTER_DIALOGUES[id].filter((topic) => records[id]?.[topic.id] === undefined).length
  const pendingEcho = (id: Region) => answers.chosen === undefined ? undefined
    : ECHO_ORDER.find((site) => site === id && !echoes.includes(site))
  const pinOrigin = answers.chosen === undefined ? origin : nearestSite(freeWalkPose.x, freeWalkPose.z, fortressFound)
  const pendingMark = (id: MapSite) => {
    const path = pathBetween(walk ? origin : pinOrigin, id)
    return walkingAvailable && !locked.includes(id) && path !== undefined && choices[path] === undefined
  }
  const optional: (keyof typeof MAP_POSITIONS)[] = EXPEDITION_REGIONS
    .filter(({ id, encounters }) => !locked.includes(id) && (encounters.some(unread) || pendingEcho(id) || pendingMark(id)))
    .map(({ id }) => id)
  if (pendingMark('observatory')) optional.push('observatory')
  if (fortressFound && walkingAvailable && (!fortressFinished || pendingMark('fortress'))) optional.push('fortress')
  const canPin = (id: MapSite) => !locked.includes(id) && (id !== 'fortress' || fortressFound)
  const pinned = waypoint && canPin(waypoint) ? waypoint : null
  const guidance: AtlasGuidance = { objective, optional, waypoint: pinned }
  const regionEcho = pendingEcho(selected)
  function pickSite(id: MapSite) {
    if (marking) {
      if (!canPin(id)) return
      useWaypoint.getState().mark(id, pinOrigin)
      setMarking(false)
      if (id !== 'observatory' && id !== 'fortress') setSelected(id)
    } else if (id === 'observatory') { if (skyOpen) onSky(walk) }
    else if (id === 'fortress') onFortress()
    else setSelected(id)
  }
  function walkToMark() {
    if (!pinned) return
    if (answers.chosen !== undefined) {
      onClose()
      useFreeWalk.getState().start()
    } else if (pinned === 'observatory') onSky(true)
    else {
      const places = EXPEDITION_REGIONS.find((area) => area.id === pinned)?.encounters ?? []
      const meet = places.find((id) => canMeet(id, answers) && answers[id] === undefined) ?? places.find((id) => canMeet(id, answers))
      if (meet) onMeet(meet, true)
    }
  }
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
      <strong>{story ? 'História principal' : 'História concluída'}</strong>
      {story && <button onClick={() => onStory(walk)}>{story.label} <span aria-hidden="true">→</span></button>}
    </div>
    <div className="atlas-view-toggle" role="group" aria-label="Controles do mapa">
      {walkingAvailable && !reliefFailed && <><button aria-pressed={!relief} onClick={() => setRelief(false)}>Planta</button>
      <button aria-pressed={relief} onClick={() => setRelief(true)}>Relevo 3D</button></>}
      <button className="atlas-pin-mode" aria-pressed={marking} onClick={() => setMarking(!marking)}>{marking ? 'Cancelar' : '⚑ Marcar destino'}</button>
    </div>
    {reliefFailed && <p className="atlas-plan-fallback" role="status">O relevo 3D ficou indisponível. A planta continua aberta.</p>}
    <div className="atlas-layout">
      <div className="atlas-sheet">
      <div className="atlas-key" aria-label="Legenda do mapa">
        {marking ? <strong role="status">Toque no lugar que deseja marcar.</strong> : <>
        <span><AtlasMarks main optional={false} /> Próximo objetivo</span>
        <span><AtlasMarks main={false} optional /> Descoberta opcional</span></>}
      </div>
      <div className="atlas-terrain">
        {relief ? <Suspense fallback={<TerrainMap journey />}>
          <ReliefAtlas3D guidance={guidance} selected={selected} locked={locked} completed={completed} onFailure={fallBackToPlan}
            showFortress={fortressFound && walkingAvailable}
            onPick={pickSite} />
        </Suspense> : <>
        <JourneyPlan selected={selected} guidance={guidance} locked={locked} marking={marking}
          showFortress={fortressFound && walkingAvailable} fortressFinished={fortressFinished} onPick={pickSite} />
        </>}
      </div>
      </div>
      <section className="atlas-log" aria-label="Encontros da região">
      {pinned && <div className="waypoint-actions atlas-waypoint">
        <strong role="status">⚑ {SITE_LABELS[pinned]}</strong>
        {!walkingAvailable ? <span>Marca salva para a caminhada 3D.</span> : answers.chosen !== undefined || origin !== pinned
          ? <button onClick={walkToMark}>Caminhar até a marca</button>
          : <span>Você está nesta região.</span>}
        <button onClick={() => useWaypoint.getState().mark(null)}>Remover marca</button>
      </div>}
        <div>
          <h3>{region.name}</h3>
          {objective === selected && story && <button className="atlas-current-goal" onClick={() => onStory(walk)}><AtlasMarks main optional={false} /> {story.label} →</button>}
          <p>{available.length > 0 ? region.caption : selected === 'dune'
            ? 'Registre as nove lembranças para encontrar a Décima Irmã.'
            : selected === 'archive' ? 'Duas lembranças abrem o Arquivo.' : 'A sentinela dos Portões conhece o caminho.'}</p>
        </div>
        {relief && <label className="atlas-region-select">Região
          <select aria-label="Região no mapa" value={selected} onChange={(event) => {
            const region = EXPEDITION_REGIONS.find(({ id }) => id === event.target.value)
            if (region) pickSite(region.id)
          }}>
            {EXPEDITION_REGIONS.map(({ id, name }) => <option key={id} value={id}>{name}{markDescription(id, guidance) ? ' · ' + markDescription(id, guidance) : ''}</option>)}
          </select>
        </label>}
        {walkingAvailable && <label className="atlas-walk-mode">
          <input type="checkbox" checked={walk} onChange={(event) => setWalk(event.target.checked)} />
          Caminhar entre regiões
        </label>}
        {available.length > 0 && <ol>{available.map((id) => <li key={id}>
          <button data-meet={id} onClick={() => onMeet(id, walk)}>
            <span className="atlas-marker" aria-hidden="true">{answers[id] === undefined ? '◇' : '◆'}</span>
            <span>{ENCOUNTERS[id].name}<small>{id === currentEncounter && selected === initialRegion ? 'Você está aqui' : answers[id] !== undefined ? 'Lembrança registrada' : ENCOUNTERS[id].title}</small>
              {unread(id) > 0 && <small className="atlas-unread">+ {unread(id) === 1 ? '1 assunto por conversar' : unread(id) + ' assuntos por conversar'}</small>}</span>
          </button>
        </li>)}</ol>}
        {pendingMark(selected) && <p className="atlas-local-note">+ Há um marco por examinar na trilha que chega a esta região.</p>}
        {regionEcho && <button className="atlas-field" data-visit-echo={regionEcho} onClick={() => onEcho(regionEcho)}>
          <span aria-hidden="true">+</span><span>Investigar o eco deste lugar<small>Exploração livre</small></span>
        </button>}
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
        {pendingMark('observatory') && <p className="atlas-local-note">+ Há um marco na trilha até o Observatório.</p>}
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
