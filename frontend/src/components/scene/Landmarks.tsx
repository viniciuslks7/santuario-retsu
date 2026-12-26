import { gustStrength, stormIntensity } from '../../lib/storm'
import { useStoneTexture } from '../../lib/useStoneTexture'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useCursor } from '@react-three/drei'
import { duneHeight } from '../../lib/dunes'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { BRONZE, DARK_STONE, WOOD, DesertDetails, OasisWater, StoneInstances, StoneLantern } from './WorldDetails'
import { LibraryArchitecture, LibraryIsland } from './landmarks/LibraryArchitecture'
import { LibraryApproach } from './landmarks/LibraryApproach'
import { FORTRESS_TOWERS } from '../../lib/fortressPosition'
import { makeRoofSlope, mergeLandmarkParts, WINDOW_GLOW } from './landmarks/pagodaGeometry'
import { SceneryInstances, type SceneryPiece } from './SceneryInstances'

/** Four genuinely curved roof slopes, with swept eaves and a ridge silhouette. */
function RoofTier({ width, height, compact }: { width: number; height: number; compact: boolean }) {
  const geometry = useMemo(() => makeRoofSlope(width, height, compact ? 6 : 12), [width, height, compact])
  useEffect(() => () => geometry.dispose(), [geometry])
  const tiles = useStoneTexture()
  const trim = useMemo(() => Array.from({ length: 4 }, (_, i) => {
    const a = i * Math.PI / 2
    return { position: [Math.sin(a) * width * .61, height * .16, Math.cos(a) * width * .61] as [number, number, number], scale: [width * 1.23, height * .07, width * .025] as [number, number, number], rotation: [0, a, 0] as [number, number, number] }
  }), [width, height])
  return <group><mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color="#354442" roughness={.67} metalness={.24} bumpMap={compact ? null : tiles} bumpScale={.045} side={THREE.DoubleSide} /></mesh><StoneInstances pieces={trim} color={BRONZE} /></group>
}

export function PagodaRoof({ baseW, tiers = 3, tierH, compact = false }: { baseW: number; tiers?: number; tierH: number; compact?: boolean }) {
  const collars = useMemo(() => mergeLandmarkParts([0, 1, 2].map((i) => new THREE.TorusGeometry(
    baseW * (.045 - i * .009), baseW * .009, compact ? 4 : 6, compact ? 8 : 12,
  ).translate(0, tiers * tierH + i * tierH * .19, 0))), [baseW, compact, tierH, tiers])
  useEffect(() => () => collars.dispose(), [collars])
  return <group>
    {Array.from({ length: tiers }, (_, i) => <group key={i} position-y={i * tierH * .9}><RoofTier width={baseW * (1 - i * .19)} height={tierH} compact={compact} /></group>)}
    <mesh position-y={tiers * tierH + tierH * .18} castShadow><coneGeometry args={[baseW * .035, tierH * 1.1, compact ? 5 : 8]} /><meshStandardMaterial color={BRONZE} metalness={.8} roughness={.35} /></mesh>
    <mesh geometry={collars}><meshStandardMaterial color={BRONZE} metalness={.8} roughness={.35} /></mesh>
  </group>
}

