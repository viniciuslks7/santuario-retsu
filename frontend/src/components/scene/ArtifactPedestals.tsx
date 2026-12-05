import { useStoneTexture } from '../../lib/useStoneTexture'
import { ARTIFACT_SEEDS, pedestalPosition } from '../../lib/artifacts'
import { useExpedition } from '../../store/useExpedition'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { SceneryInstances, type SceneryPiece } from './SceneryInstances'
import { BRONZE, DARK_STONE } from './WorldDetails'

const pedestals = ARTIFACT_SEEDS.map((seed) => {
  const position = pedestalPosition(seed.order)
  return { seed, position, yaw: Math.atan2(position[0], position[2]) }
})

function placement({ position, yaw }: typeof pedestals[number], x: number, y: number, z: number, roll = 0): SceneryPiece {
  return {
    position: [position[0] + Math.cos(yaw) * x + Math.sin(yaw) * z, y, position[2] - Math.sin(yaw) * x + Math.cos(yaw) * z],
    rotation: [0, yaw, roll],
  }
}

const plinths = pedestals.map((pedestal) => placement(pedestal, 0, .55, 0))
const stems = pedestals.map((pedestal) => placement(pedestal, 0, 1.03, 0))
const collars = pedestals.map((pedestal) => placement(pedestal, 0, 1.45, 0))
const caps = pedestals.map((pedestal) => placement(pedestal, 0, 1.63, 0))
const inlays = pedestals.flatMap((pedestal) => [-1, 1].map((side) => placement(pedestal, side * .44, 1.02, .54, side * -.12)))
const marks = pedestals.flatMap((pedestal) => Array.from({ length: pedestal.seed.order }, (_, index) => {
  return placement(pedestal, (index - (pedestal.seed.order - 1) / 2) * .062, .78, .72)
}))

/** Cada tipo de peça compartilha a geometria e o material dos nove pedestais. */
export function ArtifactPedestals() {
  const texture = useStoneTexture()
  return <>
    <SceneryInstances pieces={plinths} castShadow receiveShadow>
      <cylinderGeometry args={[1.02, 1.15, .25, 8]} />
      <meshStandardMaterial color="#575e50" roughness={.95} bumpMap={texture} bumpScale={.07} />
    </SceneryInstances>
    <SceneryInstances pieces={stems} castShadow receiveShadow>
      <cylinderGeometry args={[.59, .83, .83, 8]} />
      <meshStandardMaterial color={DARK_STONE} roughness={.85} bumpMap={texture} bumpScale={.085} />
    </SceneryInstances>
    <SceneryInstances pieces={collars}>
      <cylinderGeometry args={[.74, .61, .15, 8]} />
      <meshStandardMaterial color={BRONZE} metalness={.65} roughness={.48} />
    </SceneryInstances>
    <SceneryInstances pieces={caps} castShadow>
      <cylinderGeometry args={[.91, .75, .22, 8]} />
      <meshStandardMaterial color="#596153" roughness={.8} bumpMap={texture} bumpScale={.06} />
    </SceneryInstances>
    <SceneryInstances pieces={inlays}>
      <boxGeometry args={[.035, .65, .035]} />
      <meshStandardMaterial color={BRONZE} metalness={.6} roughness={.45} />
    </SceneryInstances>
    <SceneryInstances pieces={marks}>
      <boxGeometry args={[.023, .09, .018]} />
      <meshStandardMaterial color={BRONZE} roughness={.6} metalness={.4} />
    </SceneryInstances>
  </>
}

export function PedestalLights() {
  const cinematic = useExperienceSettings((s) => s.quality === 'cinematic')
  const selected = useShrineStore((s) => s.selectedSibling ?? s.hoveredSibling)
  const active = useExpedition((s) => !s.free && s.started ? s.active : null)
  if (cinematic) return pedestals.map(({ seed, position }) => <pointLight key={seed.id}
    position={[position[0], 3, position[2]]} color={seed.color} intensity={2.5} distance={5} decay={2} />)

  const focused = pedestals.find(({ seed }) => seed.id === (selected ?? active))
  const [x, , z] = focused?.position ?? [0, 0, 0]
  return <pointLight position={[x, 3, z]} color={focused?.seed.color ?? '#ffffff'} intensity={focused ? 2.5 : 0} distance={5} decay={2} />
}
