import { FORTRESS_ENTRY } from './fortressPosition'

export const MAP_POSITIONS = {
  gate: [0, 22],
  archive: [-29, -19],
  oasis: [30, 9],
  dune: [26, -17],
  observatory: [-3, -21],
  fortress: FORTRESS_ENTRY,
} as const

export type MapSite = keyof typeof MAP_POSITIONS
export const SITE_LABELS: Record<MapSite, string> = {
  gate: 'Portões', archive: 'Arquivo', observatory: 'Observatório',
  dune: 'Duna', oasis: 'Jardins', fortress: 'Biblioteca do Fim',
}

export function mapPosition([x, z]: readonly [number, number]) {
  return { left: (x + 52) / 104 * 100 + '%', top: (z + 38) / 76 * 100 + '%' }
}

export interface AtlasGuidance {
  waypoint?: MapSite | null
  objective: MapSite | null
  optional: readonly MapSite[]
}

export function markDescription(id: MapSite, { objective, optional, waypoint }: AtlasGuidance) {
  return [id === waypoint && 'Seu destino', id === objective && 'Próximo objetivo', optional.includes(id) && 'Descoberta opcional'].filter(Boolean).join('. ') || undefined
}
