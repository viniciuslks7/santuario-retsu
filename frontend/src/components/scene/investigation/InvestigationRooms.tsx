import type { InvestigationId } from '../../../data/investigations'
import { Belfry } from './Belfry'
import { Cistern } from './Cistern'
import { Palimpsest } from './Palimpsest'
import type { RoomProps } from './roomGeometry'

const ROOMS = {
  belfry: { component: Belfry, haze: '#423333' },
  palimpsest: { component: Palimpsest, haze: '#273439' },
  cistern: { component: Cistern, haze: '#253a37' },
}

export function InvestigationRooms({ id, ...props }: RoomProps & { id: InvestigationId }) {
  const { component: Room, haze } = ROOMS[id]
  return <>
    <color attach="background" args={[haze]} />
    <fog attach="fog" args={[haze, 10.8, 25]} />
    <Room {...props} key={id} />
  </>
}
