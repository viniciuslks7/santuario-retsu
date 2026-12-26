import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { CHAMBER_VERDICTS, endingMemory } from '../../data/cartographer'
import { CONSTELLATIONS, CONSTELLATION_ORDER, type ConstellationId } from '../../data/constellations'
import { ENCOUNTER_DIALOGUES } from '../../data/encounterDialogues'
import { ENCOUNTERS, ENCOUNTER_IDS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { INVESTIGATIONS, INVESTIGATION_IDS, type InvestigationId, type Verdict } from '../../data/investigations'
import { FORTRESS_NAME, FORTRESS_ROOMS, FORTRESS_STORY, SOLEIRA_LETTER } from '../../data/fortress'
import { LIA_EPILOGUE_TITLE, LIA_SCENES, LIA_STAGES, liaLastLine } from '../../data/liaEpilogue'
import { testimonies } from '../../data/trailVoices'
import { PATH_STORIES, pathIds, type PathId } from '../../data/pathStories'
import { SITE_LABELS } from '../../lib/mapPosition'
import { usePathChoices } from '../../store/usePathChoices'
import { TRAIL_MARKS } from '../../data/trails'
import { portraitUrl } from '../../lib/assetUrl'
import { dialogueReply } from '../../lib/dialogueReply'
import { useDialogues } from '../../store/useDialogues'
import { useFortress } from '../../store/useFortress'
import { discoveryCount, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { useInvestigations } from '../../store/useInvestigations'
import { useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useObservatory } from '../../store/useObservatory'
import { useTrail } from '../../store/useTrail'
import './expedition-notebook.css'

const pages = [
  { id: 'encounters', title: 'Encontros' },
  { id: 'pieces', title: 'Peças' },
  { id: 'sky', title: 'Céu' },
  { id: 'acts', title: 'Atos' },
] as const
type Page = typeof pages[number]['id']
type Answers = ReturnType<typeof useExpedition.getState>['answers']

function EncounterPages({ answers, active, onVisit }: {
  answers: Answers
  active: EncounterId | null
  onVisit: (id: EncounterId) => void
}) {
  const known = ENCOUNTER_IDS.flatMap((id) => {
    const answer = answers[id]
    return answer === undefined ? [] : [{ id, choice: ENCOUNTERS[id].choices[answer] }]
  })
  const [selected, setSelected] = useState<EncounterId | undefined>(active ?? known[0]?.id)
  const page = known.find(({ id }) => id === selected) ?? known[0]
  const index = useRef<HTMLElement>(null)
  const records = useDialogues((state) => page ? state.records[page.id] : undefined)
  const conversations = page
    ? ENCOUNTER_DIALOGUES[page.id].flatMap((question) => {
      const optionIndex = records?.[question.id]
      return optionIndex !== undefined && question.options[optionIndex] ? [{ question, optionIndex }] : []
    })
    : []

  const currentId = page?.id
  useEffect(() => {
    const list = index.current
    const item = list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (!list || !item || list.scrollWidth <= list.clientWidth) return
    if (item.offsetLeft < list.scrollLeft) list.scrollLeft = item.offsetLeft
    else if (item.offsetLeft + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = item.offsetLeft + item.offsetWidth - list.clientWidth
    }
  }, [currentId])

  if (!page) return <section className="notebook-empty">
    <h3>Páginas em branco</h3>
    <p>Depois da sua primeira escolha com Iwao, a lembrança que ele entregar ficará nesta página.</p>
  </section>

  const { id: current, choice } = page
  const entry = ENCOUNTERS[current]
  const region = EXPEDITION_REGIONS.find(({ id }) => id === entry.region)

  return <div className="notebook-encounters">
    <nav className="notebook-index" ref={index} aria-label="Encontros registrados">
      {known.map(({ id, choice }) => <button key={id} onClick={() => setSelected(id)} aria-pressed={current === id} data-notebook-encounter={id}>
        <span>{ENCOUNTERS[id].name}</span>
        <small>{choice.keepsake}</small>
      </button>)}
    </nav>
    <article className="notebook-entry" key={current} aria-labelledby="notebook-entry-title">
      <header className="notebook-entry-header">
        <div>
          <p className="notebook-place">{region?.name}</p>
          <h3 id="notebook-entry-title">{entry.name}</h3>
          <button className="notebook-return" onClick={() => onVisit(current)}>Voltar a este encontro <span aria-hidden="true">↗</span></button>
        </div>
        <img alt="" width="88" height="100" loading="lazy" src={portraitUrl(current)} />
      </header>
      <div className="notebook-memory">
        <h4><span aria-hidden="true">◆</span> {choice.keepsake}</h4>
        <p className="notebook-player-choice">Você escolheu <em>{choice.label}</em>.</p>
        <p>{choice.reply}</p>
      </div>
      {conversations.length > 0 && <section className="notebook-conversations" aria-label="Conversas guardadas">
        <h4>Conversas guardadas</h4>
        {conversations.map(({ question, optionIndex }) =>
          <details key={question.id}>
            <summary>{question.prompt}</summary>
            <p>{question.opening}</p>
            <p className="notebook-player-choice">Você escolheu <em>{question.options[optionIndex].label}</em>.</p>
            <p>{dialogueReply(question, optionIndex, answers)}</p>
          </details>)}
      </section>}
    </article>
  </div>
}

function PiecePages({ solved }: { solved: readonly InvestigationId[] }) {
  if (solved.length === 0) return <section className="notebook-empty">
    <h3>Peças da cartógrafa</h3>
    <p>As peças recuperadas nas investigações ficam guardadas aqui. Veja no mapa quais passagens você já pode explorar.</p>
  </section>

  return <section>
    <h3>Peças recuperadas</h3>
    <div className="notebook-pieces">
      {INVESTIGATION_IDS.filter((id) => solved.includes(id)).map((id) => {
        const part = INVESTIGATIONS[id]
        return <article key={id} className="notebook-piece" data-piece={id}>
          <div className="notebook-piece-mark" aria-hidden="true"><i /><i /><i /></div>
          <p className="notebook-place">{part.title}</p>
          <h4>{part.reward}</h4>
          <p>{part.recovered}</p>
          <blockquote>“{part.quote}”</blockquote>
        </article>
      })}
    </div>
  </section>
}

function StarSketch({ id }: { id: ConstellationId }) {
  const { color, stars } = CONSTELLATIONS[id]
  return <figure className="notebook-constellation" aria-hidden="true" style={{ '--constellation-ink': color } as CSSProperties}>
    <div>
      {stars.slice(1).map(({ x, y }, index) => {
        const from = stars[index]
        const dx = x - from.x
        const dy = y - from.y
        return <i key={index} className="notebook-star-line"
          style={{ left: from.x + '%', top: from.y + '%', width: Math.hypot(dx, dy) + '%', transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)' }} />
      })}
      {stars.map(({ name, x, y }) => <i key={name} className="notebook-star" style={{ left: x + '%', top: y + '%' }} />)}
    </div>
  </figure>
}

function SkyPages({ answers, completed }: { answers: Answers; completed: readonly ConstellationId[] }) {
  if (!observatoryUnlocked(answers)) return <section className="notebook-empty">
    <h3>Observatório</h3>
    <p>O caminho até a lente abre depois de três lembranças. Continue a travessia para chegar até lá.</p>
  </section>
  if (completed.length === 0) return <section className="notebook-empty">
    <h3>Observatório</h3>
    <p>O caminho está aberto. Cada constelação registrada ganha um desenho nesta página.</p>
  </section>

  return <section>
    <h3>Cartas do observatório</h3>
    {completed.length === CONSTELLATION_ORDER.length && <p className="notebook-sky-name">Os nove traçados revelaram <strong>LYANA</strong>.</p>}
    <ul className="notebook-sky-charts">
      {CONSTELLATION_ORDER.filter((id) => completed.includes(id)).map((id) => <li key={id}>
        <StarSketch id={id} />
        <span>{CONSTELLATIONS[id].name}</span>
      </li>)}
    </ul>
  </section>
}

function ActsPages({ answers, solved, completed, verdict, onVisit }: {
  answers: Answers
  solved: readonly InvestigationId[]
  completed: readonly ConstellationId[]
  verdict: Verdict | null
  onVisit: (id: EncounterId, path?: PathId) => void
}) {
  const choices = usePathChoices(s => s.choices)
  const marks = useTrail((state) => state.marks)
  const liaChoices = useLiaEpilogue((state) => state.choices)
  const liaFinished = useLiaEpilogue((state) => state.finished)
  const fortressDiscovered = useFortress((state) => state.discovered)
  const fortressOpened = useFortress((state) => state.opened)
  const openedSky = observatoryUnlocked(answers)
  const seenName = openedSky && completed.length === CONSTELLATION_ORDER.length
  const result = verdict && seenName ? CHAMBER_VERDICTS[verdict] : null
  const route = (Object.keys(answers) as EncounterId[]).filter((id) =>
    Object.hasOwn(ENCOUNTERS, id) && Number.isInteger(answers[id]))
  const liaRecords = LIA_STAGES.flatMap((stage, index) => {
    const selected = liaChoices[index]
    if (selected === undefined) return []
    const scene = LIA_SCENES[stage]
    return [{ stage, title: scene.title, choice: scene.choices[selected] }]
  })

  return <section>
    <h3>Atos da travessia</h3>
    {route.length > 0 ? <ol className="notebook-route" aria-label="Ordem dos encontros">
      {route.map((id, index) => <li key={id} data-notebook-route={id}>
        <button onClick={() => onVisit(id)} aria-label={'Revisitar ' + ENCOUNTERS[id].name}>
          <small aria-hidden="true">{index + 1}</small>
          <span>{ENCOUNTERS[id].name}</span>
          <span aria-hidden="true" className="notebook-route-arrow">↗</span>
        </button>
      </li>)}
    </ol> : <p>Seus encontros ficam registrados aqui depois de cada escolha.</p>}
    {(openedSky || solved.length > 0 || result) && <ol className="notebook-acts" aria-label="Marcos da partida">
      {openedSky && <li>
        <h4>A subida ao observatório</h4>
        <p>{seenName ? 'Juntas, as constelações escreveram Lyana no céu.'
          : 'Três lembranças abriram a passagem até a lente e suas nove cartas.'}</p>
      </li>}
      {solved.length > 0 && <li>
        <h4>As peças do mapa</h4>
        <ul>{INVESTIGATION_IDS.filter((id) => solved.includes(id)).map((id) => <li key={id}>{INVESTIGATIONS[id].reward}</li>)}</ul>
      </li>}
      {result && <li>
        <h4>{result.title}</h4>
        <p className="notebook-player-choice">Na Câmara da Cartógrafa, você escolheu <em>{result.choice}</em>.</p>
        <details><summary>Reler o desfecho</summary>
          <p>{result.outcome}</p>
          <p>{endingMemory(answers.iwao, answers.chosen)}</p>
          <p>{result.afterword}</p>
        </details>
      </li>}
    </ol>}
    {result && liaRecords.length > 0 && <section className="notebook-marks notebook-lia" aria-labelledby="notebook-lia-title">
      <p className="notebook-place">Epílogo de Lia</p>
      <h4 id="notebook-lia-title">{LIA_EPILOGUE_TITLE}</h4>
      {liaRecords.map(({ stage, title, choice }) => <details key={stage} data-notebook-lia={stage}>
        <summary><strong>{title}</strong><span>{choice.label}</span></summary>
        <p>{choice.line}</p>
      </details>)}
      {liaFinished && <p className="notebook-lia-last-line">{liaLastLine(liaChoices)}</p>}
    </section>}
    {Object.keys(choices).length > 0 && <section className="notebook-marks" aria-labelledby="notebook-paths-title">
      <h4 id="notebook-paths-title">Escolhas nas trilhas</h4>
      {pathIds.map(id => {
        const answer = choices[id]
        if (answer === undefined) return null
        const story = PATH_STORIES[id]
        const speaker = testimonies[id].speaker
        return <details key={id} data-notebook-path={id}>
          <summary>{story.title}</summary>
          <small>{story.ends.map(site => SITE_LABELS[site]).join(' ↔ ')}</small>
          <p><strong>{story.options[answer]}</strong></p><p>{story.outcomes[answer]}</p>
          {answers[speaker] !== undefined && <button className="notebook-return" onClick={() => onVisit(speaker, id)}>
            Perguntar a {ENCOUNTERS[speaker].name.split(' ')[0]} sobre a trilha <span aria-hidden="true">↗</span>
          </button>}
        </details>
      })}
    </section>}
    {marks.length > 0 && <section className="notebook-marks" aria-labelledby="notebook-marks-title">
      <h4 id="notebook-marks-title">Marcas do caminho</h4>
      {marks.map((stop) => <details key={stop} data-notebook-mark={stop}>
        <summary>{TRAIL_MARKS[stop].title}</summary>
        <p>{TRAIL_MARKS[stop].note}</p>
      </details>)}
    </section>}
    {fortressDiscovered && <section className="notebook-marks" aria-labelledby="notebook-fortress-title">
      <h4 id="notebook-fortress-title">{FORTRESS_NAME}</h4>
      {fortressOpened === 0 && <p>A porta de pedra fica sob as torres flutuantes, ao norte da Duna da Sem-Nome.</p>}
      {FORTRESS_ROOMS.slice(0, fortressOpened).map((room) => <details key={room}>
        <summary>{FORTRESS_STORY[room].title}</summary>
        <p>{FORTRESS_STORY[room].discovery}</p>
      </details>)}
      {fortressOpened === FORTRESS_ROOMS.length && <details>
        <summary>{SOLEIRA_LETTER.title}</summary>
        <p>{SOLEIRA_LETTER.quote}</p>
      </details>}
    </section>}
  </section>
}

export function ExpeditionNotebook({ onClose, onVisit }: {
  onClose: () => void
  onVisit: (id: EncounterId, path?: PathId) => void
}) {
  const answers = useExpedition((state) => state.answers)
  const active = useExpedition((state) => state.active)
  const solved = useInvestigations((state) => state.solved)
  const verdict = useInvestigations((state) => state.verdict)
  const completed = useObservatory((state) => state.completed)
  const found = discoveryCount(answers)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement>(null)
  const tabList = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState<Page>('encounters')
  const prefix = useId()

  useEffect(() => {
    const element = dialog.current
    if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => { if (panel.current) panel.current.scrollTop = 0 }, [page])

  function turnPage(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offset = {
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      Home: 0,
      End: pages.length - 1,
    }[event.key]
    if (offset === undefined) return
    event.preventDefault()
    const next = pages[(offset + pages.length) % pages.length].id
    setPage(next)
    tabList.current?.querySelector<HTMLButtonElement>('[data-page="' + next + '"]')?.focus()
  }

  function close(returnFocus = true) {
    dialog.current?.close()
    if (returnFocus && opener.current?.isConnected) opener.current.focus({ preventScroll: true })
    onClose()
  }

  function visit(id: EncounterId, path?: PathId) {
    close(false)
    onVisit(id, path)
  }

  return <dialog ref={dialog} className="expedition-notebook" aria-labelledby={prefix + '-title'}
    onCancel={(event) => { event.preventDefault(); close() }}
    onClick={(event) => { if (event.target === event.currentTarget) close() }}>
    <div className="notebook-frame">
      <header className="notebook-cover">
        <div>
          <h2 id={prefix + '-title'}>Caderneta da travessia</h2>
          <p>{found} de 9 lembranças · {solved.length} de 3 peças · {completed.length} de 9 cartas</p>
        </div>
        <button className="notebook-close" aria-label="Fechar caderneta" onClick={() => close()}>×</button>
      </header>
      <div className="notebook-spread">
        <div className="notebook-tabs" ref={tabList} role="tablist" aria-label="Páginas da caderneta">
          {pages.map(({ id, title }, index) => <button key={id} role="tab" id={prefix + '-' + id} data-page={id}
            aria-controls={prefix + '-panel-' + id} aria-selected={page === id} tabIndex={page === id ? 0 : -1}
            onClick={() => setPage(id)} onKeyDown={(event) => turnPage(event, index)}>
            {title}
          </button>)}
        </div>
        {pages.map(({ id }) => <div key={id} className="notebook-sheet" role="tabpanel" hidden={page !== id}
          ref={page === id ? panel : null} id={prefix + '-panel-' + id} aria-labelledby={prefix + '-' + id} tabIndex={0}>
          {id === 'encounters' && <EncounterPages answers={answers} active={active} onVisit={visit} />}
          {id === 'pieces' && <PiecePages solved={solved} />}
          {id === 'sky' && <SkyPages answers={answers} completed={completed} />}
          {id === 'acts' && <ActsPages answers={answers} solved={solved} completed={completed} verdict={verdict} onVisit={visit} />}
        </div>)}
      </div>
    </div>
  </dialog>
}
