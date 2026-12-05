import { useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useEffect, useRef } from 'react'
import { CHAMBER_INTRO, CHAMBER_LETTER, CHAMBER_TITLE, CHAMBER_VERDICTS, endingMemory } from '../../data/cartographer'
import { CONTROL_INDICES, INVESTIGATION_IDS, INVESTIGATIONS, type ChapterSite, type InvestigationId } from '../../data/investigations'
import { playExpeditionCue } from '../../lib/expeditionAudio'
import { AnimatedPortrait } from './AnimatedPortrait'
import { useInvestigations } from '../../store/useInvestigations'
import { useExpedition } from '../../store/useExpedition'
import { useObservatory } from '../../store/useObservatory'
import { NarrationButton } from './NarrationButton'
import './investigation.css'

function TrialChapter({ id, onLeave, onOutside }: { id: InvestigationId; onLeave: () => void; onOutside: () => void }) {
  const trial = INVESTIGATIONS[id]
  const values = useInvestigations((s) => s.values[id]) ?? trial.initial
  const solved = useInvestigations((s) => s.solved.includes(id))
  const verified = useInvestigations((s) => s.verified)
  const sceneReady = useObservatory((s) => s.sceneReady)
  const heading = useRef<HTMLHeadingElement>(null)
  const summary = useRef<HTMLDivElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (solved) summary.current?.focus({ preventScroll: true })
  }, [solved])

  return <section className="field-chapter" aria-labelledby="field-title" data-trial={id} data-solved={solved}>
    <header className="field-title">
      <button className="field-return" onClick={onLeave}>‹ Voltar</button>
      <h1 id="field-title" ref={heading} tabIndex={-1}>{trial.title}</h1>
    </header>
    {solved ? <div className="field-scroll field-recovered" tabIndex={-1} ref={summary} aria-label="Registro recuperado">
      <figure>
        <figcaption>◆ {trial.reward}</figcaption>
        <blockquote>{trial.quote}</blockquote>
      </figure>
      <div>
        <p>{trial.recovered}</p>
        <details><summary>Do lado de fora</summary><p>{trial.outside}</p></details>
        <div className="field-actions">
          <button className="quest-primary" onClick={onLeave}>Levar a peça</button>
          {sceneReady && <button className="field-reset" onClick={onOutside}>{trial.outsideLabel}</button>}
        </div>
      </div>
    </div> : <div className="field-scroll field-mechanism">
      <div className="field-clue">
        <p>{trial.clue}</p>
        <NarrationButton text={trial.clue} />
        <details>
          <summary>Examinar o local</summary>
          <p>{trial.intro}</p>
          {verified !== null && <p>{trial.hint}</p>}
        </details>
        {sceneReady && <span className="field-input-help">Ajuste as peças na cena ou nos controles.</span>}
      </div>
      <div className="field-operation">
        <div className="field-controls" role="group" aria-label="Ajustar o mecanismo">
          {CONTROL_INDICES.map((index) => <button key={index} data-control={index}
            aria-label={trial.controls[index] + ', ' + trial.settings[values[index]]}
            onClick={() => {
              useInvestigations.getState().turn(index)
              playExpeditionCue('turn', index)
            }}>
            <span aria-hidden="true">{index + 1}</span>
            <strong>{trial.controls[index]}</strong>
            <small data-setting={values[index]}>{trial.settings[values[index]]}</small>
          </button>)}
        </div>
        <div className="field-actions">
          <button className="quest-primary" data-verify onClick={() => {
            const success = useInvestigations.getState().verify()
            playExpeditionCue(success ? 'success' : 'try')
          }}>{trial.action}</button>
          <button className="field-reset" onClick={() => useInvestigations.getState().reset()}>Restaurar posições</button>
        </div>
        <p className="field-feedback" role="status">{verified !== null && `${verified} de 3 posições corretas. Confira a pista e tente de novo.`}</p>
      </div>
    </div>}
  </section>
}

