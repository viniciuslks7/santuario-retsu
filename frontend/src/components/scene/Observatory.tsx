import { useMemo, useRef, useState } from 'react'
import { Billboard, Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CONSTELLATIONS } from '../../data/constellations'
import { INSCRIPTION_HEIGHT, INSCRIPTION_WIDTH, LYANA_FRAGMENTS } from '../../data/lyana'
import { duneHeight } from '../../lib/dunes'
import { getGlowTexture, getSparkTexture } from '../../lib/particleTextures'
import { LENS_EYE, SKY_DIRECTIONS, STAR_DISTANCE } from '../../lib/skyDirections'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { traceCount, useObservatory, type ConstellationId } from '../../store/useObservatory'
import { SkyTracePoint } from './SkyTracePoint'

const SITE: [number, number, number] = [-3, duneHeight(-3, -21), -21]
const BRONZE = '#b08953'
const GILT = '#e7bf7c'
const PATINA = '#55766f'
const steps = [
  [3.85, -1.35], [3.85, .18], [3.76, .25], [3.23, .25], [3.23, .55],
  [3.16, .62], [2.66, .62], [2.66, .94], [2.58, 1.02], [0, 1.02],
].map(([r, y]) => new THREE.Vector2(r, y))
const mountProfile = [
  [1.12, 1.02], [1.12, 1.17], [.93, 1.28], [.66, 1.35], [.44, 1.85],
  [.44, 2.1], [.8, 2.23], [.8, 2.37], [.36, 2.45], [.27, 2.85], [0, 2.85],
].map(([r, y]) => new THREE.Vector2(r, y))
const spyglass = [
  [.19, -1.67], [.19, -1.45], [.13, -1.42], [.13, -1.13], [.26, -1.13],
  [.26, -.4], [.33, -.4], [.33, .45], [.42, .47], [.42, 1.42], [.54, 1.46],
  [.54, 1.78], [.48, 1.83],
].map(([r, y]) => new THREE.Vector2(r, y))

function Ring({ radius, thickness, color = BRONZE }: { radius: number; thickness: number; color?: string }) {
  return <mesh castShadow>
    <torusGeometry args={[radius, thickness, 8, 64]} />
    <meshStandardMaterial color={color} metalness={.68} roughness={.34} />
  </mesh>
}

/** One line batch for the graduations engraved into either a compass or meridian. */
function Graduations({ radius, count }: { radius: number; count: number }) {
  const ticks = useMemo(() => {
    const positions: number[] = []
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count
      const inner = radius - (i % 4 === 0 ? .25 : .11)
      const x = Math.cos(angle), y = Math.sin(angle)
      positions.push(inner * x, inner * y, 0, radius * x, radius * y, 0)
    }
    return new Float32Array(positions)
  }, [radius, count])
  return <lineSegments>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[ticks, 3]} /></bufferGeometry>
    <lineBasicMaterial color={GILT} />
  </lineSegments>
}

function Armillary() {
  const wheel = useRef<THREE.Group>(null)
  const moving = !useExperienceSettings((s) => s.reducedMotion)
  const recovered = useObservatory((s) => s.completed.length)
  useFrame((_, dt) => {
    if (moving && wheel.current) wheel.current.rotation.y += Math.min(dt, .06) * .18
  })
  return <group position-y={4.76}>
    <group rotation-y={.72}>
      <Ring radius={2.26} thickness={.12} color={PATINA} />
      <Graduations radius={2.17} count={72} />
      <group rotation-x={Math.PI / 2}><Ring radius={2.19} thickness={.09} /></group>
      <group ref={wheel} rotation={[.29, .8, -.28]}>
        <Ring radius={2} thickness={.072} color={GILT} />
        <group rotation={[.86, .42, .12]}><Ring radius={1.94} thickness={.055} color={PATINA} /></group>
        <mesh position-y={2}><icosahedronGeometry args={[.2]} /><meshStandardMaterial color="#ffe8a2" emissive="#e4ac64" emissiveIntensity={.65} /></mesh>
      </group>
      <group rotation={[1.02, 0, -.45]}>
        <mesh castShadow><latheGeometry args={[spyglass, 24]} /><meshStandardMaterial color={BRONZE} metalness={.66} roughness={.34} /></mesh>
        <mesh position-y={1.79} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[.47, 24]} /><meshStandardMaterial color="#bde8dc" emissive="#7cd3ce" emissiveIntensity={.55 + recovered * .25} metalness={.44} roughness={.14} />
        </mesh>
        <mesh position-y={-.05}><cylinderGeometry args={[.52, .52, .23, 24]} /><meshStandardMaterial color={PATINA} roughness={.49} metalness={.62} /></mesh>
      </group>
      {[-1, 1].map((side) => <mesh key={side} position-x={side * 2.26}>
        <icosahedronGeometry args={[.19, 1]} /><meshStandardMaterial color={GILT} metalness={.7} roughness={.37} />
      </mesh>)}
    </group>
  </group>
}

