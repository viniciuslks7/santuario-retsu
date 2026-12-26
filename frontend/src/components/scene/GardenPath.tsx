import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, type Mesh } from 'three'
import { GARDEN_BEND, GARDEN_DISH } from '../../lib/walkPassage'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { playNearby } from '../../lib/walkSounds'
import { gustStrength, stormIntensity } from '../../lib/storm'
import { usePathChoices } from '../../store/usePathChoices'
import { TrailWaymark } from './TrailWaymark'

export function GardenPath({ showDish, walking, reduced, cinematic }: { showDish: boolean; walking: boolean; reduced: boolean; cinematic: boolean }) {
  const ribbon = useRef<Mesh>(null)
  const nextDrop = useRef(0)
  const choices = usePathChoices(s => s.choices)
  const chosen = choices.saucer !== undefined
  const beat = useRef(0)
  const segments = duneSegments(cinematic)
  const [dx,dz] = GARDEN_DISH
  const [bx,bz] = GARDEN_BEND
  useFrame(({clock,camera}) => {
    if (ribbon.current && !reduced) ribbon.current.rotation.x = Math.sin(clock.elapsedTime * 2.4) * (.12 + gustStrength(clock.elapsedTime)*.14 + stormIntensity.value*.42)
    // The first bird drinks alone. The two chicks join her after the visitor has gone.
    if (choices.saucer === 0 && !usePathChoices.getState().family &&
        (!walking || Math.hypot(camera.position.x-dx, camera.position.z-dz) > 11)) {
      usePathChoices.getState().returnBirds()
    }
    if (!walking || clock.elapsedTime < nextDrop.current) return
    nextDrop.current = clock.elapsedTime + 1.12 + .25 * Math.sin(clock.elapsedTime)
    beat.current++
    playNearby('water', dx, dz, camera)
    if (beat.current % 4 === 1) playNearby('bird', chosen ? dx : 28, chosen ? dz : 7, camera)
    if (beat.current % 7 === 2 && choices.watchbell !== 1) playNearby('bell', 2.6, 23.85, camera)
    if (beat.current % 5 === 1) playNearby('paper', -26, -15, camera)
    if (beat.current % 6 === 0 && choices.wind !== undefined) playNearby('bell',30.3,14.37,camera)
  })
  return <>
    <group position={[bx + .75,duneSurfaceHeight(bx+.75,bz,segments),bz]}>
      <mesh position-y={.28} scale={[.72,.45,.6]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#836c56" flatShading/></mesh>
      <mesh position-y={.81} rotation-z={-.14}><cylinderGeometry args={[.045,.062,1.35,7]}/><meshStandardMaterial color="#745640"/></mesh>
      <mesh ref={ribbon} position={[.32,1.35,.01]} rotation-z={-.18}><planeGeometry args={[.53,.16]}/><meshStandardMaterial color="#6cb7bb" side={DoubleSide}/></mesh>
    </group>
    {showDish && <group scale={1.4} position={[dx,duneSurfaceHeight(dx,dz,segments),dz]}><TrailWaymark stop="oasis" saved={chosen}/></group>}
  </>
}
