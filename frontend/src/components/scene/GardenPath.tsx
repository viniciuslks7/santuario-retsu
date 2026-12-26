import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSoundEnabled } from '../../lib/audioContext'
import { TrailRibbon } from './garden/TrailRibbon'
import { GARDEN_BEND, GARDEN_DISH } from '../../lib/walkPassage'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { playNearby } from '../../lib/walkSounds'
import { usePathChoices } from '../../store/usePathChoices'
import { TrailWaymark } from './TrailWaymark'

export function GardenPath({ showDish, walking, reduced, cinematic }: { showDish: boolean; walking: boolean; reduced: boolean; cinematic: boolean }) {
  const sound = useSoundEnabled()
  const camera = useThree(s => s.camera)
  const suspended = useThree(s => s.frameloop === 'never')
  const choices = usePathChoices(s => s.choices)
  const beat = useRef(0)
  const segments = duneSegments(cinematic)
  const [dx,dz] = GARDEN_DISH
  const [bx,bz] = GARDEN_BEND
  useFrame(() => {
    // The first bird drinks alone. The two chicks join her after the visitor has gone.
    if (choices.saucer === 0 && !usePathChoices.getState().family &&
        (!walking || Math.hypot(camera.position.x-dx, camera.position.z-dz) > 11)) {
      usePathChoices.getState().returnBirds()
    }
  })

  // Audio keeps its own cadence when the reduced-motion canvas sleeps.
  // Reuse the latest camera transform for stereo placement, even at rest.
  useEffect(() => {
    if (!walking || !sound || suspended) return
    let timer: number
    function tick() {
      const current = usePathChoices.getState().choices
      const chosen = current.saucer !== undefined
      const n = ++beat.current
      playNearby('water', dx, dz, camera)
      if (n % 4 === 1) playNearby('bird', chosen ? dx : 28, chosen ? dz : 7, camera)
      if (n % 7 === 2 && current.watchbell !== 1) playNearby('bell', 2.6, 23.85, camera)
      if (n % 5 === 1) playNearby('paper', -26, -15, camera)
      if (n % 6 === 0 && current.wind !== undefined) playNearby('bell',30.3,14.37,camera)
      timer = window.setTimeout(tick, 1120 + 250 * Math.sin(performance.now()/1000))
    }
    timer = window.setTimeout(tick, 180)
    return () => window.clearTimeout(timer)
  }, [walking, sound, suspended, camera, dx, dz])

  return <>
    <group position={[bx + .75,duneSurfaceHeight(bx+.75,bz,segments),bz]}>
      <mesh position-y={.28} scale={[.72,.45,.6]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#836c56" flatShading/></mesh>
      <mesh position-y={.81} rotation-z={-.14}><cylinderGeometry args={[.045,.062,1.35,7]}/><meshStandardMaterial color="#745640"/></mesh>
      <group position={[.077,1.389,.01]} rotation-z={-.12}><TrailRibbon tint="#6cb7bb" reduced={reduced}/></group>
    </group>
    {showDish && <group scale={1.4} position={[dx,duneSurfaceHeight(dx,dz,segments),dz]}><TrailWaymark stop="oasis" saved={choices.saucer !== undefined}/></group>}
  </>
}
