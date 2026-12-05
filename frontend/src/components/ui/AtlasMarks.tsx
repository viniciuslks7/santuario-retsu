export type { AtlasGuidance } from '../../lib/mapPosition'

export function AtlasMarks({ main, optional, pinned }: { main: boolean; optional: boolean; pinned?: boolean }) {
  return <i className="atlas-marks" aria-hidden="true">
    {main && <i className="atlas-objective">✦</i>}
    {pinned && <i className="atlas-personal">⚑</i>}
    {optional && <i className="atlas-discovery">+</i>}
  </i>
}
