import type { ConstellationId } from '../store/useObservatory'

export const LENS_EYE: [number, number, number] = [-3, 8, -21]
export const STAR_DISTANCE = 190

function direction(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

function fromBearing(azimuth: number, altitude: number): [number, number, number] {
  const turn = azimuth * Math.PI / 180
  const rise = altitude * Math.PI / 180
  return [Math.sin(turn) * Math.cos(rise), Math.sin(rise), -Math.cos(turn) * Math.cos(rise)]
}

export const SKY_DIRECTIONS: Record<ConstellationId, [number, number, number]> = {
  heron: direction(-.65, .58, -.82),
  vessel: direction(.42, .52, -.94),
  loom: direction(-.83, .73, .35),
  seed: fromBearing(68, 34),
  pendulum: fromBearing(108, 41),
  crescent: fromBearing(157, 39),
  bolt: fromBearing(204, 36),
  hammer: fromBearing(282, 31),
  chain: fromBearing(355, 59),
}

export function lensBearing(id: ConstellationId) {
  const [x, y, z] = SKY_DIRECTIONS[id].map((axis, i) => axis * STAR_DISTANCE - LENS_EYE[i])
  const degrees = 180 / Math.PI
  const azimuth = (Math.round(Math.atan2(x, -z) * degrees) + 360) % 360
  const altitude = Math.round(Math.atan2(y, Math.hypot(x, z)) * degrees)
  return { azimuth, altitude }
}