/** A whole wall of glowing openings is one batch rather than one mesh per window. */
export function WindowWall({ w, h, z, cols, rows }: { w: number; h: number; z: number; cols: number; rows: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const transforms = useMemo(() => {
    const result: THREE.Matrix4[] = []
    const object = new THREE.Object3D()
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      if ((c + r) % 3 === 0) continue
      object.position.set((c / Math.max(1, cols - 1) - .5) * w * .68, r / Math.max(1, rows - 1) * h * .78 + h * .1, z)
      object.scale.set(w * .055, h * .055, .08)
      object.updateMatrix()
      result.push(object.matrix.clone())
    }
    return result
  }, [w, h, z, cols, rows])
  useEffect(() => {
    if (!ref.current) return
    transforms.forEach((matrix, i) => ref.current!.setMatrixAt(i, matrix))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [transforms])
  return <instancedMesh ref={ref} args={[undefined, undefined, transforms.length]}><boxGeometry /><meshBasicMaterial color={WINDOW_GLOW} toneMapped={false} /></instancedMesh>
}

/** A fortaleza do clã flutua atrás da passagem que emerge das dunas. */
function LibraryOfTheEnd() {
  const ref = useRef<THREE.Group>(null)
  const runesRef = useRef<THREE.Group>(null)
  const openClan = useShrineStore((s) => s.openClan)
  const hovered = useShrineStore((s) => s.hoveredSibling === '__library__')
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const arcMarks = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const angle = i / 40 * Math.PI * 2
    return {
      position: [Math.cos(angle) * 18.05, .018, Math.sin(angle) * 18.05] as [number, number, number],
      scale: [i % 5 ? .29 : .78, .028, i % 5 ? .074 : .125] as [number, number, number],
      rotation: [0, -angle, 0] as [number, number, number],
    }
  }), [])
  useCursor(hovered)
  useFrame(({ clock }, delta) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    // flutua baixo, de modo que o corpo das torres assente no horizonte
    if (ref.current) ref.current.position.y = 17.6 + Math.sin(t * 0.15) * 0.55
    if (runesRef.current && !reducedMotion) runesRef.current.rotation.y += delta * 0.08
  })

  return (
    <group
      position={[FORTRESS_TOWERS[0], 0, FORTRESS_TOWERS[1]]}
      rotation-y={-.19}
      onClick={(e) => {
        e.stopPropagation()
        openClan()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        useShrineStore.getState().setHovered('__library__')
      }}
      onPointerOut={() => useShrineStore.getState().setHovered(null)}
    >
      {hovered && (
        <Html center position-y={26} className="pointer-events-none select-none">
          <div className="border border-amber-500/60 bg-stone-950/80 px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm">
            <p className="text-[10px] tracking-[0.35em] text-amber-200/70 uppercase">A fortaleza do clã</p>
            <p className="font-display text-sm text-stone-100">A Biblioteca do Fim</p>
          </div>
        </Html>
      )}
      <group ref={ref} position-y={17.6} scale={.76}>
        <LibraryIsland />
        <LibraryArchitecture />
      </group>

      {/* ── runas de gravidade girando sob a fortaleza ── */}
      <group ref={runesRef} position-y={7.5} scale={.76}>
        {[0, 1, 2].map((i) => <group key={i} position-y={-i * 2.4}>
          {[0, 1, 2].map((part) => <mesh key={part} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[17.2 - i * 3, 17.43 - i * 3, 36, 1, part * Math.PI * 2 / 3 + i * .34, Math.PI * .59]} />
            <meshBasicMaterial color={i === 1 ? '#91b4ad' : '#e5ba63'} transparent opacity={.62 - i * .12}
              side={THREE.DoubleSide} depthWrite={false} />
          </mesh>)}
        </group>)}
        <SceneryInstances pieces={arcMarks}><boxGeometry /><meshBasicMaterial color="#e4bb75" transparent opacity={.64} depthWrite={false} /></SceneryInstances>
      </group>
    </group>
  )
}

interface Ruin {
  pos: [number, number, number]
  rot: number
  kind: 'torii' | 'pillar' | 'stub'
  scale: number
}

/** Distribui ruínas determinísticas num anel ao redor do santuário, sempre
 *  fora do círculo de pedestais e assentadas na altura da duna. */
