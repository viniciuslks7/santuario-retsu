import { RoundedBox } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { INVESTIGATION_IDS, INVESTIGATIONS, type InvestigationId } from '../../../data/investigations'

const SLOTS: Record<InvestigationId, { x: number; seal: string }> = {
  belfry: { x: -1.39, seal: '#d89b4f' },
  palimpsest: { x: 0, seal: '#dec796' },
  cistern: { x: 1.39, seal: '#72c2ad' },
}
const WORKTOP: [number, number, number] = [0, 2.29, 1.04]
const FITTED: [number, number, number] = [0, 0, .09]
const LIFTED: [number, number, number] = [0, .39, .33]
const BRASS = '#9b794c'
const WOOD = '#5d5142'

function CopperPlate() {
  return <>
    <mesh rotation-x={Math.PI / 2}>
      <cylinderGeometry args={[.295, .310, .10, 8]} />
      <meshStandardMaterial color="#b38b5a" metalness={.54} roughness={.43} />
    </mesh>
    <mesh position-z={.055}>
      <ringGeometry args={[.17, .187, 8]} />
      <meshStandardMaterial color="#d5ae70" metalness={.5} roughness={.47} />
    </mesh>
    <mesh position-z={.062} rotation-z={Math.PI / 4}>
      <boxGeometry args={[.16, .16, .028]} />
      <meshStandardMaterial color="#735842" metalness={.44} roughness={.61} />
    </mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * .247, 0, .047]}>
      <sphereGeometry args={[.031, 7, 5]} />
      <meshStandardMaterial color="#e0b87b" metalness={.53} roughness={.42} />
    </mesh>)}
  </>
}

function BlankPage() {
  return <>
    <RoundedBox args={[.795, .464, .048]} radius={.021} smoothness={2}>
      <meshStandardMaterial color="#e3c994" roughness={.91} />
    </RoundedBox>
    <mesh position={[.33, .019, .028]} rotation-z={-.09}>
      <boxGeometry args={[.071, .38, .013]} />
      <meshStandardMaterial color="#ae9069" roughness={.87} />
    </mesh>
    <mesh position={[.37, 0, .019]} rotation-z={-.06}>
      <cylinderGeometry args={[.036, .028, .45, 8]} />
      <meshStandardMaterial color="#dac08f" roughness={.89} />
    </mesh>
    <mesh position={[-.37, .005, .009]} rotation-z={.045}>
      <cylinderGeometry args={[.031, .034, .462, 8]} />
      <meshStandardMaterial color="#dbc4a4" roughness={.89} />
    </mesh>
  </>
}

function WaterRule() {
  return <>
    <RoundedBox args={[.95, .22, .10]} radius={.043} smoothness={2}>
      <meshStandardMaterial color="#9d885e" metalness={.53} roughness={.48} />
    </RoundedBox>
    <mesh position-z={.059}>
      <boxGeometry args={[.64, .082, .024]} />
      <meshStandardMaterial color="#76b5a3" emissive="#4a9484" emissiveIntensity={.37} metalness={.22} roughness={.35} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[(i - 3) * .089, .02, .078]}>
      <boxGeometry args={[.012, i % 3 === 0 ? .098 : .064, .012]} />
      <meshStandardMaterial color="#ece2b3" roughness={.67} />
    </mesh>)}
    {[-1, 1].map((side) => <mesh key={side} position={[.417 * side, 0, .039]}>
      <sphereGeometry args={[.052, 8, 6]} />
      <meshStandardMaterial color="#ceae76" metalness={.51} roughness={.49} />
    </mesh>)}
  </>
}

function Fitting({ id }: { id: InvestigationId }) {
  if (id === 'belfry') return <CopperPlate />
  if (id === 'palimpsest') return <BlankPage />
  return <WaterRule />
}

function SocketBed({ id }: { id: InvestigationId }) {
  if (id === 'belfry') {
    return <group>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[.367, .379, .11, 8]} />
        <meshStandardMaterial color="#9d7a50" metalness={.49} roughness={.56} />
      </mesh>
      <mesh position-z={.057}>
        <circleGeometry args={[.313, 8]} />
        <meshStandardMaterial color="#333e38" metalness={.41} roughness={.67} />
      </mesh>
    </group>
  }
  const parchment = id === 'palimpsest'
  const width = parchment ? .89 : 1.04
  const height = parchment ? .54 : .32
  return <group>
    <RoundedBox args={[width, height, .10]} radius={.049} smoothness={2}>
      <meshStandardMaterial color={BRASS} metalness={.5} roughness={.57} />
    </RoundedBox>
    <mesh position-z={.058}>
      <planeGeometry args={[width - .104, height - .10]} />
      <meshStandardMaterial color={parchment ? '#433c34' : '#344740'} roughness={.76} />
    </mesh>
  </group>
}

