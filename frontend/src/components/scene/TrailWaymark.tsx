import { usePathChoices } from '../../store/usePathChoices'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { DoubleSide, Group, Vector2 } from 'three'
import type { TrailStop } from '../../data/trails'
import { getGlowTexture } from '../../lib/particleTextures'

function WatchStep() {
  return <>
    <mesh position-y={-.01} receiveShadow castShadow>
      <boxGeometry args={[.95, .29, .78]} /><meshStandardMaterial color="#837362" roughness={.94} />
    </mesh>
    <mesh position={[0, .16, -.18]} receiveShadow castShadow>
      <boxGeometry args={[.87, .14, .43]} /><meshStandardMaterial color="#a1987f" roughness={.93} />
    </mesh>
    <mesh position={[.04, .29, -.16]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[.16, .19, 22, 1, -.7, Math.PI]} />
      <meshStandardMaterial color="#bd9961" metalness={.62} roughness={.58} />
    </mesh>
    <mesh position={[.035, .125, .31]}>
      <boxGeometry args={[.3, .04, .3]} /><meshStandardMaterial color="#665a4c" roughness={.97} />
    </mesh>
  </>
}

const porcelainProfile = [[.01, 0], [.125, 0], [.14, .025], [.23, .048], [.26, .09], [.24, .095], [.18, .052], [.07, .037]]
  .map(([r, y]) => new Vector2(r, y))

