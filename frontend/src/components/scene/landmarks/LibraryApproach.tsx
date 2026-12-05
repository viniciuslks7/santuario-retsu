import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FORTRESS_ENTRY } from '../../../lib/fortressPosition'
import { duneSegments, duneSurfaceHeight } from '../../../lib/dunes'
import { useStoneTexture } from '../../../lib/useStoneTexture'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { BRONZE, DARK_STONE, StoneInstances, StoneLantern } from '../WorldDetails'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'

const [X, Z] = FORTRESS_ENTRY
const SANDSTONE = ['#666458', '#797062', '#827766', '#57594f']

function archMasonry() {
  const pieces: SceneryPiece[] = []
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      pieces.push({ position: [side * 1.37, row * .43 + .13, -.02], scale: [.75, .41, 1.24], color: SANDSTONE[row % 4] })
      pieces.push({ position: [side * (2.1 + (row % 2 ? .1 : -.04)), row * .37 + .10, -.63],
        scale: [1.04, .355, .85], color: SANDSTONE[(row + 2) % 4] })
      if (row < 3) pieces.push({ position: [side * 2.96, row * .31 + .035, -.65],
        scale: [.71, .296, .84], color: SANDSTONE[(row + side + 4) % 4] })
    }
  }
  for (let i = 0; i < 11; i++) {
    const angle = (i + .5) / 11 * Math.PI
    const keystone = i === 5
    pieces.push({
      position: [Math.cos(angle) * 1.37, 1.96 + Math.sin(angle) * 1.37, -.05],
      rotation: [0, 0, angle + Math.PI / 2],
      scale: [keystone ? .5 : .405, keystone ? .84 : .68, keystone ? 1.29 : 1.16],
      color: SANDSTONE[i % 4],
    })
  }
  return pieces
}

const ARCH_MASONRY = archMasonry()
const MENHIR_INSCRIPTIONS: SceneryPiece[] = Array.from({ length: 12 }, (_, i) => {
  const angle = i / 12 * Math.PI * 2
  return {
    position: [Math.cos(angle) * .33, 2.07 + Math.sin(angle) * .33, .42],
    rotation: [0, 0, angle], scale: [i % 3 === 0 ? .115 : .065, .013, .027],
  }
})

function Paving({ segments }: { segments: number }) {
  const slabs = useMemo(() => {
    const pieces: SceneryPiece[] = []
    for (let row = 0; row < 18; row++) {
      const z = Z + .9 + row * .71
      const curve = Math.sin(row * .135) * -1.08
      for (let lane = -1; lane <= 1; lane++) {
        const x = X + curve + lane * .9 + Math.sin(row * 2.32 + lane) * .09
        if (row > 11 && (row + lane * 3) % 4 === 0) continue
        const height = duneSurfaceHeight(x, z, segments)
        const gradient = (duneSurfaceHeight(x, z + .25, segments) - duneSurfaceHeight(x, z - .25, segments)) * 2
        pieces.push({
          position: [x, height + .016 - (row > 10 ? .048 : 0), z],
          scale: [.85 - (row % 3) * .08, .12, .60 + Math.cos(lane * 3 + row) * .07],
          rotation: [-Math.atan(gradient), Math.sin(lane + row * 2.2) * .09, 0],
          color: SANDSTONE[(row + lane + 4) % 4],
        })
      }
    }
    return pieces
  }, [segments])
  const stone = useStoneTexture()
  return <SceneryInstances pieces={slabs} receiveShadow>
    <boxGeometry />
    <meshStandardMaterial roughness={.97} bumpMap={stone} bumpScale={.055} />
  </SceneryInstances>
}

export function LibraryApproach() {
  const segments = useExperienceSettings((state) => duneSegments(state.quality === 'cinematic'))
  const reducedMotion = useExperienceSettings((state) => state.reducedMotion)
  const stone = useStoneTexture()
  const glow = useRef<MeshStandardMaterial>(null)
  const block = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 1, .06), [])
  const base = duneSurfaceHeight(X, Z, segments)

  useEffect(() => () => block.dispose(), [block])

  useFrame(({ clock }) => {
    if (glow.current && !reducedMotion) glow.current.emissiveIntensity = .55 + Math.sin(clock.elapsedTime * .75) * .13
  })

  return <group name="Passagem sob a Biblioteca">
    <Paving segments={segments} />
    {[-1, 1].map((side) => {
      const x = X + side * 2.52
      const z = Z + 2.35
      return <StoneLantern key={side} position={[x, duneSurfaceHeight(x, z, segments) - .04, z]} scale={.86} />
    })}
    <pointLight position={[X + 1.45, base + 2.14, Z + 2.26]} color="#ffd5aa" intensity={15} decay={2} distance={9} />
    <group position={[X, base, Z]}>
      <SceneryInstances pieces={ARCH_MASONRY} castShadow receiveShadow>
        <primitive attach="geometry" object={block} />
        <meshStandardMaterial color="#c3b9a1" bumpMap={stone} bumpScale={.093} roughness={.93} emissive="#68543f" emissiveIntensity={.19} />
      </SceneryInstances>
      <mesh position={[0, 1.37, -.51]} castShadow receiveShadow>
        <boxGeometry args={[2.12, 2.91, .24]} />
        <meshStandardMaterial color="#213030" bumpMap={stone} bumpScale={.13} roughness={.96} emissive="#25332e" emissiveIntensity={.18} />
      </mesh>
      <StoneInstances pieces={[-.73, -.26, .26, .73].map((x, index) => ({
        position: [x, 1.28, -.34], scale: [.026, 2.55, .042], color: index === 1 ? '#576759' : DARK_STONE,
      }))} />
      <mesh position={[0, 2.09, -.31]}>
        <torusGeometry args={[.23, .026, 6, 24]} />
        <meshStandardMaterial ref={glow} color="#b6d0ad" emissive="#86b798" emissiveIntensity={.55} metalness={.56} roughness={.46} />
      </mesh>
      <group position-z={-.725}>
        <StoneInstances pieces={MENHIR_INSCRIPTIONS} color={BRONZE} />
      </group>
      <mesh position={[0, 3.35, .58]} rotation-z={Math.PI / 4}>
        <boxGeometry args={[.3, .3, .11]} />
        <meshStandardMaterial color={BRONZE} roughness={.58} metalness={.59} />
      </mesh>
      <mesh position={[0, 2.77, -.58]} castShadow>
        <boxGeometry args={[1.78, .37, .34]} />
        <meshStandardMaterial color={DARK_STONE} roughness={.93} />
      </mesh>
    </group>
  </group>
}