function useRuins(): Ruin[] {
  return useMemo(() => {
    const out: Ruin[] = []
    const kinds: Ruin['kind'][] = ['torii', 'pillar', 'stub', 'pillar', 'stub', 'torii', 'stub', 'pillar', 'stub']
    let seed = 1337
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
    for (let i = 0; i < kinds.length; i++) {
      const angle = (i / kinds.length) * Math.PI * 2 + rnd() * 0.6
      const radius = 22 + rnd() * 22
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      out.push({
        pos: [x, duneHeight(x, z), z],
        rot: rnd() * Math.PI,
        kind: kinds[i],
        scale: 0.8 + rnd() * 0.9,
      })
    }
    return out
  }, [])
}

function Torii({ scale }: { scale: number }) {
  const m = <meshStandardMaterial color="#3a2a22" roughness={0.95} />
  return (
    <group scale={scale}>
      {[-1.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 2, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.4, 4, 7]} />
          {m}
        </mesh>
      ))}
      <mesh position={[0, 4.1, 0]} rotation-z={0.04} castShadow>
        <boxGeometry args={[4.6, 0.5, 0.6]} />
        {m}
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <boxGeometry args={[3.6, 0.3, 0.4]} />
        {m}
      </mesh>
    </group>
  )
}

function BrokenPillar({ scale }: { scale: number }) {
  const m = <meshStandardMaterial color="#8a7355" roughness={0.95} />
  return (
    <group scale={scale}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2, 0.6, 2]} />
        {m}
      </mesh>
      <mesh position={[0.1, 2.1, 0]} rotation-z={0.06} castShadow>
        <cylinderGeometry args={[0.5, 0.6, 3.2, 9]} />
        {m}
      </mesh>
      {/* topo lascado, caído ao lado */}
      <mesh position={[1.4, 0.4, 0.6]} rotation={[0.4, 0.8, 1.3]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 1.3, 9]} />
        {m}
      </mesh>
    </group>
  )
}

function Stub({ scale }: { scale: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.5, 0]} rotation-z={0.18} castShadow receiveShadow>
        <cylinderGeometry args={[0.45, 0.7, 1.6, 8]} />
        <meshStandardMaterial color="#6e5c45" roughness={1} />
      </mesh>
    </group>
  )
}

/** Costelas de um colosso morto, meio enterradas na duna — arcos decrescentes. */
function Ribcage({ scale = 1 }: { scale?: number }) {
  const bone = <meshStandardMaterial color="#b3a58c" roughness={0.9} flatShading />
  return (
    <group scale={scale}>
      {Array.from({ length: 6 }, (_, i) => {
        const s = 1 - i * 0.11
        return (
          <mesh key={i} position={[0, -0.6, i * 2.1]} rotation={[0, 0, 0.12 * (i % 2 === 0 ? 1 : -1)]} castShadow>
            <torusGeometry args={[4.4 * s, 0.32 * s, 7, 20, Math.PI * 0.92]} />
            {bone}
          </mesh>
        )
      })}
      {/* espinha ligando os arcos */}
      <mesh position={[0, 3.4, 5.2]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.35, 0.42, 12.5, 8]} />
        {bone}
      </mesh>
      {/* crânio tombado à frente */}
      <mesh position={[1.2, -0.2, -3.4]} rotation={[0.4, 0.9, 0.2]} castShadow>
        <dodecahedronGeometry args={[1.5]} />
        {bone}
      </mesh>
    </group>
  )
}

/** Árvore petrificada: tronco torto + galhos nus, tudo flatShading. */
function PetrifiedTree({ scale = 1, bend = 0.2 }: { scale?: number; bend?: number }) {
  const barkMat = <meshStandardMaterial color="#3d332b" roughness={1} flatShading />
  return (
    <group scale={scale}>
      <mesh position={[0, 1.6, 0]} rotation-z={bend} castShadow>
        <cylinderGeometry args={[0.16, 0.34, 3.4, 6]} />
        {barkMat}
      </mesh>
      <mesh position={[0.5, 3.0, 0.1]} rotation-z={bend + 0.7} castShadow>
        <cylinderGeometry args={[0.05, 0.12, 1.7, 5]} />
        {barkMat}
      </mesh>
      <mesh position={[-0.35, 3.2, -0.1]} rotation={[0.2, 0, bend - 0.85]} castShadow>
        <cylinderGeometry args={[0.04, 0.1, 1.4, 5]} />
        {barkMat}
      </mesh>
      <mesh position={[0.15, 3.9, 0.25]} rotation={[0.5, 0, bend + 0.25]} castShadow>
        <cylinderGeometry args={[0.03, 0.07, 1.1, 5]} />
        {barkMat}
      </mesh>
    </group>
  )
}

