import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { DoubleSide, type MeshBasicMaterial } from 'three'
import { useWalkTiles } from '../walkBatches'
import { skyLight } from '../../../lib/storm'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { Parts } from '../paintedParts'

type Builder = (frame: Parts, paper: Parts, compact: boolean) => void

export function Lacquer({ build, compact }: { build: Builder; compact: boolean }) {
  const flame = useRef<MeshBasicMaterial>(null)
  const still = useExperienceSettings((s) => s.reducedMotion)
  const [timber, lamps] = useMemo(() => {
    const frame = new Parts(), paper = new Parts()
    build(frame, paper, compact)
    return [frame.merge(), paper.merge()]
  }, [build, compact])
  const wood = useWalkTiles(timber, 72)
  useEffect(() => () => { timber.dispose(); lamps.dispose() }, [timber, lamps])
  useFrame(({ clock }) => {
    const flicker = still ? 0 : .041 * Math.sin(clock.elapsedTime * 3.4) + .021 * Math.sin(clock.elapsedTime * 6.7)
    flame.current?.color.setScalar(.58 + skyLight.lamps * (.71 + flicker))
  })
  return <>
    <mesh ref={wood} geometry={timber} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.72} emissive="#371606" emissiveIntensity={.15} />
    </mesh>
    <mesh geometry={lamps}>
      <meshBasicMaterial ref={flame} vertexColors toneMapped={false} />
    </mesh>
  </>
}
