import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ENCOUNTERS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { CHAMBER_TITLE } from '../../data/cartographer'
import { INVESTIGATION_IDS, INVESTIGATIONS, type ChapterSite } from '../../data/investigations'
import { CONSTELLATION_ORDER } from '../../data/constellations'
import type { PathId } from '../../data/pathStories'
import type { TrailDestination } from '../../data/trails'
import { siblings } from '../../data/catalog'
import { AnimatedPortrait } from './AnimatedPortrait'
import { useSoundEnabled, setSoundEnabled } from '../../lib/audioContext'
import { setWindEnabled } from '../../lib/windAudio'
import { playStarNote } from '../../lib/starNotes'
import { playRoomAmbience } from '../../lib/expeditionAudio'
import { startTheme, stopTheme } from '../../lib/themeMusic'
import type { ConstellationId } from '../../store/useObservatory'
import { useObservatory } from '../../store/useObservatory'
import { canMeet, discoveryCount, nextEncounter, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useShrineStore } from '../../store/useShrineStore'
import { chamberRequirements, pendingWitnesses, useInvestigations } from '../../store/useInvestigations'
import { useTrail } from '../../store/useTrail'
import { useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useScenery } from '../../store/useScenery'
import { readCheckpoint, clearCheckpoint } from '../../lib/walkCheckpoint'
import { useWaypoint } from '../../store/useWaypoint'
import { useFreeWalk } from '../../store/useFreeWalk'
import { LIA_EPILOGUE_TITLE } from '../../data/liaEpilogue'
import { TrailWalk } from './TrailWalk'
import { NarrationButton } from './NarrationButton'

const ExpeditionMap = lazy(() => import('./ExpeditionMap').then((m) => ({ default: m.ExpeditionMap })))
const EncounterConversation = lazy(() => import('./EncounterConversation').then((m) => ({ default: m.EncounterConversation })))
const InvestigationChapter = lazy(() => import('./InvestigationChapter').then((m) => ({ default: m.InvestigationChapter })))
const ExpeditionNotebook = lazy(() => import('./ExpeditionNotebook').then((m) => ({ default: m.ExpeditionNotebook })))
const ExpeditionSaves = lazy(() => import('./ExpeditionSaves').then((m) => ({ default: m.ExpeditionSaves })))
const LiaChapter = lazy(() => import('./LiaChapter').then((m) => ({ default: m.LiaChapter })))

export type StoryDestination = TrailDestination | { kind: 'field'; id: ChapterSite } | { kind: 'lia' }

const character = Object.fromEntries(siblings.map((sibling) => [sibling.id, sibling]))

function Portrait({ id, studying, animate }: { id: EncounterId; studying: boolean; animate: boolean }) {
  const info = character[id]
  return <figure className="quest-portrait" data-character={id} data-studying={studying}>
    <AnimatedPortrait id={id} alt={'Retrato de ' + info.name} active={animate && !studying} />
    <figcaption>{info.weapon.name}<span>{info.weapon.type}</span></figcaption>
  </figure>
}

function WeaponStudy({ encounter }: { encounter: EncounterId }) {
  const info = character[encounter]
  const close = useExpedition((s) => s.weaponClose)
  return <section className="quest-weapon-view" aria-label={'Inspeção de ' + info.weapon.name}>
    <h3>{info.weapon.name}</h3>
    <p className="quest-speech">{info.weapon.description}</p>
    <p className="weapon-study-hint">Arraste o cenário para girar ou inclinar a arma.</p>
    <div className="quest-choices" aria-label="Controles da arma">
      <button onClick={() => useExpedition.getState().turnWeapon()}>Girar arma</button>
      <button aria-pressed={close} onClick={() => useExpedition.getState().toggleWeaponClose()}>{close ? 'Afastar' : 'Aproximar'}</button>
      <button className="quest-primary" onClick={() => useExpedition.getState().study(false)}>Voltar ao encontro</button>
    </div>
  </section>
}