/** Atalaia arruinada no horizonte oposto à Biblioteca — contrapeso da composição. */
function RuinedWatchtower() {
  return (
    <group position={[-72, 0, -108]} rotation-y={0.35}>
      <mesh position-y={7} castShadow>
        <cylinderGeometry args={[3.2, 4.4, 16, 9]} />
        <meshStandardMaterial color="#2f261d" roughness={0.9} flatShading />
      </mesh>
      {/* topo rasgado: dentes irregulares */}
      {[0, 1.4, 2.8, 4.4].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 2.6, 15.5 + (i % 2), Math.sin(a) * 2.6]} rotation-y={a} castShadow>
          <boxGeometry args={[1.6, 2.4 + (i % 2) * 1.2, 1.1]} />
          <meshStandardMaterial color="#2a221a" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* única janela ainda acesa — alguém vigia */}
      <mesh position={[1.2, 11, 2.9]}>
        <boxGeometry args={[0.7, 0.9, 0.3]} />
        <meshBasicMaterial color={WINDOW_GLOW} toneMapped={false} fog={false} />
      </mesh>
      {/* escombros na base */}
      {[[3.8, 0.6, 1.2], [-3.2, 0.4, 2.6], [1.6, 0.5, -4.0]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[x, z, x * z]} castShadow>
          <dodecahedronGeometry args={[1.1 + (i % 2) * 0.5]} />
          <meshStandardMaterial color="#2f261d" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function Landmarks() {
  const ruins = useRuins()
  return (
    <group>
      <LibraryApproach />
      <LibraryOfTheEnd />
      <DesertDetails />
      <VisitablePlaces />
      <RuinedWatchtower />
      {/* colosso caído a sudoeste, fora do anel de ruínas */}
      <group position={[-40, duneHeight(-40, -26), -26]} rotation-y={1.15}>
        <Ribcage scale={1.15} />
      </group>
      {/* floresta petrificada do Leste — o passeio do Haruki */}
      {(
        [
          [52, -38, 1.4, 0.24], [57, -30, 1.0, -0.18], [48, -25, 0.8, 0.4],
          [63, -40, 1.25, 0.1], [55, -48, 0.9, -0.32], [44, -33, 0.7, 0.18],
        ] as const
      ).map(([x, z, s, bend], i) => (
        <group key={i} position={[x, duneHeight(x, z) - 0.15, z]} rotation-y={i * 1.3}>
          <PetrifiedTree scale={s} bend={bend} />
        </group>
      ))}
      {ruins.map((r, i) => (
        <group key={i} position={r.pos} rotation-y={r.rot}>
          {r.kind === 'torii' && <Torii scale={r.scale} />}
          {r.kind === 'pillar' && <BrokenPillar scale={r.scale} />}
          {r.kind === 'stub' && <Stub scale={r.scale} />}
        </group>
      ))}
    </group>
  )
}

function MonumentGate() {
  const beam = useMemo(() => {
    const outline = new THREE.Shape()
    outline.moveTo(-5.7, .3)
    outline.quadraticCurveTo(0, -.55, 5.7, .3)
    outline.lineTo(5.9, .86)
    outline.quadraticCurveTo(0, .05, -5.9, .86)
    outline.closePath()
    return new THREE.ExtrudeGeometry(outline, { depth: .7, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .04, bevelThickness: .04 })
  }, [])
  useEffect(() => () => beam.dispose(), [beam])
  const rope = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-3.6, 6.3, .45), new THREE.Vector3(0, 5.65, .55), new THREE.Vector3(3.6, 6.3, .45)]), [])
  return <group>
    {[-1, 1].map((sign) => <group key={sign} position-x={sign * 3.7} rotation-z={sign * .035}>
      <mesh position-y={.38} castShadow receiveShadow><cylinderGeometry args={[.74, .9, .76, 8]} /><meshStandardMaterial color={DARK_STONE} roughness={.9} /></mesh>
      <mesh position-y={4.15} castShadow><cylinderGeometry args={[.37, .49, 7.8, 12]} /><meshStandardMaterial color="#853e2d" roughness={.76} /></mesh>
      {[.8, 1.04, 6.5, 7.8].map((y) => <mesh key={y} position-y={y}><cylinderGeometry args={[.51, .51, .13, 12]} /><meshStandardMaterial color={y < 2 ? '#343b36' : BRONZE} metalness={.45} roughness={.5} /></mesh>)}
      <StoneLantern position={[sign * 1.75, 0, 1]} scale={1.1} />
    </group>)}
    <mesh geometry={beam} position={[0, 8.1, -.35]} castShadow><meshStandardMaterial color="#273934" roughness={.68} metalness={.15} /></mesh>
    <mesh position-y={7.8} castShadow><boxGeometry args={[9.7, .32, .55]} /><meshStandardMaterial color={WOOD} roughness={.8} /></mesh>
    <mesh position-y={6.55} castShadow><boxGeometry args={[9.15, .4, .43]} /><meshStandardMaterial color={WOOD} roughness={.8} /></mesh>
    <mesh position={[0, 7.2, .06]} castShadow><boxGeometry args={[.72, 1.65, .38]} /><meshStandardMaterial color={DARK_STONE} roughness={.8} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[0, 7.65 - i * .39, .27]} rotation-z={Math.PI / 4}><boxGeometry args={[.17, .17, .025]} /><meshStandardMaterial color={BRONZE} metalness={.75} roughness={.35} /></mesh>)}
    <mesh castShadow><tubeGeometry args={[rope, 28, .065, 6, false]} /><meshStandardMaterial color="#b8a27d" roughness={1} /></mesh>
    {[-2.7, -.9, .9, 2.7].map((x, i) => <group key={x} position={[x, 5.85 + Math.abs(x) * .11, .6]} rotation-z={i % 2 ? -.12 : .12}>
      <mesh position-y={-.17} rotation-z={.4}><planeGeometry args={[.18, .4]} /><meshStandardMaterial color="#d6cbae" side={THREE.DoubleSide} roughness={.9} /></mesh>
      <mesh position={[.1, -.45, .01]} rotation-z={-.3}><planeGeometry args={[.17, .38]} /><meshStandardMaterial color="#d6cbae" side={THREE.DoubleSide} roughness={.9} /></mesh>
    </group>)}
  </group>
}

