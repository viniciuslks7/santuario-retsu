import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { AirDust } from '../investigation/RoomPrimitives'
import type { Point } from '../investigation/roomGeometry'
import { ArchiveGallery } from './ArchiveGallery'
import { GravityVault } from './GravityVault'
import { ThresholdHall } from './ThresholdHall'
import type { FortressInteriorProps } from './fortressViews'

export { FORTRESS_VIEWS } from './fortressViews'
export type { FortressInteriorProps, FortressRoom } from './fortressViews'

const rooms = { threshold: ThresholdHall, archive: ArchiveGallery, heart: GravityVault }
const lighting = {
  threshold: {
    haze: '#6e6660', sky: '#f4d7ae', ground: '#796052', key: '#ffdfab', keyAt: [-5.9, 7.7, 4.1] as Point,
    rim: '#b6ccc3', spot: '#ffd095', spotAt: [2.25, 3.54, -1.70] as Point, resting: 18, active: 34,
  },
  archive: {
    haze: '#576259', sky: '#ece1bf', ground: '#8a7865', key: '#ffdfb0', keyAt: [-4.1, 6.5, 5.9] as Point,
    rim: '#a9d1ba', spot: '#f9d49e', spotAt: [-2.6, 3.19, -.19] as Point, resting: 19, active: 31,
  },
  heart: {
    haze: '#324549', sky: '#b7d4cc', ground: '#626d61', key: '#d6d3af', keyAt: [-3.7, 7.2, 5.19] as Point,
    rim: '#88b9b7', spot: '#94dccb', spotAt: [1.47, 3.0, -1.39] as Point, resting: 12, active: 34,
  },
}

function InteriorLight({ room, activated, reducedMotion, compact }: Required<Omit<FortressInteriorProps, 'onActivate'>>) {
  const grade = lighting[room], focus = useRef<THREE.PointLight>(null)
  useFrame((_, dt) => {
    if (!focus.current) return
    const target = activated ? grade.active : grade.resting
    focus.current.intensity = reducedMotion ? target : THREE.MathUtils.damp(focus.current.intensity, target, 3.6, Math.min(.1, dt))
  })
  return <>
    <color attach="background" args={[grade.haze]} />
    <fog attach="fog" args={[grade.haze, 12.6, 33]} />
    <hemisphereLight args={[grade.sky, grade.ground, room === 'heart' ? .65 : .77]} />
    <directionalLight position={grade.keyAt} color={grade.key} intensity={room === 'heart' ? 1.62 : 1.42} />
    <directionalLight position={[4.0, 5.1, -7]} color={grade.rim} intensity={room === 'heart' ? 1.42 : .98} />
    <pointLight ref={focus} position={grade.spotAt} color={grade.spot} intensity={activated ? grade.active : grade.resting} distance={12.1} decay={2} />
    {!compact && <pointLight position={room === 'heart' ? [-2.91, 3.05, -4.8] : [3.01, 3.4, -3.04]}
       color={room === 'heart' ? '#e5b57e' : '#ffbe81'} intensity={room === 'heart' ? 16 : 13} distance={10.6} decay={2} />}
  </>
}

export function FortressInterior({ room, activated, onActivate, reducedMotion, compact = false }: FortressInteriorProps) {
  const Space = rooms[room]
  return <>
    <InteriorLight room={room} activated={activated} reducedMotion={reducedMotion} compact={compact} />
    <Space key={room} activated={activated} onActivate={onActivate} reducedMotion={reducedMotion} compact={compact} />
    {!compact && !reducedMotion && <AirDust color={room === 'heart' ? '#b0cdc1' : '#d7bf99'} reducedMotion={false} />}
  </>
}
