import { useEffect, useRef } from 'react'
import { useScenery } from '../../store/useScenery'
import { useObservatory } from '../../store/useObservatory'
import './scenery-view.css'

export function SceneryView() {
  const { title, capture, close, save } = useScenery()
  const ready = useObservatory((s) => s.sceneReady)
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    back.current?.focus({ preventScroll: true })
    return () => document.querySelector<HTMLButtonElement>('.quest-controls button[aria-expanded]')?.focus({ preventScroll: true })
  }, [])
  return <section className="scenery-view" aria-label="Vista panorâmica">
    <button className="scenery-back" ref={back} onClick={close}>Voltar à história</button>
    <div className="scenery-actions">
      <p>{title}</p>
      <span className="scenery-hint">Arraste para mudar o ângulo.</span>
      <button onClick={save} disabled={!ready || capture === 'saving'}>Guardar imagem</button>
      <span role="status">{capture === 'saving' ? 'Preparando a imagem…'
        : capture === 'done' ? 'Imagem pronta para download.'
        : capture === 'error' ? 'A imagem não pôde ser salva. Tente novamente.'
        : !ready ? 'A cena 3D está indisponível.' : ''}</span>
    </div>
  </section>
}