const archiveLanterns: SceneryPiece[] = [-4.7, 4.7].map((x) => ({ position: [x, 0, 2.1] }))
const oasisLanterns: SceneryPiece[] = [{ position: [5.8, -.1, 1.2] }]

function HorizonLanterns({ placements }: { placements: SceneryPiece[] }) {
  const body = useMemo(() => mergeLandmarkParts([
    new THREE.BoxGeometry(.9, .28, .9).translate(0, .14, 0),
    new THREE.CylinderGeometry(.18, .27, .85, 5).translate(0, .67, 0),
    new THREE.CylinderGeometry(.48, .29, .23, 4).translate(0, 1.16, 0),
    new THREE.CylinderGeometry(.15, .62, .32, 4).rotateY(Math.PI / 4).translate(0, 1.88, 0),
  ]), [])
  useEffect(() => () => body.dispose(), [body])
  const glass = useMemo(() => placements.map(({ position: [x, y, z] }): SceneryPiece => ({ position: [x, y + 1.48, z] })), [placements])
  return <>
    <SceneryInstances pieces={placements} castShadow>
      <primitive object={body} attach="geometry" />
      <meshStandardMaterial color={DARK_STONE} roughness={.93} />
    </SceneryInstances>
    <SceneryInstances pieces={glass}>
      <boxGeometry args={[.48, .5, .48]} />
      <meshStandardMaterial color="#ffcb75" emissive="#ffae42" emissiveIntensity={1.8} />
    </SceneryInstances>
  </>
}

