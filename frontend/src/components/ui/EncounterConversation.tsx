import { useEffect, useRef, useState } from 'react'
import { ENCOUNTER_DIALOGUES, type DialogueQuestion } from '../../data/encounterDialogues'
import type { PathId } from '../../data/pathStories'
import type { EncounterId } from '../../data/expedition'
import { dialogueReply } from '../../lib/dialogueReply'
import { playExpeditionCue } from '../../lib/expeditionAudio'
import { useDialogues } from '../../store/useDialogues'
import { useExpedition } from '../../store/useExpedition'
import { TrailVoices } from './TrailVoices'
import { NarrationButton } from './NarrationButton'
import './encounter-conversation.css'

export function EncounterConversation({ encounter, close, inWalk, initialPath }: {
  encounter: EncounterId; close: () => void; inWalk?: boolean; initialPath?: PathId
}) {
  const answers = useExpedition((s) => s.answers)
  const saved = useDialogues((s) => s.records[encounter])
  const [question, setQuestion] = useState<DialogueQuestion>()
  const prompts = ENCOUNTER_DIALOGUES[encounter]
  const focus = useRef<HTMLHeadingElement>(null)
  const reply = useRef<HTMLParagraphElement>(null)
  const justAnswered = useRef(false)
  const requested = useRef(initialPath)
  const savedChoice = question && saved?.[question.id]
  const line = question && savedChoice !== undefined ? dialogueReply(question, savedChoice, answers) : ''

  useEffect(() => {
    if (requested.current) {
      const memory = focus.current?.closest('.encounter-talk')?.querySelector<HTMLDetailsElement>('[data-memory="' + requested.current + '"]')
      requested.current = undefined
      if (memory) {
        memory.open = true
        memory.querySelector('summary')?.focus({ preventScroll: true })
        return
      }
    }
    focus.current?.focus({ preventScroll: true })
    focus.current?.closest('.quest-script')?.scrollTo({ top: 0 })
  }, [question])

  useEffect(() => {
    if (savedChoice === undefined || !justAnswered.current) return
    justAnswered.current = false
    reply.current?.focus({ preventScroll: true })
    reply.current?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }, [savedChoice])

  function leave() {
    const speaker = focus.current?.closest('.quest-scroll')?.querySelector<HTMLElement>('#quest-scene-title')
    close()
    speaker?.focus({ preventScroll: true })
  }

  return <section className="encounter-talk" aria-labelledby="talk-title" onKeyDown={(event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    leave()
  }}>
    <header>
      <h3 id="talk-title" ref={focus} tabIndex={-1}>{question?.prompt ?? 'Assuntos da conversa'}</h3>
      {!inWalk && <button onClick={leave}>Encerrar conversa</button>}
    </header>
    {!question && <TrailVoices encounter={encounter} />}
    {question ? <div className="encounter-exchange" data-topic-active={question.id}>
      <p className="quest-speech">{question.opening}</p>
      {savedChoice === undefined ? <>
        <NarrationButton key={question.id} text={question.opening} />
        <div className="quest-choices">
          {question.options.map(({ label }, index) => <button key={label} data-dialogue-choice={index}
            onClick={() => {
              justAnswered.current = true
              useDialogues.getState().record(encounter, question.id, index)
              playExpeditionCue('dialogue', index)
            }}>{label}</button>)}
        </div>
      </> : <div className="encounter-answered">
        <p className="encounter-question">{question.options[savedChoice].label}</p>
        <p ref={reply} className="quest-speech" tabIndex={-1}>{line}</p>
        <NarrationButton key={question.id} text={line} />
      </div>}
      <button className="encounter-topics-back" onClick={() => setQuestion(undefined)}>‹ Outros assuntos</button>
    </div> : <ul className="encounter-topics">
      {prompts.map((prompt) => <li key={prompt.id}>
        <button data-topic={prompt.id} onClick={() => { setQuestion(prompt); playExpeditionCue('dialogue') }}>
          <span aria-hidden="true">{saved?.[prompt.id] === undefined ? '◇' : '◆'}</span>
          <span>{prompt.prompt}{saved?.[prompt.id] !== undefined && <small>Registrado na caderneta</small>}</span>
        </button>
      </li>)}
    </ul>}
  </section>
}
