import { FORTRESS_ENTRY } from './fortressPosition'

export const MAP_POSITIONS = {
  gate: [0, 22],
  archive: [-29, -19],
  oasis: [30, 9],
  dune: [26, -17],
  observatory: [-3, -21],
  fortress: FORTRESS_ENTRY,
} as const

export function mapPosition([x, z]: readonly [number, number]) {
  return { left: (x + 52) / 104 * 100 + '%', top: (z + 38) / 76 * 100 + '%' }
}