const archiveStairs: SceneryPiece[] = [0, 1, 2].map((i) => ({
  position: [0, .08 - i * .15, 3.4 + i * .45],
  scale: [4.8 + i * .3, .2, .7],
}))
const archiveDeskLegs: SceneryPiece[] = [-1.4, 1.4].map((x) => ({ position: [x, .78, .9] }))
const archivePaperRods: SceneryPiece[] = [-1.16, 1.16].map((x) => ({
  position: [x, 1.32, .9],
  rotation: [Math.PI / 2, 0, 0],
}))

function ArchivePavilion({ compact }: { compact: boolean }) {
  const texture = useStoneTexture()
  const shelves = useMemo(() => {
    const pieces = []
    for (let shelf = 0; shelf < 3; shelf++) for (let column = 0; column < 12; column++) {
      if ((column + shelf * 3) % 7 === 0) continue
      pieces.push({ position: [-2.8 + column * .47, 1.3 + shelf * 1.04, -1.9] as [number, number, number], scale: [.29, .5 + (column % 3) * .1, .42] as [number, number, number], rotation: [0, 0, column % 5 === 0 ? .14 : 0] as [number, number, number], color: ['#a28d65', '#7c493c', '#576956', '#cab68b'][column % 4] })
    }
    return pieces
  }, [])
  const beams = useMemo(() => {
    const pieces = []
    for (const x of [-3.6, 0, 3.6]) for (const z of [-2.5, 2.5]) pieces.push({ position: [x, 2.7, z] as [number, number, number], scale: [.26, 5.1, .26] as [number, number, number] })
    for (const y of [1, 2, 3, 4]) pieces.push({ position: [0, y, -1.95] as [number, number, number], scale: [6.7, .12, .9] as [number, number, number] })
    for (const x of [-3.35, 0, 3.35]) pieces.push({ position: [x, 2.5, -1.95] as [number, number, number], scale: [.14, 3.5, .85] as [number, number, number] })
    for (const z of [-2.5, 2.5]) pieces.push({ position: [0, 4.8, z] as [number, number, number], scale: [7.9, .3, .32] as [number, number, number] })
    return pieces
  }, [])
  return <group rotation-y={.28}>
    <mesh position-y={.15} castShadow receiveShadow><boxGeometry args={[8.4, .6, 6.4]} /><meshStandardMaterial color="#666959" bumpMap={compact ? null : texture} bumpScale={.1} roughness={.95} /></mesh>
    <SceneryInstances pieces={archiveStairs} receiveShadow>
      <boxGeometry /><meshStandardMaterial color="#85816b" roughness={.95} />
    </SceneryInstances>
    <StoneInstances pieces={beams} color="#4a3d2e" />
    <StoneInstances pieces={shelves} />
    <mesh position={[0, 2.6, -2.49]}><boxGeometry args={[7.1, 4.4, .14]} /><meshStandardMaterial color="#333e37" bumpMap={compact ? null : texture} bumpScale={.04} roughness={.95} /></mesh>
    <group position-y={5.05}><PagodaRoof baseW={7.7} tiers={1} tierH={2.15} compact={compact} /></group>
    <mesh position={[0, 1.15, .9]} castShadow><boxGeometry args={[3.6, .21, 1.6]} /><meshStandardMaterial color="#5a4532" roughness={.8} /></mesh>
    <SceneryInstances pieces={archiveDeskLegs}>
      <boxGeometry args={[.2, .75, 1.2]} /><meshStandardMaterial color="#493e2f" roughness={.85} />
    </SceneryInstances>
    <mesh position={[0, 1.265, .9]} rotation-x={-Math.PI / 2}><planeGeometry args={[2.25, 1]} /><meshStandardMaterial color="#d8c99d" roughness={1} side={THREE.DoubleSide} /></mesh>
    <SceneryInstances pieces={archivePaperRods}>
      <cylinderGeometry args={[.09, .09, 1.12, 10]} /><meshStandardMaterial color="#796547" roughness={.8} />
    </SceneryInstances>
    {compact ? <HorizonLanterns placements={archiveLanterns} /> : archiveLanterns.map(({ position }) =>
      <StoneLantern key={position[0]} position={position} />)}
    <mesh position={[0, 4, .2]}><sphereGeometry args={[.33, 12, 10]} /><meshStandardMaterial color="#ffd391" emissive="#ffaf44" emissiveIntensity={1.1} /></mesh>
  </group>
}

