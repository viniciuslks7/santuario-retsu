import { ARTIFACT_SEEDS, CHOSEN_POSITION, pedestalPosition } from '../lib/artifacts'
import { FORTRESS_ENTRY } from '../lib/fortressPosition'
import { GARDEN_DISH } from '../lib/gardenPassage'
import { MAP_POSITIONS } from '../lib/mapPosition'
import { ENCOUNTERS } from './expedition'

export type RoamSite = {
  kind: 'artifact' | 'place' | 'archive' | 'observatory' | 'fortress'
  id: string
  name: string
  x: number
  z: number
  reach: number
}

export const ROAM_SITES: readonly RoamSite[] = [
  ...ARTIFACT_SEEDS.map(({ id, order }): RoamSite => {
    const [x, , z] = pedestalPosition(order)
    return { kind: 'artifact', id, name: ENCOUNTERS[id as keyof typeof ENCOUNTERS].name, x, z, reach: 3.6 }
  }),
  { kind: 'artifact', id: 'chosen', name: 'A Sem-Nome', x: CHOSEN_POSITION[0], z: CHOSEN_POSITION[2], reach: 4.3 },
  { kind: 'place', id: 'gate', name: 'Portões da Última Vigília', x: MAP_POSITIONS.gate[0], z: MAP_POSITIONS.gate[1], reach: 4.7 },
  { kind: 'place', id: 'archive', name: 'Arquivo das Vozes', x: MAP_POSITIONS.archive[0], z: MAP_POSITIONS.archive[1], reach: 7.1 },
  { kind: 'place', id: 'oasis', name: 'Jardins de Mizuki', x: GARDEN_DISH[0], z: GARDEN_DISH[1], reach: 3.75 },
  { kind: 'place', id: 'oasis', name: 'Jardins de Mizuki', x: MAP_POSITIONS.oasis[0], z: MAP_POSITIONS.oasis[1], reach: 8.5 },
  { kind: 'archive', id: 'monolith', name: 'Biblioteca do Fim', x: 0, z: 0, reach: 4.75 },
  { kind: 'observatory', id: 'observatory', name: 'Observatório', x: MAP_POSITIONS.observatory[0], z: MAP_POSITIONS.observatory[1], reach: 5.9 },
  { kind: 'fortress', id: 'fortress', name: 'A passagem sob a Biblioteca', x: FORTRESS_ENTRY[0], z: FORTRESS_ENTRY[1], reach: 4.1 },
]
