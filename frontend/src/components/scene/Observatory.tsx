import { useMemo, useRef, useState } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { duneHeight } from '../../lib/dunes'
import { getGlowTexture } from '../../lib/particleTextures'
import { makeBufferGeometry } from '../../lib/makeBufferGeometry'
import { GeometryAttachment } from './GeometryAttachment'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useObservatory } from '../../store/useObservatory'
import { ConstellationField } from './telescope/ConstellationField'
import { InscriptionField } from './telescope/InscriptionField'
import { ObjectiveGlass } from './telescope/ObjectiveGlass'

const SITE: [number, number, number] = [-3, duneHeight(-3, -21), -21]
const BRONZE = '#b08953'
const GILT = '#e7bf7c'
const PATINA = '#55766f'
const VERDIGRIS = '#416962'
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
    return makeBufferGeometry(new Float32Array(positions))
  }, [radius, count])
  return <lineSegments>
    <GeometryAttachment geometry={ticks} />
    <lineBasicMaterial color={GILT} />
  </lineSegments>
}

/** A pierced bronze band carries the index around the meridian. Its rails
 * and inspection windows are cut from a single piece of metal. */
function MeridianBand() {
  const band = useMemo(() => {
    const outer = 2.35, inner = 2.12
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false)
    const bore = new THREE.Path()
    bore.absarc(0, 0, inner, 0, Math.PI * 2, true)
    shape.holes.push(bore)
    for (let i = 0; i < 24; i++) {
      // The small openings sit between the graduated lips, leaving a bridge
      // at each division. Longer arcs would weaken the instrument's yoke.
      const mid = i * Math.PI / 12
      const slot = new THREE.Path()
      const outline = [[2.295, -.066], [2.295, 0], [2.295, .066], [2.175, .066], [2.175, 0], [2.175, -.066]]
      outline.forEach(([radius, angle], j) => {
        const x = Math.cos(mid + angle) * radius, y = Math.sin(mid + angle) * radius
        if (j === 0) slot.moveTo(x, y)
        else slot.lineTo(x, y)
      })
      slot.closePath()
      shape.holes.push(slot)
    }
    return shape
  }, [])
  return <group name="Meridiano vazado">
    <mesh castShadow position-z={-.04}>
      <extrudeGeometry args={[band, { depth: .09, bevelEnabled: false, curveSegments: 64 }]} />
      <meshStandardMaterial color={VERDIGRIS} metalness={.54} roughness={.54} />
    </mesh>
    <Ring radius={2.36} thickness={.029} color={GILT} />
    <Ring radius={2.12} thickness={.027} color={BRONZE} />
    <group position-z={.056}><Graduations radius={2.35} count={96} /></group>
  </group>
}

function CompassRose() {
  const faces = useMemo(() => {
    const vertices: number[] = [], colors: number[] = []
    const dark = new THREE.Color('#58746c'), light = new THREE.Color('#c6aa76')
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8
      const inner = i % 2 ? 1.1 : 1.18, outer = i % 4 === 0 ? 2.17 : i % 2 ? 1.56 : 1.93
      const point = (r: number, t: number) => [Math.sin(t) * r, Math.cos(t) * r, .019]
      const tip = point(outer, angle), root = point(inner, angle)
      vertices.push(...root, ...tip, ...point(inner, angle - .16), ...root, ...point(inner, angle + .16), ...tip)
      for (const tint of [light, dark]) for (let j = 0; j < 3; j++) colors.push(...tint.toArray())
    }
    return makeBufferGeometry(new Float32Array(vertices), { color: new THREE.Float32BufferAttribute(colors, 3) })
  }, [])
  return <mesh name="Rosa dos rumos em bronze">
    <GeometryAttachment geometry={faces} />
    <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
  </mesh>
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
      <MeridianBand />
      <group rotation-x={Math.PI / 2}><Ring radius={2.19} thickness={.09} /></group>
      <group ref={wheel} rotation={[.29, .8, -.28]}>
        <Ring radius={2} thickness={.072} color={GILT} />
        <group rotation={[.86, .42, .12]}><Ring radius={1.94} thickness={.055} color={PATINA} /></group>
        <mesh position-y={2}><icosahedronGeometry args={[.2]} /><meshStandardMaterial color="#ffe8a2" emissive="#e4ac64" emissiveIntensity={.65} /></mesh>
      </group>
      <group rotation={[1.02, 0, -.45]}>
        <mesh castShadow><latheGeometry args={[spyglass, 40]} /><meshStandardMaterial color={BRONZE} metalness={.66} roughness={.34} /></mesh>
        <group position-y={1.81} rotation-x={-Math.PI / 2}>
          <ObjectiveGlass registered={recovered} />
          <Ring radius={.491} thickness={.047} color={GILT} />
        </group>
        {[[1.42, .45], [.46, .378], [-.4, .32], [-1.14, .25]].map(([height, radius]) =>
          <group key={height} position-y={height} rotation-x={Math.PI / 2}><Ring radius={radius} thickness={.034} color={GILT} /></group>)}
        <mesh position-y={-.05}><cylinderGeometry args={[.52, .52, .23, 24]} /><meshStandardMaterial color={PATINA} roughness={.49} metalness={.62} /></mesh>
      </group>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[.075, .075, 4.67, 12]} />
        <meshStandardMaterial color={BRONZE} metalness={.67} roughness={.38} /></mesh>
      {[-1, 1].map((side) => <mesh key={side} position-x={side * 2.32} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[.23, .21, .22, 12]} /><meshStandardMaterial color={GILT} metalness={.7} roughness={.37} />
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
      <CompassRose />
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

/** The outdoor charts and the magnified focal plane use the same catalogue. */
export function NightConstellations() {
  const completed = useObservatory((s) => s.completed)
  const viewing = useObservatory((s) => s.viewing)
  const inscription = useObservatory((s) => s.inscription)
  const tracing = useObservatory((s) => s.tracing)
  if (viewing && inscription) return <InscriptionField key={viewing} id={viewing} />
  if (viewing) return <ConstellationField key={viewing} id={viewing} lens tracing={tracing} />
  return completed.map((id) => <ConstellationField key={id} id={id} />)
}
