import type { Point } from '../investigation/roomGeometry'

export type FortressRoom = 'threshold' | 'archive' | 'heart'

export interface FortressInteriorProps {
  room: FortressRoom
  activated: boolean
  onActivate: () => void
  reducedMotion: boolean
  compact?: boolean
}

export type FortressStationProps = Pick<FortressInteriorProps, 'activated' | 'onActivate' | 'reducedMotion'> & { compact: boolean }

interface FortressView {
  position: Point
  target: Point
  fov: number
}

export const FORTRESS_VIEWS: Record<FortressRoom, FortressView> = {
  threshold: { position: [1.34, 2.58, 8.1], target: [0, 2.92, -4.7], fov: 51 },
  archive: { position: [1.85, 2.83, 7.35], target: [0, 2.42, -2.9], fov: 52 },
  heart: { position: [1.65, 2.72, 8.9], target: [0, 3.05, -2.85], fov: 52 },
}