function AssemblySocket({ id, placed, reducedMotion, onPlace }: {
  id: InvestigationId
  placed: boolean
  reducedMotion: boolean
  onPlace?: (id: InvestigationId) => void
}) {
  const canvas = useThree((state) => state.gl.domElement)
  const part = useRef<THREE.Group>(null)
  const pilot = useRef<THREE.MeshStandardMaterial>(null)
  const phase = useRef(0)
  const [hovered, setHovered] = useState(false)
  const [initial] = useState(() => ({ position: placed ? FITTED : LIFTED, tilt: placed ? 0 : -.31 }))
  const slot = SLOTS[id]
  const name = INVESTIGATIONS[id].reward
  const interactive = !!onPlace && !placed

  useEffect(() => {
    if (!hovered || !interactive) return
    const previous = canvas.style.cursor
    canvas.style.cursor = 'pointer'
    return () => { canvas.style.cursor = previous }
  }, [canvas, hovered, interactive])

  useFrame((_, delta) => {
    const dt = Math.min(delta, .05)
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5)
    if (!reducedMotion) phase.current += dt
    if (part.current) {
      const position = placed ? FITTED : LIFTED
      const hover = reducedMotion || placed ? 0 : Math.sin(phase.current * 1.95 + slot.x) * .035
      const extraLift = !placed && hovered ? .061 : 0
      part.current.position.y = THREE.MathUtils.lerp(part.current.position.y, position[1] + hover + extraLift, ease)
      part.current.position.z = THREE.MathUtils.lerp(part.current.position.z, position[2], ease)
      part.current.rotation.x = THREE.MathUtils.lerp(part.current.rotation.x, placed ? 0 : -.31, ease)
    }
    if (pilot.current) {
      const target = placed ? 1.16 : hovered ? .64 : .18
      pilot.current.emissiveIntensity = THREE.MathUtils.lerp(pilot.current.emissiveIntensity, target, ease)
    }
  })

  return <group name={name} position={[slot.x, 0, .27]} userData={{ chamberSocket: id }}
    onPointerOver={interactive ? (event) => { event.stopPropagation(); setHovered(true) } : undefined}
    onPointerOut={interactive ? () => setHovered(false) : undefined}
    onClick={interactive ? (event) => {
      if (event.delta > 5) return
      event.stopPropagation()
      setHovered(false)
      onPlace(id)
    } : undefined}>
    <SocketBed id={id} />
    <mesh position={[0, -.351, .113]}>
      <cylinderGeometry args={[.065, .073, .042, 8]} />
      <meshStandardMaterial ref={pilot} color={slot.seal} emissive={slot.seal} emissiveIntensity={placed ? 1.16 : .18}
        roughness={.42} metalness={.42} />
    </mesh>
    <group ref={part} position={initial.position} rotation-x={initial.tilt}>
      <Fitting id={id} />
    </group>
    {interactive && <mesh position={[0, .29, .32]} scale={[1, 1.08, .73]} visible={false} name={'Toque · ' + name}>
      <sphereGeometry args={[.649, 12, 8]} />
    </mesh>}
  </group>
}

export function AssemblyBench({ assembly, reducedMotion, onPlace }: {
  assembly: readonly InvestigationId[]
  reducedMotion: boolean
  onPlace?: (id: InvestigationId) => void
}) {
  return <group name="Bancada dos três encaixes" position={WORKTOP} rotation-x={-.16}>
    <RoundedBox args={[4.31, .82, .31]} radius={.073} smoothness={2}>
      <meshStandardMaterial color={WOOD} roughness={.87} />
    </RoundedBox>
    <RoundedBox args={[4.22, .71, .115]} radius={.053} smoothness={2} position-z={.19}>
      <meshStandardMaterial color="#53665a" metalness={.38} roughness={.61} />
    </RoundedBox>
    {[-.326, .326].map((y) => <mesh key={y} position={[0, y, .25]}>
      <boxGeometry args={[4.15, .024, .021]} />
      <meshStandardMaterial color="#ac8d5a" metalness={.53} roughness={.48} />
    </mesh>)}
    {[-1, 1].map((side) => <group key={side} position-x={side * 1.99}>
      <mesh position={[0, -.28, -.20]} rotation-x={-.63}>
        <boxGeometry args={[.24, .69, .32]} />
        <meshStandardMaterial color="#826849" metalness={.37} roughness={.63} />
      </mesh>
      <mesh position={[0, 0, .259]} rotation-z={Math.PI / 4}>
        <boxGeometry args={[.125, .125, .047]} />
        <meshStandardMaterial color="#af8d5f" metalness={.52} roughness={.52} />
      </mesh>
    </group>)}
    {INVESTIGATION_IDS.map((id) => <AssemblySocket key={id} id={id} placed={assembly.includes(id)}
      reducedMotion={reducedMotion} onPlace={onPlace} />)}
  </group>
}
