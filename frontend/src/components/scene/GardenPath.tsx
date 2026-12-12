import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, type Mesh } from 'three'
import { GARDEN_BEND, GARDEN_DISH } from '../../lib/walkPassage'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { getAudioContext, isSoundEnabled } from '../../lib/audioContext'
import { usePathChoices } from '../../store/usePathChoices'
import { TrailWaymark } from './TrailWaymark'

function waterDrop(volume: number) {
  if (!isSoundEnabled() || !window.AudioContext || document.hidden) return
  const ctx = getAudioContext()
  if (ctx.state !== 'running') return
  const drop = ctx.createOscillator(), gain = ctx.createGain()
  const time = ctx.currentTime
  drop.frequency.setValueAtTime(840, time)
  drop.frequency.exponentialRampToValueAtTime(1460, time + .06)
  gain.gain.setValueAtTime(.0001, time)
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume * .032), time + .009)
  gain.gain.exponentialRampToValueAtTime(.0001, time + .21)
  drop.connect(gain).connect(ctx.destination)
  drop.start(time)
  drop.stop(time + .22)
  drop.onended = () => { drop.disconnect(); gain.disconnect() }
}

export function GardenPath({ showDish, walking, reduced, cinematic }: { showDish: boolean; walking: boolean; reduced: boolean; cinematic: boolean }) {
  const ribbon = useRef<Mesh>(null)
  const nextDrop = useRef(0)
  const chosen = usePathChoices(s => s.choices.saucer !== undefined)
  const segments = duneSegments(cinematic)
  const [dx,dz] = GARDEN_DISH
  const [bx,bz] = GARDEN_BEND
  useFrame(({clock,camera}) => {
    if (ribbon.current && !reduced) ribbon.current.rotation.x = Math.sin(clock.elapsedTime * 2.4) * .14
    if (!walking || clock.elapsedTime < nextDrop.current) return
    nextDrop.current = clock.elapsedTime + 1.12 + .25 * Math.sin(clock.elapsedTime)
    const volume = 1 - Math.hypot(dx-camera.position.x,dz-camera.position.z) / 16
    if (volume > 0) waterDrop(volume)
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
