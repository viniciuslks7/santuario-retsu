import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { duneHeight } from '../../lib/dunes'
import { playWeaponChime } from '../../lib/weaponAudio'
import { useEchoes } from '../../store/useEchoes'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useShrineStore } from '../../store/useShrineStore'
import type { LandmarkId } from '../../store/useShrineStore'

const LABELS: Record<LandmarkId, string> = {
  gate: 'Ouvir o sino do portão',
  archive: 'Ler as folhas suspensas',
  oasis: 'Tocar a gota de memória',
}
const BRASS = '#c7a465'
const PATINA = '#526f64'
const BELL_PROFILE = [
  [.59, -1.51], [.71, -1.49], [.73, -1.42], [.65, -1.35],
  [.57, -.93], [.52, -.54], [.45, -.36], [.25, -.27], [.07, -.24],
].map(([r, h]) => new THREE.Vector2(r, h))
const DROP_PROFILE = [
  [0, -.55], [.22, -.51], [.34, -.37], [.36, -.16], [.32, .06],
  [.21, .3], [.09, .56], [0, .84],
].map(([r, h]) => new THREE.Vector2(r, h))

function GateBell({ solved, moving }: { solved: boolean; moving: boolean }) {
  const pivot = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (moving && pivot.current) pivot.current.rotation.z = .12 * Math.sin(clock.elapsedTime * 1.55)
  })
  return <group ref={pivot}>
    <mesh position-y={-.11}><torusGeometry args={[.15, .042, 5, 14]} /><meshStandardMaterial color={BRASS} metalness={.55} roughness={.39} /></mesh>
    <mesh><latheGeometry args={[BELL_PROFILE, 26]} /><meshStandardMaterial color={PATINA} metalness={.56} roughness={.43} side={THREE.DoubleSide} /></mesh>
    {[[.51, -.55], [.598, -1.14], [.7, -1.47]].map(([r, y]) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
      <torusGeometry args={[r, .032, 5, 26]} /><meshStandardMaterial color={BRASS} roughness={.4} metalness={.5} />
    </mesh>)}
    <mesh position-y={-1.63}><cylinderGeometry args={[.031, .046, .84, 7]} /><meshStandardMaterial color="#8b5c34" /></mesh>
    <mesh position-y={-2.05} scale={[.18, .27, .18]}><octahedronGeometry /><meshStandardMaterial color="#ffda91" emissive="#ff9e44" emissiveIntensity={solved ? 1.1 : .42} /></mesh>
  </group>
}

// A folded leaf with its gilt edges and hand-ruled lines in the same draw.
function useFolioGeometry() {
  return useMemo(() => {
    const columns = [0, .045, .18, .22, .78, .82, .95, 1]
    const rows = [0, .04, .13, .19, .21, .33, .35, .47, .49, .62, .64, .75, .77, .92, .96, 1]
    const positions: number[] = [], colors: number[] = []
    const paper = new THREE.Color('#eed7a1'), gold = new THREE.Color('#d19742'), ink = new THREE.Color('#775337')
    function vertex(u: number, v: number, tint: THREE.Color) {
      positions.push(u * 1.08, .18 * Math.sin(u * 3) + u * u * .22 + Math.sin(v * Math.PI) * .065, (v - .5) * 1.58)
      colors.push(tint.r, tint.g, tint.b)
    }
    for (let row = 0; row < rows.length - 1; row++) for (let col = 0; col < columns.length - 1; col++) {
      const u = columns[col], v = rows[row], u1 = columns[col + 1], v1 = rows[row + 1]
      const border = row === 0 || row === rows.length - 2 || col === columns.length - 2
      const line = row >= 3 && row <= 11 && row % 2 === 1 && (col === 3 || (row % 4 === 3 && col === 4))
      const tint = border ? gold : line ? ink : paper
      vertex(u, v, tint); vertex(u, v1, tint); vertex(u1, v, tint)
      vertex(u1, v, tint); vertex(u, v1, tint); vertex(u1, v1, tint)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
  }, [])
}

function ArchiveFolio({ solved, moving }: { solved: boolean; moving: boolean }) {
  const paper = useFolioGeometry()
  useEffect(() => () => paper.dispose(), [paper])
  const leaf = useRef<THREE.Mesh>(null), book = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!moving || !book.current || !leaf.current) return
    const t = clock.elapsedTime
    book.current.position.y = Math.sin(t * 1.12) * .1
    leaf.current.rotation.z = .95 + Math.sin(t * .96) * .74
  })
  return <group ref={book} rotation={[.28, .4, 0]}>
    {[-1, 1].map((side) => <group key={side} scale-x={side}>
      <mesh position={[.53, .005, 0]} rotation-z={.19}><boxGeometry args={[1.18, .075, 1.76]} /><meshStandardMaterial color="#813f35" roughness={.8} /></mesh>
      <mesh geometry={paper} position-y={.08}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={.85} /></mesh>
    </group>)}
    <mesh ref={leaf} geometry={paper} position-y={.1} rotation-z={.95}><meshStandardMaterial vertexColors emissive={BRASS} emissiveIntensity={solved ? .38 : .1} side={THREE.DoubleSide} /></mesh>
    <mesh position={[.06, -.38, .88]} rotation-x={.17}><boxGeometry args={[.13, .78, .028]} /><meshStandardMaterial color="#bf573b" /></mesh>
  </group>
}

