import { EXPEDITION_REGIONS } from '../../data/expedition'
import { MAP_POSITIONS, mapPosition, markDescription, SITE_LABELS, type MapSite } from '../../lib/mapPosition'
import { AtlasMarks, type AtlasGuidance } from './AtlasMarks'
import { TerrainMap } from './TerrainMap'

const markers = { gate: '門', archive: '書', oasis: '水', dune: '◇' }
export function JourneyPlan({ selected, guidance, locked, marking, showFortress, fortressFinished, onPick }: {
  selected: MapSite | null
  guidance: AtlasGuidance
  locked: readonly string[]
  marking: boolean
  showFortress: boolean
  fortressFinished: boolean
  onPick: (id: MapSite) => void
}) {
  const { objective, optional, waypoint } = guidance
  return <>
    <TerrainMap journey />
    <span className="atlas-north" aria-hidden="true">N<i /></span>
    {EXPEDITION_REGIONS.map(({ id, name }) => <button
      key={id} className="atlas-pin" style={mapPosition(MAP_POSITIONS[id])}
      aria-pressed={selected === id} aria-label={name} aria-description={markDescription(id, guidance)} data-site={id}
      data-locked={locked.includes(id)}
      aria-disabled={marking && locked.includes(id) || undefined} onClick={() => onPick(id)}
    >
      <b aria-hidden="true">{markers[id]}</b><span>{SITE_LABELS[id]}</span><AtlasMarks pinned={id === waypoint} main={id === objective} optional={optional.includes(id)} />
    </button>)}
    <button className="atlas-pin expedition-sky-pin" style={mapPosition(MAP_POSITIONS.observatory)}
      aria-label="Observatório" data-site="observatory" aria-description={markDescription('observatory', guidance)} aria-disabled={locked.includes('observatory')} onClick={() => onPick('observatory')}>
      <b aria-hidden="true">☾</b><span>Observatório</span><AtlasMarks pinned={waypoint === 'observatory'} main={objective === 'observatory'} optional={optional.includes('observatory')} />
    </button>
    {showFortress && <button className="atlas-pin atlas-fortress-pin"
      style={mapPosition(MAP_POSITIONS.fortress)} data-solved={fortressFinished}
      data-site="fortress" aria-description={markDescription('fortress', guidance)} aria-label={marking ? 'Biblioteca do Fim' : 'Caminhar perto da Biblioteca do Fim'} onClick={() => onPick('fortress')}>
      <b aria-hidden="true">門</b><span>{SITE_LABELS.fortress}</span><AtlasMarks pinned={waypoint === 'fortress'} main={false} optional={optional.includes('fortress')} />
    </button>}
  </>
}
