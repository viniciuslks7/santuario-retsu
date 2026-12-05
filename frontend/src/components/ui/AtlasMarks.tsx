import type { MAP_POSITIONS } from '../../lib/mapPosition'

export interface AtlasGuidance {
  objective: keyof typeof MAP_POSITIONS | null
  optional: readonly (keyof typeof MAP_POSITIONS)[]
}

export function AtlasMarks({ main, optional }: { main: boolean; optional: boolean }) {
  return <i className="atlas-marks" aria-hidden="true">
    {main && <i className="atlas-objective">✦</i>}
    {optional && <i className="atlas-discovery">+</i>}
  </i>
}