function RainDishes() {
  const choice = usePathChoices(s => s.choices.saucer)
  const family = usePathChoices(s => s.family)
  const still = useExperienceSettings(s => s.reducedMotion)
  const mother = useRef<Group>(null)
  const chicks = useRef<Group>(null)
  useFrame(({clock}) => {
    if (still || !mother.current) return
    const t = clock.elapsedTime
    mother.current.rotation.z = .05 + .52 * Math.max(0, Math.sin(t*1.9))**4
    chicks.current?.children.forEach((bird,i) => {
      bird.position.y = .005 + .034 * Math.max(0, Math.cos(4*t+i*2.4))**5
      bird.rotation.z = -.22 * Math.sin(3.3*t+i*1.7)
    })
  })
  return <>
    <mesh position={[0, .04, 0]} scale={[.62, .24, .48]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#797e6a" roughness={.98} flatShading />
    </mesh>
    <mesh position={[-.27, .22, .06]} rotation-z={.05}>
      <latheGeometry args={[porcelainProfile, 24]} /><meshStandardMaterial color="#bfd0b9" side={DoubleSide} roughness={.38} />
    </mesh>
    <mesh position={[.26, .29, -.12]} rotation-z={choice === 0 ? .02 : Math.PI - .08} scale={.76}>
      <latheGeometry args={[porcelainProfile, 24]} /><meshStandardMaterial color="#e5cda7" side={DoubleSide} roughness={.43} />
    </mesh>
    {choice === 0 && <group position={[.26, .344, -.12]}>
      <mesh rotation-x={-Math.PI / 2}><circleGeometry args={[.153, 24]} /><meshStandardMaterial color="#81c9c5" metalness={.48} roughness={.16} /></mesh>
      {family && <group ref={chicks}>{[-1,1].map(side => <group key={side} position={[-.42 + side * .078,.005,.225 + side * .055]} rotation-y={side*.32}>
        <mesh scale={[.073,.058,.056]}><sphereGeometry args={[1,10,7]} /><meshStandardMaterial color="#ae8751" /></mesh>
        <mesh position={[.036,.042,.01]}><sphereGeometry args={[.041,10,7]} /><meshStandardMaterial color="#d5b87d" /></mesh>
        <mesh position={[.049,.051,.047]}><sphereGeometry args={[.006,6,4]} /><meshBasicMaterial color="#252421" /></mesh>
        <mesh position={[.086,.042,.018]} rotation-z={-1.61}><coneGeometry args={[.013,.051,5]} /><meshStandardMaterial color="#e59838" /></mesh>
      </group>)}</group>}
      <group ref={mother} position={[.21,.074,-.02]} scale={.78} rotation-z={.15}>
        <mesh scale={[.14,.085,.08]}><sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#586660" /></mesh>
        <mesh position={[-.093,.056,0]}><sphereGeometry args={[.064,12,8]} /><meshStandardMaterial color="#94a29a" /></mesh>
        <mesh position={[-.01,.031,.061]} scale={[.09,.045,.029]} rotation-z={-.2}><sphereGeometry args={[1,10,6]} /><meshStandardMaterial color="#74898a" /></mesh>
        <mesh position={[-.115,.073,.054]}><sphereGeometry args={[.009,8,6]} /><meshBasicMaterial color="#171c1c" /></mesh>
        <mesh position={[-.16,.024,0]} rotation-z={1.98}><coneGeometry args={[.024,.095,5]} /><meshStandardMaterial color="#bb944e" /></mesh>
        <mesh position={[.144,.03,0]} rotation-z={-1.2}><coneGeometry args={[.054,.17,5]} /><meshStandardMaterial color="#40504c" /></mesh>
      </group>
    </group>}
    {choice === 1 && <group position={[.05,.251,.13]}>
      <mesh rotation-x={-Math.PI / 2} scale={[1,.7,1]}><circleGeometry args={[.25,16]} /><meshStandardMaterial color="#ccab77" /></mesh>
      {[-.12,-.055,.012,.079].map((x,i) => <group key={x} position={[x,.004,(i % 2) * .04]} rotation-y={-.45}>
        {[-.45,0,.45].map(angle => <mesh key={angle} rotation-y={angle} position-x={angle * .018}><boxGeometry args={[.008,.004,.046]} /><meshStandardMaterial color="#816543" /></mesh>)}
      </group>)}
    </group>}
  </>
}

function ReturnTracks() {
  return <>
    <mesh position-y={.14} rotation-z={.14} receiveShadow castShadow>
      <boxGeometry args={[.95, .15, .64]} /><meshStandardMaterial color="#635c5c" roughness={.91} />
    </mesh>
    <group position-y={.241} rotation-z={.14}>
      {[-1, 1].map((side) => <group key={side} position={[side * .17, 0, side * .065]} rotation-y={side * .22}>
        <mesh scale={[.069, .008, .128]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color="#d8bc95" /></mesh>
        <mesh position-z={.16} scale={[.044, .008, .034]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#d8bc95" /></mesh>
      </group>)}
    </group>
  </>
}

function LensCrate() {
  return <>
    <mesh position-y={.13} receiveShadow castShadow>
      <boxGeometry args={[.92, .23, .73]} /><meshStandardMaterial color="#61452e" roughness={.89} />
    </mesh>
    <mesh position={[0, .43, -.33]} rotation-x={.22} castShadow>
      <boxGeometry args={[.92, .52, .07]} /><meshStandardMaterial color="#795637" roughness={.84} />
    </mesh>
    <mesh position={[-.15, .266, .063]} rotation-y={.23} scale={[.64, .11, .51]}>
      <sphereGeometry args={[.5, 12, 8]} /><meshStandardMaterial color="#72505a" roughness={1} />
    </mesh>
    <mesh position={[.18, .287, -.03]} rotation-x={-Math.PI / 2}>
      <torusGeometry args={[.18, .036, 8, 28]} /><meshStandardMaterial color="#a38d56" metalness={.76} roughness={.38} />
    </mesh>
    <mesh position={[.18, .282, -.03]} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[.16, 22]} /><meshStandardMaterial color="#90b7ad" metalness={.32} roughness={.15} transparent opacity={.8} />
    </mesh>
  </>
}

function PaperWeight() {
  return <>
    <mesh position-y={.025} scale={[.57, .24, .43]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#777068" roughness={.94} flatShading />
    </mesh>
    {[-.05, 0, .04].map((offset, index) => <mesh key={offset} position={[offset, .21 + index * .014, .04]} rotation-y={offset * 4}>
      <boxGeometry args={[.76, .012, .55]} /><meshStandardMaterial color={index === 2 ? '#efe0b4' : '#ad936a'} roughness={.96} />
    </mesh>)}
    <mesh position={[.1, .29, -.12]} scale={[.27, .09, .15]} castShadow>
      <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#8a7271" roughness={.85} />
    </mesh>
  </>
}

const details = { gate: WatchStep, oasis: RainDishes, dune: ReturnTracks, observatory: LensCrate, archive: PaperWeight }

export function TrailWaymark({ stop, saved }: { stop: TrailStop; saved: boolean }) {
  const Detail = details[stop]
  const glow = useMemo(() => getGlowTexture(), [])
  return <>
    <mesh position-y={.23} castShadow>
      <cylinderGeometry args={[.54, .64, .46, 8]} /><meshStandardMaterial color="#6a5b4c" roughness={.94} />
    </mesh>
    <group position-y={.48}><Detail /></group>
    <sprite position-y={.78} scale={[1.65, 1.35, 1]}>
      <spriteMaterial map={glow} color={saved ? '#91cfb5' : '#eec083'} opacity={.39} depthWrite={false} />
    </sprite>
  </>
}
