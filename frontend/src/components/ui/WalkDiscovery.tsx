import { useEffect, useRef } from 'react'
import { PATH_STORIES, type PathId } from '../../data/pathStories'
import { PathChoice } from './PathChoice'

export function WalkDiscovery({ path, close }: { path: PathId; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => { el?.close() }
  }, [])
  return <dialog ref={dialog} className="walk-discovery" aria-labelledby="walk-discovery-title"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); close() }}>
    <h2 tabIndex={-1} autoFocus id="walk-discovery-title">{PATH_STORIES[path].title}</h2>
    <PathChoice path={path} />
    <button className="walk-resume" onClick={close}>Voltar à caminhada</button>
  </dialog>
}