function WaterMemory({ solved, moving }: { solved: boolean; moving: boolean }) {
  const drop = useRef<THREE.Mesh>(null)
  const ripple = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!moving || !drop.current || !ripple.current) return
    const t = clock.elapsedTime
    drop.current.position.y = .95 + Math.sin(t * 1.7) * .16
    const radius = .94 + Math.sin(t * 1.7 - .8) * .12
    ripple.current.scale.set(radius, radius, 1)
  })
  return <group>
    <mesh ref={drop} position-y={.95}><latheGeometry args={[DROP_PROFILE, 11]} /><meshStandardMaterial color="#abe9ce" emissive="#5dcbbb" emissiveIntensity={solved ? .95 : .38} metalness={.36} roughness={.23} flatShading /></mesh>
    <mesh ref={ripple} rotation-x={-Math.PI / 2}><ringGeometry args={[.9, .94, 36]} /><meshBasicMaterial color="#9bdfc7" /></mesh>
    {Array.from({ length: 7 }, (_, i) => <group key={i} rotation-y={i * Math.PI * 2 / 7}>
      <mesh position={[0, .09, .42]} rotation-x={.55} scale={[.19, .13, .41]}><octahedronGeometry /><meshStandardMaterial color={i % 2 ? '#f8daad' : '#f2bda2'} roughness={.65} /></mesh>
    </group>)}
  </group>
}

/** One instanced draw for the flowering bank, even on touch devices. */
function BloomingBank() {
  const flowers = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = flowers.current
    if (!mesh) return
    const part = new THREE.Object3D(), tint = new THREE.Color()
    let written = 0
    const setPart = (color: string) => {
      part.updateMatrix()
      mesh.setMatrixAt(written, part.matrix)
      mesh.setColorAt(written, tint.set(color))
      written++
    }
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * Math.PI * 2, offset = Math.sin(i * 37) * .22
      const x = Math.cos(a) * (5.18 + offset), z = Math.sin(a) * (3.7 + offset)
      if (Math.abs(x - 1.8) < .9) continue // keep the bridge clear
      const y = .82 + Math.cos(i * 23) * .09
      part.position.set(x, y - .19, z); part.rotation.set(0, 0, 0); part.scale.set(.035, .28, .035)
      setPart('#6a854b')
      for (let j = 0; j < 5; j++) {
        const angle = j * Math.PI * 2 / 5 + i
        part.position.set(x + Math.sin(angle) * .12, y, z + Math.cos(angle) * .12)
        part.rotation.set(0, angle, 0); part.scale.set(.09, .09, .19)
        setPart(i % 3 ? '#ffd4a4' : '#e9998d')
      }
    }
    mesh.count = written
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={flowers} args={[undefined, undefined, 32 * 6]}><octahedronGeometry /><meshStandardMaterial roughness={.78} /></instancedMesh>
}

function Relic({ id, position, solved, moving }: {
  id: LandmarkId; position: [number, number, number]; solved: boolean; moving: boolean
}) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const center = id === 'gate' ? -1.08 : id === 'oasis' ? .7 : .38
  return <group position={position}
    onPointerOver={(e) => { e.stopPropagation(); setHovered(true) }}
    onPointerOut={() => setHovered(false)}
    onClick={(e) => {
      if (e.delta > 4) return
      e.stopPropagation()
      if (id === 'gate') playWeaponChime(1)
      if (useShrineStore.getState().activeLandmark !== id) useShrineStore.getState().visitLandmark(id)
      setHovered(false)
      useEchoes.getState().open(id)
    }}>
    {/* Hit shape also covers the spaces between the moving pieces. */}
    <mesh position-y={center} visible={false}><sphereGeometry args={[1.25, 8, 6]} /></mesh>
    {id === 'gate' ? <GateBell moving={moving} solved={solved} /> : id === 'archive' ? <ArchiveFolio moving={moving} solved={solved} /> : <WaterMemory moving={moving} solved={solved} />}
    {hovered && <Html center position-y={center + 1.8} style={{ pointerEvents: 'none' }}><span className="border border-amber-200/45 bg-stone-950/90 px-3 py-2 text-xs whitespace-nowrap text-amber-100">{LABELS[id]}</span></Html>}
  </group>
}

export function EchoRelics() {
  const solved = useEchoes((s) => s.solved)
  const moving = !useExperienceSettings((s) => s.reducedMotion)
  return <group>
    <Relic id="gate" position={[0, duneHeight(0, 22) + 5.67, 22.55]} solved={solved.includes('gate')} moving={moving} />
    <Relic id="archive" position={[-27.4, duneHeight(-29, -19) + 2.15, -15.6]} solved={solved.includes('archive')} moving={moving} />
    <group position={[30, duneHeight(30, 9), 9]}>
      <Relic id="oasis" position={[-1.12, .26, 1.3]} solved={solved.includes('oasis')} moving={moving} />
      {solved.length === 3 && <BloomingBank />}
    </group>
  </group>
}