export function Observatory() {
  const [hovered, setHovered] = useState(false)
  const glow = useMemo(() => getGlowTexture(), [])
  useCursor(hovered)
  return <group name="Observatório do santuário" position={SITE}
    onPointerOver={(event) => { event.stopPropagation(); setHovered(true) }}
    onPointerOut={() => setHovered(false)}
    onClick={(event) => {
      if (event.delta >= 4) return
      event.stopPropagation()
      setHovered(false)
      useObservatory.getState().open()
    }}>
    <mesh castShadow receiveShadow><latheGeometry args={[steps, 12]} /><meshStandardMaterial color="#576459" roughness={.88} flatShading /></mesh>
    <mesh castShadow><latheGeometry args={[mountProfile, 16]} /><meshStandardMaterial color={PATINA} metalness={.46} roughness={.56} /></mesh>
    <group position-y={1.035} rotation-x={-Math.PI / 2}>
      <Ring radius={2.29} thickness={.042} color={GILT} />
      <Graduations radius={2.17} count={48} />
      <mesh position-z={.003}>
        <planeGeometry args={[4.4, 4.4]} /><meshBasicMaterial color="#d7b078" map={glow} transparent opacity={.37} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
    <Armillary />
    <mesh position-y={4.76} visible={false}><sphereGeometry args={[2.35, 10, 8]} /></mesh>
    {hovered && <Html center position-y={7.55} style={{ pointerEvents: 'none' }}>
      <span className="border border-amber-200/45 bg-stone-950/90 px-3 py-2 text-sm whitespace-nowrap text-amber-100">Abrir a carta celeste</span>
    </Html>}
  </group>
}

function SkyDrawing({ id, tracing = false }: { id: ConstellationId; tracing?: boolean }) {
  const constellation = CONSTELLATIONS[id]
  const focused = useObservatory((s) => !tracing && s.viewing === id ? s.starIndex : -1)
  const count = useObservatory((s) => tracing ? traceCount(s, id) : constellation.stars.length)
  const stars = useMemo(() => {
    const dir = new THREE.Vector3(...SKY_DIRECTIONS[id]).normalize()
    const right = dir.clone().cross(new THREE.Vector3(0, 1, 0)).normalize()
    const up = right.clone().cross(dir)
    const points = constellation.stars.map(({ x, y }) => new THREE.Vector2(x, -y * .85))
    const bounds = new THREE.Box2().setFromPoints(points)
    const center = bounds.getCenter(new THREE.Vector2())
    const extent = bounds.getSize(new THREE.Vector2())
    const scale = 28 / Math.max(extent.x, extent.y)
    return points.map((p) => dir.clone().multiplyScalar(STAR_DISTANCE)
      .addScaledVector(right, (p.x - center.x) * scale)
      .addScaledVector(up, (p.y - center.y) * scale))
  }, [id, constellation])
  const pointPositions = useMemo(() => new Float32Array(stars.flatMap((p) => p.toArray())), [stars])
  const pairs = useMemo(() => new Float32Array(stars.slice(1).flatMap((p, i) => [...stars[i].toArray(), ...p.toArray()])), [stars])
  const sprite = useMemo(() => getSparkTexture(), [])
  return <group name={constellation.name}>
    {tracing && stars.map((position, index) => <SkyTracePoint key={constellation.stars[index].name} position={position}
      name={constellation.stars[index].name} index={index} lit={index < count}
      finished={count === stars.length} color={constellation.color} />)}
    {stars[focused] && <Billboard position={stars[focused]}>
      <mesh>
        <ringGeometry args={[1.12, 1.25, 56]} />
        <meshBasicMaterial color={constellation.color} transparent opacity={.86} fog={false} toneMapped={false} depthWrite={false} />
      </mesh>
    </Billboard>}
    <lineSegments>
      <bufferGeometry drawRange={{ start: 0, count: Math.max(0, 2 * (count - 1)) }}>
        <bufferAttribute attach="attributes-position" args={[pairs, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={constellation.color} transparent opacity={.78} fog={false} depthWrite={false} toneMapped={false} />
    </lineSegments>
    <points>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pointPositions, 3]} /></bufferGeometry>
      <pointsMaterial size={4.3} map={sprite} color="#fff8e8" transparent depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} />
    </points>
  </group>
}