export function Gamebook({ skyDestination, obscured, onJournal, onReading }: {
  skyDestination?: ConstellationId
  obscured: boolean
  onJournal: () => void
  onReading: (reading: boolean) => void
}) {
  const { started, active, answers, studying, overlook, start, meet, answer, study, enterFree, visitObservatory } =
    useExpedition(useShallow(({ started, active, answers, studying, overlook, start, meet, answer, study, enterFree, visitObservatory }) =>
      ({ started, active, answers, studying, overlook, start, meet, answer, study, enterFree, visitObservatory })))
  const { reducedMotion, setReducedMotion, largeText, setLargeText, quality, setQuality } = useExperienceSettings()
  const [map, setMap] = useState(false)
  const [notebook, setNotebook] = useState(false)
  const [saves, setSaves] = useState(false)
  const [sidepathsOpen, setSidepathsOpen] = useState(false)
  const sidepathsButton = useRef<HTMLButtonElement>(null)
  const [conversation, setConversation] = useState<{ id: EncounterId; path?: PathId } | null>(null)
  const sound = useSoundEnabled()
  const [settings, setSettings] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)
  const [checkpoint] = useState(readCheckpoint)
  const sceneReady = useObservatory((s) => s.sceneReady)
  const resumable = sceneReady && checkpoint && (checkpoint.kind === 'free' ? answers.chosen !== undefined : checkpoint.destination.kind === 'meet' ? canMeet(checkpoint.destination.id, answers) : observatoryUnlocked(answers))
  const chartsOpen = useObservatory((s) => s.active || s.viewing !== null)
  const stars = useObservatory((s) => s.completed.length)
  const fieldSite = useInvestigations((s) => s.active)
  const verdict = useInvestigations((s) => s.verdict)
  const solved = useInvestigations((s) => s.solved)
  const leg = useTrail((s) => s.leg)
  const liaActive = useLiaEpilogue((s) => s.active)
  const storyFinished = useLiaEpilogue((s) => s.finished)
  const count = discoveryCount(answers)
  const skyOpen = observatoryUnlocked(answers)
  const display = started && active ? active : null
  const entry = display && ENCOUNTERS[display]
  const field = display ? fieldSite : null
  const epilogue = display && liaActive ? verdict : null
  const answerIndex = display ? answers[display] : undefined
  const response = entry && answerIndex !== undefined ? entry.choices[answerIndex] : null
  const next = display && answerIndex !== undefined ? nextEncounter(display, answerIndex, answers) : undefined
  const finale = display === 'chosen' && Boolean(response)
  const setting = finale && answerIndex === 1 ? 'gate' : entry && entry.region
  const region = EXPEDITION_REGIONS.find(({ id }) => id === setting)
  const trailRegion = leg?.to === 'observatory' ? 'Trilha do Observatório' : EXPEDITION_REGIONS.find((r) => r.id === leg?.to)?.name
  const localTrial = INVESTIGATION_IDS.find((id) => INVESTIGATIONS[id].region === setting)
  const readyForTrial = localTrial && response && !pendingWitnesses(localTrial, answers).length && !solved.includes(localTrial)
  const requirements = chamberRequirements(solved, answers, stars)
  const chamberOpen = !requirements.chosen && requirements.parts === 0 && stars === CONSTELLATION_ORDER.length
  const finalChapter = finale || (answers.chosen !== undefined && Boolean(field || overlook || epilogue))
  const nextInvestigation = finalChapter ? INVESTIGATION_IDS.find((id) => !solved.includes(id)) : undefined
  const talking = display !== null && conversation?.id === display
  const animatePortrait = visible && !reducedMotion && !obscured && !map && !notebook && !saves && !settings
  const sceneTitle = useRef<HTMLHeadingElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  const platformTitle = useRef<HTMLHeadingElement>(null)
  const speech = useRef<HTMLParagraphElement>(null)
  const mostRecentChoice = useRef(false)
  const script = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (field || talking || leg || epilogue) return
    if (overlook) platformTitle.current?.focus({ preventScroll: true })
    else if (display) sceneTitle.current?.focus({ preventScroll: true })
    if (script.current) script.current.scrollTop = 0
  }, [display, overlook, field, talking, leg, epilogue])

  useEffect(() => {
    if (mostRecentChoice.current && response) {
      speech.current?.focus({ preventScroll: true })
      if (script.current) script.current.scrollTop = 0
      mostRecentChoice.current = false
    }
  }, [response])

  useEffect(() => {
    const changeVisibility = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', changeVisibility)
    return () => document.removeEventListener('visibilitychange', changeVisibility)
  }, [])

  useEffect(() => {
    onReading(map || notebook || saves)
    return () => onReading(false)
  }, [map, notebook, saves, onReading])

  useEffect(() => {
    if (!window.AudioContext) return
    setWindEnabled(sound && visible && !field && !epilogue)
    if (!sound || !visible || chartsOpen || leg) return
    if (field || epilogue) return playRoomAmbience(field ?? 'belfry')
    if (display) {
      startTheme(display)
      return stopTheme
    }
  }, [field, display, sound, visible, chartsOpen, leg, epilogue])

  const trailOrigin = overlook ? 'observatory' : field && field !== 'chamber' ? INVESTIGATIONS[field].region : setting
  function beginWalk(destination: TrailDestination) {
    if (!sceneReady || !trailOrigin || !useTrail.getState().begin(trailOrigin, destination)) return false
    setMap(false)
    setNotebook(false)
    setConversation(null)
    useInvestigations.getState().leave()
    useLiaEpilogue.getState().leave()
    visitObservatory(false)
    return true
  }

  function travel(id: EncounterId, walk = false) {
    setSidepathsOpen(false)
    setSettings(false)
    if (walk && beginWalk({ kind: 'meet', id })) return
    setMap(false)
    setNotebook(false)
    useTrail.getState().leave()
    useLiaEpilogue.getState().leave()
    setConversation(null)
    useInvestigations.getState().leave()
    meet(id)
    if (id === display) sceneTitle.current?.focus()
  }

  function openSky() {
    if (!skyOpen) return
    setMap(false)
    setSettings(false)
    study(false)
    useObservatory.getState().open(skyDestination)
  }

  function headToSky(walk = false) {
    setSettings(false)
    if (walk && beginWalk({ kind: 'observatory' })) return
    setMap(false)
    setConversation(null)
    useInvestigations.getState().leave()
    useTrail.getState().leave()
    useLiaEpilogue.getState().leave()
    visitObservatory(true)
  }

  function visitField(site: ChapterSite) {
    if (!useInvestigations.getState().open(site)) return
    setMap(false)
    setConversation(null)
    setSettings(false)
    visitObservatory(false)
    useLiaEpilogue.getState().leave()
  }

  function arrive() {
    if (!leg) return
    if (leg.destination.kind === 'meet') travel(leg.destination.id)
    else headToSky()
  }

  function pick(index: number) {
    mostRecentChoice.current = true
    answer(index)
    playStarNote('heron', index + 2)
  }

  function toggleSound() {
    setSoundEnabled(!sound)
  }

  function openSaves(button: HTMLButtonElement) {
    button.focus({ preventScroll: true })
    setSaves(true)
  }

  function beginEpilogue() {
    if (!useLiaEpilogue.getState().begin()) return
    useInvestigations.getState().leave()
    visitObservatory(false)
    setSettings(false)
  }

  function openScenery() {
    const title = epilogue ? LIA_EPILOGUE_TITLE
      : field === 'chamber' ? CHAMBER_TITLE
      : field ? INVESTIGATIONS[field].title
      : overlook ? 'Observatório' : region?.name ?? 'Santuário do Deserto'
    setSettings(false)
    useScenery.getState().show(title)
  }

  function getStoryStep(): (StoryDestination & { label: string }) | null {
    if (!display || !entry || storyFinished) return null
    if (!response) return { kind: 'meet', id: display, label: 'Responder a ' + entry.name.split(' ')[0] }
    if (next) return { kind: 'meet', id: next, label: 'Seguir até ' + ENCOUNTERS[next].name.split(' ')[0] }
    if (!finalChapter) return { kind: 'meet', id: 'chosen', label: 'Retomar a travessia com Chosen' }
    if (nextInvestigation) return { kind: 'field', id: nextInvestigation, label: 'Investigar ' + INVESTIGATIONS[nextInvestigation].title }
    if (requirements.stars > 0) return { kind: 'observatory', label: overlook ? 'Abrir a carta celeste' : 'Ir ao Observatório' }
    if (!verdict) return { kind: 'field', id: 'chamber', label: 'Entrar na Câmara da Cartógrafa' }
    return { kind: 'lia', label: 'Seguir os passos de Lia' }
  }

  const storyStep = getStoryStep()

  function followStory(walk = false) {
    setMap(false)
    switch (storyStep?.kind) {
      case 'meet':
        travel(storyStep.id, walk)
        break
      case 'field':
        if (storyStep.id !== field) visitField(storyStep.id)
        break
      case 'observatory':
        if (overlook) openSky()
        else headToSky(walk)
        break
      case 'lia':
        if (!epilogue) beginEpilogue()
        break
    }
  }

  return <section className="quest" aria-label="Aventura do Clã Retsu" data-chapter={display || 'welcome'} data-region={region?.id}
    data-in-field={Boolean(field || epilogue)} data-on-trail={Boolean(leg)}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && settings && !document.querySelector('dialog[open]')) {
        event.preventDefault()
        event.stopPropagation()
        setSettings(false)
        settingsButton.current?.focus({ preventScroll: true })
        return
      }
      if (response || !entry || map || notebook || saves || overlook || field || leg || epilogue || !(event.target instanceof HTMLElement) ||
          !event.target.closest('.quest-scroll') || event.ctrlKey || event.metaKey || event.altKey) return
      const index = event.key.toLowerCase().charCodeAt(0) - 97
      if (event.key.length === 1 && entry.choices[index]) pick(index)
    }}>
    <header className="quest-bar">
      <span className="quest-mark" aria-hidden="true">烈</span>
      <div className="quest-location">{epilogue ? 'Os passos de Lia' : field ? 'Travessia' : overlook ? 'Observatório' : trailRegion ?? region?.name ?? 'Clã Retsu'}{display && !epilogue && <span>{count} de 9 lembranças</span>}</div>
      <div className="quest-controls">
        {display && !leg && <>
          <button onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            setMap(true)
          }} aria-haspopup="dialog">Mapa</button>
          <button onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            setNotebook(true)
          }} aria-haspopup="dialog" aria-label="Caderneta">Caderno</button>
        </>}
        <button ref={settingsButton} onClick={() => setSettings(!settings)} aria-expanded={settings} aria-controls={settings ? 'quest-options' : undefined}>Opções</button>
      </div>
    </header>
    {settings && <div className="quest-settings" id="quest-options" role="group" aria-label="Opções da aventura">
      <label><input type="checkbox" checked={sound} onChange={toggleSound} /> Som</label>
      <label><input type="checkbox" checked={!reducedMotion} onChange={(event) => setReducedMotion(!event.target.checked)} /> Animações</label>
      <label><input type="checkbox" checked={largeText} onChange={(event) => setLargeText(event.target.checked)} /> Texto maior</label>
      <label htmlFor="quest-quality">Qualidade 3D</label>
      <select id="quest-quality" value={quality} onChange={(event) => setQuality(event.target.value === 'cinematic' ? 'cinematic' : 'balanced')}>
        <option value="balanced">Leve</option><option value="cinematic">Cinematográfica</option>
      </select>
      {sceneReady && !leg && !studying && <button className="quest-text-action" onClick={openScenery}>Ver cenário sem interface</button>}
      <button className="quest-text-action" onClick={(event) => openSaves(event.currentTarget)} aria-haspopup="dialog">Partidas salvas</button>
    </div>}
    <Suspense fallback={<p className="quest-loading-branch" role="status">Abrindo o encontro…</p>}>
    {epilogue ? <LiaChapter verdict={epilogue} animatePortrait={animatePortrait} leave={() => useLiaEpilogue.getState().leave()} />
      : field ? <InvestigationChapter key={field} site={field} animatePortrait={animatePortrait} onLeave={() => useInvestigations.getState().leave()} onEpilogue={beginEpilogue}
        onOutside={() => { if (field !== 'chamber') travel(INVESTIGATIONS[field].witnesses[0]) }} />
      : overlook ? <section className="quest-opening quest-platform">
      <h1 ref={platformTitle} tabIndex={-1}>Observatório</h1>
      <p>Os anéis de bronze giram ao vento. Na mesa, nove cartas esperam a primeira estrela.</p>
      <p className="quest-sky-progress">{stars} de 9 cartas traçadas. {stars < CONSTELLATION_ORDER.length
        ? 'Cada carta aproxima você da Câmara da Cartógrafa.' : 'O nome nas estrelas está completo.'}</p>
      <button className={chamberOpen && !verdict ? 'quest-text-action' : 'quest-primary'} onClick={openSky}>Abrir a carta celeste <span aria-hidden="true">↗</span></button>
      {chamberOpen && <button className={verdict ? 'quest-text-action' : 'quest-primary'} onClick={() => visitField('chamber')}>{CHAMBER_TITLE}</button>}
      <button className="quest-text-action" onClick={() => visitObservatory(false)}>Voltar à travessia</button>
    </section> : leg ? <TrailWalk leg={leg} arrive={arrive} cancel={() => useTrail.getState().cancel()} />
    : !display || !entry ? <section className="quest-opening">
      <p>Uma aventura do Clã Retsu</p>
      <h1>O nome que<br />o céu guardou</h1>
      <p>Você chega ao santuário com um mapa sem assinatura. A sentinela reconhece a letra.</p>
      {skyDestination && !skyOpen && <p className="quest-invitation">A carta deste link está no observatório. Reúna três lembranças para subir até lá.</p>}
      {resumable && checkpoint &&
        <button className="quest-primary" onClick={() => {
          start()
          if (checkpoint.kind === 'free') useFreeWalk.getState().start(checkpoint)
          else if (useTrail.getState().begin(checkpoint.from, checkpoint.destination, checkpoint)) {
            useInvestigations.getState().leave()
            useLiaEpilogue.getState().leave()
            visitObservatory(false)
          }
        }}>Retomar caminhada</button>}
      <button className={resumable ? 'quest-text-action' : 'quest-primary'} onClick={() => { clearCheckpoint(); start() }}>
        {count || active ? 'Continuar travessia' : 'Chegar aos portões'} <span aria-hidden="true">↗</span>
      </button>
      {skyDestination && skyOpen && <button className="quest-text-action" onClick={openSky}>Abrir carta celeste</button>}
      <button className="quest-text-action" onClick={(event) => openSaves(event.currentTarget)} aria-haspopup="dialog">Escolher partida</button>
      {answers.chosen !== undefined && <button className="quest-text-action" onClick={enterFree}>Exploração livre</button>}
    </section> : <div className="quest-stage">
      <div className="quest-vista" key={display}>
        <Portrait id={display} studying={studying} animate={animatePortrait} />
        {skyOpen && !studying && <button className="quest-sky-entry" onClick={() => headToSky()}>✦ <span>Observatório{requirements.stars > 0 && (!finale || nextInvestigation) && <small>Adiantar cartas</small>}</span></button>}
      </div>
      <section className="quest-scroll" aria-labelledby="quest-scene-title">
        <div className="quest-speaker">
          <div>
            <p>{entry.title}</p>
            <h2 id="quest-scene-title" ref={sceneTitle} tabIndex={-1}>{entry.name}</h2>
          </div>
          {!response && !talking && !studying
            ? <p className="quest-choice-guide"><strong>História principal</strong>Escolha uma resposta</p>
            : talking || studying ? <p className="quest-choice-guide">Caminho opcional</p>
            : <button ref={sidepathsButton} className="quest-sidepaths-toggle" aria-expanded={sidepathsOpen} aria-controls="quest-sidepaths"
              onClick={() => {
                setSidepathsOpen(!sidepathsOpen)
                script.current?.scrollTo({ top: 0 })
              }}>{sidepathsOpen ? 'Voltar ao diálogo' : 'Caminhos opcionais'}</button>}
        </div>
        <div className="quest-script" ref={script} key={display}>
          {studying ? <WeaponStudy encounter={display} />
            : talking ? <Suspense fallback={<p role="status">Abrindo a conversa…</p>}>
              <EncounterConversation key={conversation.path} encounter={display} initialPath={conversation.path} close={() => setConversation(null)} />
            </Suspense> : <>
          <div hidden={sidepathsOpen && Boolean(response)}>
            <p className="quest-speech" ref={speech} tabIndex={-1}>{response?.reply ?? entry.intro}</p>
            <NarrationButton key={response?.reply ?? entry.intro} text={response?.reply ?? entry.intro}
              pace={display === 'iwao' ? .88 : .94} pitch={display === 'iwao' ? .86 : 1} />
            {response && <p className="quest-keepsake"><span aria-hidden="true">◆</span> {response.keepsake}</p>}
            {finale && nextInvestigation && <p className="quest-direction">
              {requirements.parts === 1 ? 'Resta uma peça para montar o mapa.' : `Restam ${requirements.parts} peças para montar o mapa.`}
            </p>}
            {finale && !nextInvestigation && requirements.stars > 0 && <p className="quest-direction">
              As três peças estão prontas. No Observatório, {requirements.stars === 1 ? 'resta uma carta para traçar.' : `restam ${requirements.stars} cartas para traçar.`}
            </p>}
            {!response && <div className="quest-choices" role="group" aria-label="Respostas da história principal">
              {entry.choices.map((option, index) => <button key={option.label}
                data-answer={index} aria-keyshortcuts={String.fromCharCode(65 + index)} onClick={() => pick(index)}>
                <span aria-hidden="true">{String.fromCharCode(65 + index)}</span>{option.label}
              </button>)}
            </div>}
            {readyForTrial && !finale && <div className="quest-ahead">
              <p>Adiantar a história</p>
              <div className="quest-choices"><button data-enter-trial={localTrial} onClick={() => visitField(localTrial)}>
                Investigar {INVESTIGATIONS[localTrial].title}
              </button></div>
            </div>}
          </div>
          {response && <section id="quest-sidepaths" className="quest-sidepaths" aria-label="Caminhos opcionais" hidden={!sidepathsOpen}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              event.preventDefault()
              event.stopPropagation()
              setSidepathsOpen(false)
              sidepathsButton.current?.focus({ preventScroll: true })
            }}>
            <div className="quest-choices">
              <button onClick={() => { setSidepathsOpen(false); setConversation({ id: display }) }}>Conversar com {entry.name.split(' ')[0]}</button>
              {sceneReady && <button onClick={() => { setSidepathsOpen(false); study(true) }}>Observar {character[display].weapon.name} em 3D</button>}
              {next && sceneReady && ENCOUNTERS[next].region !== setting && <button data-walk={next}
                onClick={() => travel(next, true)}>Percorrer a trilha até {ENCOUNTERS[next].name.split(' ')[0]}</button>}
              {finale && <>
                {storyFinished && <button onClick={beginEpilogue}>Reler o desfecho de Lia</button>}
                {chamberOpen && verdict && <button onClick={() => visitField('chamber')}>Revisitar a Câmara da Cartógrafa</button>}
                {requirements.stars === 0 && <button onClick={() => headToSky()}>Rever as constelações</button>}
                <button onClick={() => { useShrineStore.getState().clearSelection(); enterFree() }}>Exploração livre</button>
                {sceneReady && <button onClick={() => useFreeWalk.getState().start()}>Caminhar pelo santuário</button>}
                <button onClick={onJournal}>Ler as crônicas</button>
              </>}
            </div>
          </section>}
          </>}
        </div>
        {response && !talking && !studying && <div className="quest-next-action" role="group" aria-label="História principal">
          <strong>{storyFinished ? 'História concluída' : 'História principal'}</strong>
          {storyStep && <button className="quest-primary" data-next={next} data-enter-trial={storyStep.kind === 'field' ? storyStep.id : undefined}
            onClick={() => followStory()}>{storyStep.label} <span aria-hidden="true">→</span></button>}
          {storyFinished && <span>Você pode voltar aos encontros pelo mapa.</span>}
        </div>}
      </section>
    </div>}
    </Suspense>
    <Suspense fallback={<p className="quest-loading-branch" role="status">Abrindo a página…</p>}>
      {map && <ExpeditionMap origin={trailOrigin || 'gate'} initialRegion={field && field !== 'chamber' ? INVESTIGATIONS[field].region : setting || 'gate'}
        currentEncounter={field || overlook || epilogue ? null : display}
        location={epilogue ? LIA_EPILOGUE_TITLE : field === 'chamber' ? CHAMBER_TITLE : field ? INVESTIGATIONS[field].title : overlook ? 'Observatório' : region?.name}
        story={storyStep} onStory={followStory} onEcho={(id) => {
          setMap(false)
          enterFree()
          useShrineStore.getState().visitLandmark(id)
        }}
        onClose={() => setMap(false)} onMeet={travel} onSky={headToSky}
        onField={visitField} walkingAvailable={sceneReady} onFortress={() => {
          setMap(false)
          useWaypoint.getState().mark('fortress', trailOrigin || 'gate')
          useFreeWalk.getState().start('fortress')
        }} />}
      {notebook && <ExpeditionNotebook onClose={() => setNotebook(false)} onVisit={(id, path) => {
        travel(id)
        if (path) setConversation({ id, path })
      }} />}
      {saves && <ExpeditionSaves onClose={() => setSaves(false)} />}
    </Suspense>
  </section>
}