function ChamberChapter({ animatePortrait, onLeave, onEpilogue }: { animatePortrait: boolean; onLeave: () => void; onEpilogue: () => void }) {
  const verdict = useInvestigations((s) => s.verdict)
  const finished = useLiaEpilogue((s) => s.finished)
  const assembly = useInvestigations((s) => s.assembly)
  const mapReady = assembly.length === INVESTIGATION_IDS.length
  const answerIwao = useExpedition((s) => s.answers.iwao)
  const answerChosen = useExpedition((s) => s.answers.chosen)
  const heading = useRef<HTMLHeadingElement>(null)
  const outcome = useRef<HTMLHeadingElement>(null)
  const result = verdict && CHAMBER_VERDICTS[verdict]
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (verdict) outcome.current?.focus({ preventScroll: true }) }, [verdict])

  return <section className="field-chapter" aria-labelledby="field-title" data-trial="chamber" data-verdict={verdict || undefined}>
    <header className="field-title">
      <button className="field-return" onClick={onLeave}>‹ Voltar</button>
      <h1 id="field-title" ref={heading} tabIndex={-1}>{CHAMBER_TITLE}</h1>
    </header>
    <div className="field-scroll field-chamber">
      {result ? <>
        <h2 ref={outcome} tabIndex={-1}>{result.title}</h2>
        <p>{result.outcome}</p>
        <p>{endingMemory(answerIwao, answerChosen)}</p>
        <details><summary>Ler o que aconteceu depois</summary><p>{result.afterword}</p></details>
        <div className="field-actions">
          <button className="quest-primary" onClick={onEpilogue}>{finished ? 'Reler o desfecho de Lia' : 'Seguir os passos de Lia'} <span aria-hidden="true">↗</span></button>
          <button className="field-reset" onClick={onLeave}>Voltar à travessia</button>
        </div>
      </> : !mapReady ? <>
        <p>Três encaixes esperam as peças que você trouxe. Use a bancada ou escolha uma peça abaixo.</p>
        <div className="field-controls chamber-assembly" aria-label="Peças para montar o mapa">
          {INVESTIGATION_IDS.map((id, index) => <button key={id} data-place-piece={id}
            disabled={assembly.includes(id)} onClick={() => {
              if (useInvestigations.getState().place(id)) playExpeditionCue('turn', index)
            }}>
            <span aria-hidden="true">{assembly.includes(id) ? '◆' : '◇'}</span>
            <strong>{INVESTIGATIONS[id].reward}</strong>
            <small>{assembly.includes(id) ? 'Encaixada' : 'Encaixar'}</small>
          </button>)}
        </div>
        <p className="chamber-progress" role="status">{assembly.length} de 3 peças encaixadas</p>
      </> : <>
        <p>{CHAMBER_INTRO}</p>
        <details><summary>Ler o bilhete de Lyana</summary>
          <div className="chamber-letter">
            <AnimatedPortrait id="lyana" active={animatePortrait} alt="Lyana diante da bancada da cartógrafa" lazy />
            <blockquote>{CHAMBER_LETTER.map((line) => <p key={line}>{line}</p>)}</blockquote>
          </div>
        </details>
        <div className="field-actions" aria-label="Escolher o destino do mapa">
          {(['share', 'archive'] as const).map((choice) => <button className="quest-primary" key={choice}
            data-verdict-choice={choice} onClick={() => {
              useInvestigations.getState().decide(choice)
              playExpeditionCue('success')
            }}>{CHAMBER_VERDICTS[choice].choice}</button>)}
        </div>
      </>}
    </div>
  </section>
}

export function InvestigationChapter({ site, animatePortrait, onLeave, onEpilogue, onOutside }: {
  site: ChapterSite
  animatePortrait: boolean
  onLeave: () => void
  onEpilogue: () => void
  onOutside: () => void
}) {
  return site === 'chamber' ? <ChamberChapter animatePortrait={animatePortrait} onLeave={onLeave} onEpilogue={onEpilogue} /> : <TrialChapter key={site} id={site} onLeave={onLeave} onOutside={onOutside} />
}
