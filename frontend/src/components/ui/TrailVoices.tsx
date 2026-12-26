import { useRef, useState, type SyntheticEvent } from 'react'
import type { EncounterId } from '../../data/expedition'
import { PATH_STORIES } from '../../data/pathStories'
import { hiddenScene, testimonies, trailMemories } from '../../data/trailVoices'
import { usePathChoices } from '../../store/usePathChoices'
import { NarrationButton } from './NarrationButton'

function showReply({ currentTarget }: SyntheticEvent<HTMLDetailsElement>) {
  if (currentTarget.open) currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function TrailVoices({ encounter }: { encounter: EncounterId }) {
  const choices = usePathChoices(s => s.choices)
  const paths = trailMemories(encounter, choices)
  const secret = hiddenScene(encounter, choices)
  const [revealed, setRevealed] = useState(false)
  const reply = useRef<HTMLParagraphElement>(null)
  if (!paths.length && !secret) return null
  return <div className="trail-voices">
    {paths.map(path => {
      const choice = choices[path]!
      const text = testimonies[path].lines[choice]
      return <details key={path} onToggle={showReply} data-memory={path} name="trail-memory">
        <summary>{PATH_STORIES[path].title}</summary>
        <p>{text}</p>
        <NarrationButton text={text} />
      </details>
    })}
    {secret && <details className="trail-secret" onToggle={showReply} name="trail-memory" data-secret={encounter}>
      <summary>{secret.title}</summary>
      <p>{secret.text}</p>
      {revealed ? <p ref={reply} tabIndex={-1} role="status">{secret.reply}</p> :
        <button onClick={() => {
          setRevealed(true)
          requestAnimationFrame(() => reply.current?.focus())
        }}>Ficar mais um instante</button>}
    </details>}
  </div>
}
