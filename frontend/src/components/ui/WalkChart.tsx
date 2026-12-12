import { useEffect, useRef } from 'react'
import { SITE_LABELS, mapPosition, type MapSite } from '../../lib/mapPosition'
import { nearestSite } from '../../data/pathStories'
import { freeWalkPose } from '../../store/useFreeWalk'
import { useFortress } from '../../store/useFortress'
import { useWaypoint } from '../../store/useWaypoint'
import { JourneyPlan } from './JourneyPlan'
import './echo-atlas.css'
import './waypoint.css'

export function WalkChart({ onClose, onPick, showPosition = false }: { onClose: () => void; onPick: () => void; showPosition?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const site = useWaypoint((s) => s.site)
  const position = mapPosition([freeWalkPose.x, freeWalkPose.z])
  const outside = Math.abs(freeWalkPose.x) > 52 || Math.abs(freeWalkPose.z) > 38
  const positionLabel = outside ? 'Sua posição · além da borda' : 'Sua posição'
  const found = useFortress((s) => s.discovered)
  useEffect(() => {
    const el = dialog.current
    const previous = document.activeElement
    el?.showModal()
    return () => {
      el?.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  function choose(id: MapSite) {
    useWaypoint.getState().mark(id, nearestSite(freeWalkPose.x, freeWalkPose.z, found))
    onPick()
  }
  return <dialog ref={dialog} className="echo-atlas expedition-map walk-chart" aria-labelledby="walk-chart-title"
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose() }}>
    <header className="atlas-header">
      <div><h2 id="walk-chart-title">Bússola da caminhada</h2><p>Toque no seu destino.</p></div>
      <button className="atlas-close" aria-label="Fechar mapa" onClick={onClose}>×</button>
    </header>
    <div className="atlas-terrain">
      <JourneyPlan selected={site} guidance={{ objective: null, optional: [], waypoint: site }} locked={[]}
        marking showFortress={found} fortressFinished={false} onPick={choose} />
      {showPosition && <i className="walk-map-position" style={{ left: `clamp(.5rem, ${position.left}, 100% - .5rem)`, top: `clamp(.5rem, ${position.top}, 100% - .5rem)` }} aria-hidden="true"/>}
    </div>
    <div className="waypoint-actions atlas-waypoint">
      {showPosition && <span className="walk-position-key">{positionLabel}</span>}
      {site && <><strong>⚑ {SITE_LABELS[site]}</strong><button onClick={() => useWaypoint.getState().mark(null)}>Remover marca</button></>}
    </div>
  </dialog>
}
