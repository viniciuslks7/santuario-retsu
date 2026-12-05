// frontend/src/components/scene/RaptorBirds.tsx
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { createRaptorGeometry } from '../../lib/raptorGeometry'
import { useShrineStore } from '../../store/useShrineStore'

// Aves de rapina circulando sobre o Shrine (centro da cena). Debandam de vez
// no início da tempestade do juramento (stormPhase 'raging') — a fauna foge
// da tormenta — e nunca voltam, mesmo padrão de stormPhase nunca retornar a
// 'idle' na mesma visita.

const CENTER = new THREE.Vector3(0, 0, 0)
const BANK_AMOUNT = 0.35
/** duração da debandada: raio e altura crescem em ease-out até a ave sumir de vista */
const FLEE_SECONDS = 5
const BODY_COLOR = new THREE.Color('#1c140d')

interface RaptorSeed {
  radius: number
  height: number
  /** rad/s — sinal define sentido do círculo (horário/anti-horário) */
  angularSpeed: number
  phase: number
  /** rad/s do bobbing vertical (amplitude fixa em 0.6, ver useFrame) */
  bob: number
}

const SEEDS: RaptorSeed[] = [
  { radius: 14, height: 15.5, angularSpeed: 0.18, phase: 0, bob: 0.6 },
  { radius: 19, height: 13, angularSpeed: -0.14, phase: 2.4, bob: 0.9 },
  { radius: 16.5, height: 17, angularSpeed: 0.21, phase: 4.6, bob: 0.4 },
]

function Raptor({
  seed,
  geometry,
  fleeStartRef,
}: {
  seed: RaptorSeed
  geometry: ReturnType<typeof createRaptorGeometry>
  fleeStartRef: React.RefObject<number | null>
}) {
  const flightRef = useRef<THREE.Group>(null)
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const target = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }) => {
    const bird = flightRef.current
    if (!bird || !bird.visible) return
    const t = clock.elapsedTime
    const angle = seed.phase + t * seed.angularSpeed

    let radius = seed.radius
    let height = seed.height + Math.sin(t * seed.bob + seed.phase) * 0.6

    const fleeStart = fleeStartRef.current
    if (fleeStart !== null) {
      const elapsed = t - fleeStart
      if (elapsed > FLEE_SECONDS) {
        bird.visible = false
        return
      }
      // ease-out: acelera pra fora rápido no início, suaviza perto do fim
      const k = 1 - Math.pow(1 - Math.min(elapsed / FLEE_SECONDS, 1), 3)
      radius += k * 60
      height += k * 40
    }

    const x = CENTER.x + radius * Math.cos(angle)
    const z = CENTER.z + radius * Math.sin(angle)
    bird.position.set(x, height, z)

    // tangente da trajetória circular = direção de voo; dirSign carrega o
    // sentido do círculo (sinal de angularSpeed)
    const dirSign = Math.sign(seed.angularSpeed) || 1
    target.set(x - Math.sin(angle) * dirSign, height, z + Math.cos(angle) * dirSign)
    bird.lookAt(target)
    // banking: inclina na curva (curvatura ~constante enquanto circula calma;
    // na fuga o raio cresce mas o ângulo fixo ainda lê bem — sem precisar variar por frame)
    bird.rotateZ(-dirSign * BANK_AMOUNT)
    const glide = THREE.MathUtils.smoothstep(Math.sin(t * .83 + seed.phase), -.12, .38)
    const bend = .10 + Math.sin(t * 12 + seed.phase * 2) * .43 * (fleeStart === null ? glide : 1)
    if (right.current) right.current.rotation.z = bend
    if (left.current) left.current.rotation.z = -bend
  })

  return (
    <group ref={flightRef} scale={.63}>
      <mesh geometry={geometry.body}>
        <meshStandardMaterial color={BODY_COLOR} roughness={.92} side={THREE.DoubleSide} />
      </mesh>
      <group ref={right} position-x={.17}>
        <mesh geometry={geometry.wing}><meshStandardMaterial color={BODY_COLOR} roughness={.92} side={THREE.DoubleSide} /></mesh>
      </group>
      <group ref={left} position-x={-.17}>
        <mesh geometry={geometry.wing} scale-x={-1}><meshStandardMaterial color={BODY_COLOR} roughness={.92} side={THREE.DoubleSide} /></mesh>
      </group>
    </group>
  )
}

export function RaptorBirds() {
  const geometry = useMemo(() => createRaptorGeometry(), [])
  const stormPhase = useShrineStore((s) => s.stormPhase)
  const clock = useThree((s) => s.clock)
  const fleeStartRef = useRef<number | null>(null)

  useEffect(() => () => { geometry.body.dispose(); geometry.wing.dispose() }, [geometry])

  useEffect(() => {
    if (stormPhase === 'raging' && fleeStartRef.current === null) {
      fleeStartRef.current = clock.elapsedTime
    }
  }, [stormPhase, clock])

  if (stormPhase === 'done') return null

  return (
    <>
      {SEEDS.map((seed, i) => (
        <Raptor key={i} seed={seed} geometry={geometry} fleeStartRef={fleeStartRef} />
      ))}
    </>
  )
}
