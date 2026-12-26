import { useEffect, useRef } from 'react'
import { ENCOUNTERS, type EncounterId } from '../../data/expedition'
import { residents } from '../../data/residents'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { AnimatedPortrait } from './AnimatedPortrait'
import { EncounterConversation } from './EncounterConversation'
import './walk-conversation.css'

export function WalkConversation({ id, onClose }: { id: EncounterId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = useExperienceSettings(s => s.reducedMotion)
  const actor = ENCOUNTERS[id]
  useEffect(() => {
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [])
  return <dialog ref={dialog} className="walk-talk" data-resident={id} aria-labelledby="walk-talk-name"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose() }}>
    <div className="walk-speaker">
      <AnimatedPortrait id={id} alt={actor.name} active={!reduced} />
      <h2 id="walk-talk-name">{actor.name}</h2>
    </div>
    <div className="walk-paper">
      <div className="quest-scroll"><div className="quest-script">
        <p className="walk-greeting">{residents[id].greeting}</p>
        <EncounterConversation encounter={id} close={onClose} inWalk />
      </div></div>
      <button className="walk-resume" onClick={onClose}>Voltar à caminhada</button>
    </div>
  </dialog>
}
