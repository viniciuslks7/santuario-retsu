import { PathChoice } from './PathChoice'
import { useEffect, useRef } from 'react'
import { WORLD_LOCATIONS } from '../../data/world'
import { ECHOES } from '../../data/echoes'
import { useEchoes } from '../../store/useEchoes'
import { useShrineStore } from '../../store/useShrineStore'
import { useWalkReturn } from '../../store/useFreeWalk'

export function LocationOverlay({ onJournal }: { onJournal: () => void }) {
  const active = useShrineStore((s) => s.activeLandmark)
  const resumeWalk = useWalkReturn('place')
  const animating = useShrineStore((s) => s.isAnimating)
  const place = WORLD_LOCATIONS.find((item) => item.id === active)
  const solved = useEchoes((s) => s.solved)
  const title = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const open = Boolean(place) && !animating
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    title.current?.focus({ preventScroll: true })
    body.current?.scrollTo(0, 0)
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }) }
  }, [open, active])
  return <aside className={`location-panel lore-panel ${open ? 'panel-open' : 'panel-hidden'}`} inert={!open} aria-hidden={!open} aria-label={place?.name ?? 'Lugar do deserto'}>
    <button className={resumeWalk ? 'walk-resume' : 'panel-close'} aria-label={resumeWalk ? undefined : 'Fechar lugar'}
      onClick={resumeWalk ?? useShrineStore.getState().clearSelection}>{resumeWalk ? 'Voltar à caminhada' : '×'}</button>
    {place && <div className="location-content" ref={body}>
      <p className="eyebrow">UM VESTÍGIO DO MUNDO ANTIGO</p><h2 ref={title} tabIndex={-1}>{place.name}</h2><p className="location-subtitle">{place.subtitle}</p>
      {place.id === 'oasis' && <PathChoice path="saucer" />}
      <button className="place-echo" data-echo={place.id} onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        useEchoes.getState().open(place.id)
      }}>
        <span aria-hidden="true">{place.id === 'gate' ? '門' : place.id === 'archive' ? '書' : '水'}</span>
        <span><small>{solved.includes(place.id) ? 'Reler o eco recuperado' : 'Investigar o eco'}</small>{ECHOES[place.id].title}</span>
      </button>
      {place.description.map((paragraph, i) => <p className="location-paragraph" key={i}>{paragraph}</p>)}
      <blockquote><small>O QUE ESTE LUGAR SUSSURRA</small>{place.clue}</blockquote>
      <button className="text-action" onClick={onJournal}>Abrir as crônicas ↗</button>
      <p className="location-hint">Arraste para observar este lugar de outro ângulo.</p>
    </div>}
  </aside>
}
