import { SITE_LABELS } from '../../lib/mapPosition'
import { useWaypoint } from '../../store/useWaypoint'
import './waypoint.css'

const bearings = ['Em frente', 'À frente, à direita', 'À direita', 'Atrás, à direita', 'Atrás', 'Atrás, à esquerda', 'À esquerda', 'À frente, à esquerda']
export function WaypointGuide() {
  const { site, meters, angle, arrived } = useWaypoint()
  if (!site || meters === null) return null
  const direction = bearings[Math.round(angle / 45) % 8]
  return <div className="waypoint-guide" data-waypoint={site} data-arrived={arrived}>
    <i aria-hidden="true" style={{ transform: arrived ? undefined : `rotate(${angle}deg)` }}>{arrived ? '⚑' : '↑'}</i>
    <span>{SITE_LABELS[site]}<small>{arrived ? 'Você chegou' : <><span className="waypoint-reader">{direction} · </span>{meters} m</>}</small></span>
  </div>
}
