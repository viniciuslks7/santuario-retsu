import { SITE_LABELS, type MapSite } from '../../lib/mapPosition'
import { useWaypoint } from '../../store/useWaypoint'
import './waypoint.css'

const bearings = ['Em frente', 'À frente, à direita', 'À direita', 'Atrás, à direita', 'Atrás', 'Atrás, à esquerda', 'À esquerda', 'À frente, à esquerda']
export function WaypointGuide({ destination }: { destination?: MapSite }) {
  const { site: pinned, meters, angle, arrived, obstructed } = useWaypoint()
  const site = destination ?? pinned
  if (!site || meters === null) return null
  const direction = bearings[Math.round(angle / 45) % 8]
  return <div className="waypoint-guide" data-waypoint={site} data-arrived={arrived}>
    <i aria-hidden="true" style={{ transform: arrived ? undefined : `rotate(${angle}deg)` }}>{arrived ? '⚑' : obstructed ? '·' : '↑'}</i>
    <span>{SITE_LABELS[site]}<small>{arrived ? 'Você chegou' : obstructed ? 'Volte à trilha' : <><span className="waypoint-reader">{direction} · </span>{meters} m</>}</small></span>
  </div>
}
