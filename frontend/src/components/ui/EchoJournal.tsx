import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ECHOES, ECHO_ORDER } from '../../data/echoes'
import { WORLD_LOCATIONS } from '../../data/world'
import { useEchoes } from '../../store/useEchoes'
import { useShrineStore, type LandmarkId } from '../../store/useShrineStore'
import { EchoPermalink } from './EchoPermalink'
import './echo-journal.css'

const locationNames = Object.fromEntries(WORLD_LOCATIONS.map(({ id, name }) => [id, name]))

function EchoPage({ id }: { id: LandmarkId }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const result = useRef<HTMLHeadingElement>(null)
  const [attempt, setAttempt] = useState<number | null>(null)
  const solved = useEchoes((state) => state.solved)
  const solve = useEchoes((state) => state.solve)
  const close = useEchoes((state) => state.close)
  const echo = ECHOES[id]
  const recovered = solved.includes(id)
  const next = ECHO_ORDER.find((place) => !solved.includes(place))

  useLayoutEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element?.showModal()
    heading.current?.focus({ preventScroll: true })
    return () => {
      element?.close()
      if (trigger?.isConnected && !trigger.closest('[inert]')) trigger.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (recovered && attempt === echo.correct) result.current?.focus()
  }, [recovered, attempt, echo.correct])

  function answer(index: number) {
    setAttempt(index)
    if (index === echo.correct) solve(id)
  }

  function travel(to: LandmarkId) {
    close()
    useShrineStore.getState().visitLandmark(to)
  }

  return (
    <dialog
      ref={dialog}
      className="echo-journal"
      aria-label="Ecos do juramento"
      data-place={id}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="echo-sheet">
        <header className="echo-bar">
          <span>Ecos do juramento</span>
          <button type="button" onClick={close} aria-label="Fechar ecos do juramento">Fechar <span aria-hidden="true">×</span></button>
        </header>
        <div className="echo-scroll">
          <div className="echo-meta">
            <span>{locationNames[id]}</span>
            <span>{solved.length} de {ECHO_ORDER.length} ecos</span>
          </div>
          <EchoPermalink id={id} />
          <h2 ref={heading} tabIndex={-1}>{echo.title}</h2>
          <p className="echo-scene">{echo.scene}</p>
          <figure className="echo-record">
            <blockquote>{echo.testimony}</blockquote>
            <figcaption>{echo.source}</figcaption>
          </figure>
          {!recovered ? (
            <section aria-labelledby="echo-question" className="echo-question">
              <h3 id="echo-question">{echo.question}</h3>
              <div className="echo-answers">
                {echo.answers.map((option, index) => (
                  <button type="button" key={option.label} onClick={() => answer(index)} data-tried={attempt === index}>
                    {option.label}<span aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
              <p className="echo-feedback" role="status">{attempt !== null ? echo.answers[attempt].hint : ''}</p>
            </section>
          ) : (
            <section className="echo-solution">
              <h3 ref={result} tabIndex={-1}>Vestígio recuperado · {echo.keepsake}</h3>
              <p>{echo.revelation}</p>
              {next ? (
                <button type="button" className="echo-travel" onClick={() => travel(next)}>Visitar {locationNames[next]} <span aria-hidden="true">→</span></button>
              ) : (
                <article className="echo-epilogue">
                  <p className="echo-source">Epílogo</p>
                  <h3>A primeira panela</h3>
                  <p>Meses depois, Iwao recebe um embrulho na guarita. Dentro há uma tigela ainda quente, uma colher e o bilhete de Lia. «Uma lua de molho. Acertei o sal na segunda vez.» Ele reconhece a linha azul que prende o papel.</p>
                  <p>Na hora da troca de guarda, alguém começa a lavar a tigela. No fundo sobrou um feijão rajado. Iwao come o último, seca a louça na manga e atravessa o pátio para devolver a tigela ele mesmo.</p>
                  <button type="button" className="echo-travel" onClick={close}>Voltar à expedição <span aria-hidden="true">→</span></button>
                </article>
              )}
            </section>
          )}
        </div>
      </div>
    </dialog>
  )
}

export function EchoJournal() {
  const active = useEchoes((state) => state.active)
  return active ? <EchoPage key={active} id={active} /> : null
}