const oasisWalkway: SceneryPiece[] = Array.from({ length: 11 }, (_, i) => ({
  position: [1.8, .6 + Math.sin(i / 10 * Math.PI) * .55, -3 + i * .6],
}))

function OasisGarden({ compact }: { compact: boolean }) {
  const canopy = useRef<THREE.Group>(null)
  const reduced = useExperienceSettings(s => s.reducedMotion)
  useFrame(({ clock }) => {
    if (!canopy.current) return
    const t = clock.elapsedTime
    canopy.current.position.x = reduced ? 0 : (.04 + gustStrength(t)*.08 + stormIntensity.value*.15)*Math.sin(t*1.6)
  })
  const bank = useMemo(() => Array.from({ length: 38 }, (_, i) => {
    const a = i / 38 * Math.PI * 2
    return { position: [Math.cos(a) * 5.3, .18 + Math.sin(i * 2) * .11, Math.sin(a) * 3.7] as [number, number, number], scale: [.63 + (i % 3) * .1, .44, .64] as [number, number, number], rotation: [.1, a, i * .4] as [number, number, number], color: ['#65705c', '#81866a', '#a49a77'][i % 3] }
  }), [])
  const leaves = useMemo(() => Array.from({ length: 24 }, (_, i) => {
    const a = i * 2.4, r = .7 + (i % 5) * .45
    return { position: [-3 + Math.cos(a) * r, 5.3 + Math.sin(i * 1.7) * .45 + (i % 3) * .35, -1.9 + Math.sin(a) * r * .65] as [number, number, number], scale: [1.18, .45, .95] as [number, number, number], rotation: [0, a, .12] as [number, number, number], color: ['#67794d', '#85945b', '#455c42', '#9b9b62'][i % 4] }
  }), [])
  const branches = useMemo(() => mergeLandmarkParts([
    [[-3, -.2, -2], [-3.4, 2, -2], [-2.8, 3.8, -2], [-3.1, 5.6, -2]],
    [[-3.15, 2.3, -2], [-4.2, 3.5, -2], [-4.9, 4.5, -2.5]],
    [[-2.9, 3.5, -2], [-1.6, 4.3, -1.8], [-.7, 4.9, -1.5]],
    [[-3, 3.3, -2], [-3.3, 4.6, -.9], [-4, 5.1, -.3]],
  ].map((points, i) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
    return new THREE.TubeGeometry(curve, compact ? 8 : 16, i === 0 ? .23 : .105, compact ? 5 : 7, false)
  })), [compact])
  useEffect(() => () => branches.dispose(), [branches])
  return <group>
    <mesh position-y={-.22} scale={[1.45, 1, 1]}><cylinderGeometry args={[3.8, 4, .7, compact ? 20 : 48]} /><meshStandardMaterial color="#555f46" roughness={1} /></mesh>
    <group position-y={.17}><OasisWater /></group>
    <StoneInstances pieces={bank} kind="rock" />
    <mesh geometry={branches} castShadow><meshStandardMaterial color="#585343" roughness={1} /></mesh>
    <group ref={canopy}><StoneInstances pieces={leaves} kind="rock" /></group>
    <SceneryInstances pieces={oasisWalkway} castShadow receiveShadow>
      <boxGeometry args={[1.5, .13, .51]} /><meshStandardMaterial color="#796c4e" roughness={.9} />
    </SceneryInstances>
    {compact ? <HorizonLanterns placements={oasisLanterns} /> : <StoneLantern position={oasisLanterns[0].position} />}
  </group>
}