/** Mounted inside DesertEnvironment's night sky so dusk, cycle and time overrides agree. */
export function NightConstellations() {
  const completed = useObservatory((s) => s.completed)
  const viewing = useObservatory((s) => s.viewing)
  const inscription = useObservatory((s) => s.inscription)
  const tracing = useObservatory((s) => s.tracing)
  if (viewing && inscription) return <InscriptionProjection key={viewing} id={viewing} />
  if (viewing && tracing) return <SkyDrawing key={viewing + '-trace'} id={viewing} tracing />
  return completed.map((id) => <SkyDrawing key={id} id={id} />)
}

function InscriptionProjection({ id }: { id: ConstellationId }) {
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const lines = useRef<THREE.BufferGeometry>(null)
  const points = useRef<THREE.BufferGeometry>(null)
  const elapsed = useRef(0)
  const sprite = useMemo(() => getSparkTexture(), [])
  const plate = useMemo(() => {
    const center = new THREE.Vector3(...SKY_DIRECTIONS[id]).multiplyScalar(STAR_DISTANCE)
    const sight = center.clone().sub(new THREE.Vector3(...LENS_EYE)).normalize()
    const right = sight.clone().cross(new THREE.Vector3(0, 1, 0)).normalize()
    const up = right.clone().cross(sight)
    const scale = 40 / INSCRIPTION_WIDTH
    const stars: number[] = []
    const segments: number[] = []
    const colors: number[] = []
    const ranges = [{ stars: 0, lines: 0 }]
    for (const { chart, stars: fragment } of LYANA_FRAGMENTS) {
      const color = new THREE.Color(CONSTELLATIONS[chart].color).toArray()
      const vertices = fragment.map(([, x, y]) => center.clone()
        .addScaledVector(right, (x - INSCRIPTION_WIDTH / 2) * scale)
        .addScaledVector(up, (INSCRIPTION_HEIGHT / 2 - y) * scale)
        .toArray())
      for (const vertex of vertices) stars.push(...vertex)
      for (let index = 1; index < vertices.length; index++) {
        segments.push(...vertices[index - 1], ...vertices[index])
        colors.push(...color, ...color)
      }
      ranges.push({ stars: stars.length / 3, lines: segments.length / 3 })
    }
    return {
      stars: new Float32Array(stars),
      linePositions: new Float32Array(segments),
      lineColors: new Float32Array(colors),
      ranges,
    }
  }, [id])
  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, .05)
    const count = reducedMotion ? LYANA_FRAGMENTS.length : Math.min(LYANA_FRAGMENTS.length, 1 + Math.floor(elapsed.current / .12))
    const range = plate.ranges[count]
    lines.current?.setDrawRange(0, range.lines)
    points.current?.setDrawRange(0, range.stars)
  })
  return <group name="Inscrição celeste de Lyana">
    <lineSegments>
      <bufferGeometry ref={lines}>
        <bufferAttribute attach="attributes-position" args={[plate.linePositions, 3]} />
        <bufferAttribute attach="attributes-color" args={[plate.lineColors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial vertexColors toneMapped={false} fog={false} transparent opacity={.9} />
    </lineSegments>
    <points>
      <bufferGeometry ref={points}><bufferAttribute attach="attributes-position" args={[plate.stars, 3]} /></bufferGeometry>
      <pointsMaterial size={4.6} map={sprite} color="#fff5d6" toneMapped={false} fog={false} depthWrite={false} transparent blending={THREE.AdditiveBlending} />
    </points>
  </group>
}
