import { useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { pathBetween, pathIds, type PathId } from '../../data/pathStories'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { usePathChoices } from '../../store/usePathChoices'
import { useTrail } from '../../store/useTrail'
import { useWaypoint } from '../../store/useWaypoint'
import { useFreeWalk } from '../../store/useFreeWalk'
import { PathWaymark } from './PathWaymark'

// Keepsakes remain at their own landmarks after the player removes the pin.
const restingPlaces: Record<Exclude<PathId,'saucer'>, readonly [number, number, number]> = {
  letter: [-2.35, 24.6, .3], pennant: [21.35,-12.55,-.12], watchbell: [2.6,23.85,-.7],
  herbarium: [-26.05,-13.3,.53], rubbing: [-32.9,-15.6,.5], correction: [-8.4,-18.7,.33],
  wind: [30.3,14.37,-.65], reflection: [23.1,10.55,-1.3], nightlamp: [.45,-16.6,-.16],
  doorbell: [34.02,-33.5,.7], bookmark: [37.98,-33.62,-.52], wick: [32.6,-31.05,.96],
  receipt: [38.83,-30.33,-.61], prism: [33.32,-35.3,.87],
}

function Remnant({ path }: { path: Exclude<PathId,'saucer'> }) {
  const [x,z,yaw] = restingPlaces[path]
  const segments = useExperienceSettings(s => duneSegments(s.quality === 'cinematic'))
  const [close, setClose] = useState(false)
  useFrame(({ camera }) => {
    const distance = Math.hypot(camera.position.x - x, camera.position.z - z)
    if (!close && distance < 17) setClose(true)
    if (close && distance > 20) setClose(false)
  })
  return close ? <group position={[x,duneSurfaceHeight(x,z,segments),z]} rotation-y={yaw}>
    <PathWaymark path={path} />
  </group> : null
}

export function TrailRemains() {
  const choices = usePathChoices(s => s.choices)
  const leg = useTrail(s => s.leg)
  const mark = useWaypoint(s => s.site)
  const origin = useWaypoint(s => s.origin)
  const walking = useFreeWalk(s => s.active)
  const shown = leg ? pathBetween(leg.from,leg.to) : walking && origin && mark && pathBetween(origin,mark)
  return <>{pathIds.map(path => path !== 'saucer' && path !== shown && choices[path] !== undefined
    ? <Remnant key={path} path={path} /> : null)}</>
}