const archiveAnchor = new THREE.Vector3(-29, duneHeight(-29, -19) + 3.8, -19)
const oasisAnchor = new THREE.Vector3(30, duneHeight(30, 9) + 3.3, 9)
const placeHoverIds = new Set(['__gate__', '__archive__', '__oasis__'])

function VisitablePlaces() {
  const hovered = useShrineStore((s) => s.hoveredSibling && placeHoverIds.has(s.hoveredSibling) ? s.hoveredSibling : null)
  const activeLandmark = useShrineStore((s) => s.activeLandmark)
  const cinematic = useExperienceSettings((s) => s.quality === 'cinematic')
  const [distant, setDistant] = useState({ archive: false, oasis: false })
  useFrame(({ camera, size }) => {
    if (cinematic || !(camera instanceof THREE.PerspectiveCamera)) return
    const focalPixels = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2))
    const archive = activeLandmark !== 'archive' &&
      focalPixels * 7.8 < archiveAnchor.distanceTo(camera.position) * (distant.archive ? 112 : 100)
    const oasis = activeLandmark !== 'oasis' &&
      focalPixels * 6.5 < oasisAnchor.distanceTo(camera.position) * (distant.oasis ? 112 : 100)
    if (archive !== distant.archive || oasis !== distant.oasis) setDistant({ archive, oasis })
  })
  const places = [
    { id: 'gate' as const, x: 0, z: 22, title: 'Portão do Último Juramento', eyebrow: 'O limiar', height: 9.5, object: <MonumentGate /> },
    { id: 'archive' as const, x: -29, z: -19, title: 'Arquivo dos Nomes Perdidos', eyebrow: 'Memória do clã', height: 8, object: <ArchivePavilion compact={!cinematic && distant.archive && activeLandmark !== 'archive'} /> },
    { id: 'oasis' as const, x: 30, z: 9, title: 'Oásis da Última Primavera', eyebrow: 'Um lugar para lembrar', height: 7, object: <OasisGarden compact={!cinematic && distant.oasis && activeLandmark !== 'oasis'} /> },
  ]
  useCursor(places.some((place) => hovered === `__${place.id}__`))
  return <group>{places.map((place) => <group key={place.id} position={[place.x, duneHeight(place.x, place.z), place.z]}
    onClick={(event) => { if (event.delta > 4) return; event.stopPropagation(); useShrineStore.getState().visitLandmark(place.id) }}
    onPointerOver={(event) => { event.stopPropagation(); useShrineStore.getState().setHovered(`__${place.id}__`) }}
    onPointerOut={() => useShrineStore.getState().setHovered(null)}>
    {place.object}
    {hovered === `__${place.id}__` && <Html center position-y={place.height} className="pointer-events-none select-none"><div className="border border-amber-300/30 bg-stone-950/85 px-4 py-2 text-center whitespace-nowrap backdrop-blur-sm"><p className="text-[9px] tracking-[.28em] text-amber-200/70 uppercase">{place.eyebrow}</p><p className="font-display text-sm text-stone-100">{place.title}</p></div></Html>}
  </group>)}</group>
}
