import { useEffect, useRef } from 'react'
import { LIA_EPILOGUE_TITLE, LIA_SCENES, LIA_STAGES, liaLastLine, liaOpening, type LiaChoice } from '../../data/liaEpilogue'
import { type Verdict } from '../../data/investigations'
import { AnimatedPortrait } from './AnimatedPortrait'
import { playExpeditionCue } from '../../lib/expeditionAudio'
import { liaStage, useLiaEpilogue } from '../../store/useLiaEpilogue'
import { NarrationButton } from './NarrationButton'
import './lia-chapter.css'

const CHOICES: readonly LiaChoice[] = [0, 1]

export function LiaChapter({ verdict, animatePortrait, leave }: { verdict: Verdict; animatePortrait: boolean; leave: () => void }) {
  const stageIndex = useLiaEpilogue((state) => state.stageIndex)
  const choices = useLiaEpilogue((state) => state.choices)
  const finished = useLiaEpilogue((state) => state.finished)
  const stage = liaStage(stageIndex)
  const chosen = choices[stageIndex]
  const scene = LIA_SCENES[stage]
  const line = chosen === undefined ? liaOpening(stage, verdict, choices) : scene.choices[chosen].line
  const title = useRef<HTMLHeadingElement>(null)
  const speech = useRef<HTMLParagraphElement>(null)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    dialog.current?.scrollTo({ top: 0 })
  }, [stage, finished])

  useEffect(() => {
    if (chosen !== undefined) speech.current?.focus({ preventScroll: true })
  }, [chosen])

  return <section className="lia-chapter" aria-labelledby="lia-chapter-title" data-lia-scene={stage} data-lia-finished={finished}>
    <header className="lia-banner">
      <div><p>{finished ? LIA_EPILOGUE_TITLE : scene.position}</p>
        <h1 id="lia-chapter-title" ref={title} tabIndex={-1}>{finished ? 'A próxima travessia' : scene.title}</h1></div>
      <button onClick={leave}>Voltar</button>
    </header>
    <div className="lia-vista">
      <figure className="lia-portrait">
        <AnimatedPortrait id="lia" active={animatePortrait} alt="Lia sorri e ergue uma caneca de latão, com o mapa dobrado junto ao peito" />
        <figcaption>Lia</figcaption>
      </figure>
    </div>
    <div className="lia-narration" ref={dialog}>
      {finished ? <>
        <p className="lia-speech">{liaLastLine(choices)}</p>
        <button className="quest-primary" onClick={leave}>Voltar ao santuário</button>
      </> : <>
        <p className="lia-speech" tabIndex={-1} ref={speech}>{line}</p>
        <NarrationButton key={line} text={line} pace={.96} />
        <div className="lia-actions">
          {chosen === undefined ? CHOICES.map((index) => <button key={index} data-lia-choice={index} onClick={() => {
            useLiaEpilogue.getState().choose(index)
            playExpeditionCue('dialogue', index)
          }}>{scene.choices[index].label}</button>) : <button className="quest-primary" data-lia-advance
            onClick={() => {
              useLiaEpilogue.getState().advance()
              playExpeditionCue(stageIndex === LIA_STAGES.length - 1 ? 'success' : 'dialogue')
            }}>{stageIndex === LIA_STAGES.length - 1 ? 'Ler a última linha' : 'Continuar com Lia'} <span aria-hidden="true">↗</span></button>}
        </div>
      </>}
    </div>
  </section>
}
