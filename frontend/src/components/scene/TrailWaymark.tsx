import { useMemo } from 'react'
import { PathStone, RainDishes } from './garden/Porcelain'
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
    <PathStone />
    <group position-y={.48}><Detail /></group>
    <sprite position-y={.78} scale={[1.65, 1.35, 1]}>
      <spriteMaterial map={glow} color={saved ? '#91cfb5' : '#eec083'} opacity={saved ? .19 : .39} depthWrite={false} />
    </sprite>
  </>
}
