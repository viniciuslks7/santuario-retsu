import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStoneTexture } from '../../../lib/useStoneTexture'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { BRONZE, StoneInstances } from '../WorldDetails'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'
import { makeRoofSlope, mergeLandmarkParts, WINDOW_GLOW } from './pagodaGeometry'

const FORT_TRIM = '#3a2e22'

type Point = [number, number, number]
type Piece = SceneryPiece

const TOWERS = [
  { x: 0, z: 0, height: 13, width: 9, tiers: 3, lit: true },
  { x: -13, z: 3, height: 9, width: 6, tiers: 2, lit: true },
  { x: 13, z: -2, height: 11, width: 6.5, tiers: 2, lit: true },
  { x: 9, z: 9, height: 8, width: 4.5, tiers: 2, lit: false },
  { x: -10, z: -8, height: 10, width: 5, tiers: 2, lit: true },
]
const FOUNDATION = 3

function makeLibrary(compact: boolean) {
  const walls: Piece[] = [], shaded: Piece[] = [], framing: Piece[] = [], trim: Piece[] = []
  const eaves: Piece[] = [], windows: Piece[] = []
  const roofs: THREE.BufferGeometry[] = [], spires: THREE.BufferGeometry[] = [], collars: THREE.BufferGeometry[] = []
  for (const { x, z, height, width, tiers, lit } of TOWERS) {
    const wallY = FOUNDATION + height
    const baseW = width * 1.15
    const tierH = width * .3
    const body = { position: [x, FOUNDATION + height / 2, z] as Point, scale: [width, height, width] as Point }
    const masonry = lit ? walls : shaded
    masonry.push(body)
    trim.push({ position: [x, FOUNDATION + height * .55, z], scale: [width * 1.06, height * .06, width * 1.06] })
    for (const sideX of [-1, 1]) for (const sideZ of [-1, 1]) framing.push({
      position: [x + sideX * width * .48, body.position[1], z + sideZ * width * .48],
      scale: [width * .055, height, width * .055],
    })
    for (let floor = 1; floor <= 4; floor++) {
      const y = FOUNDATION + floor * height / 4 - .12
      for (const side of [-1, 1]) {
        framing.push({ position: [x, y, z + side * width * .51], scale: [width * 1.1, height * .025, width * .05] })
        framing.push({ position: [x + side * width * .51, y, z], scale: [width * .05, height * .025, width * 1.1] })
      }
    }
    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const distance = width / 2 + (compact ? .09 : .05)
      for (let col = 0; col < 3; col++) for (let row = 0; row < 5; row++) {
        if ((col + row) % 3 === 0) continue
        const across = (col / 2 - .5) * width * .68
        windows.push({
          position: [x + across * cos + distance * sin, FOUNDATION + (row / 4 * .78 + .1) * height, z - across * sin + distance * cos],
          scale: [width * .055, height * .055, .08],
          rotation: [0, angle, 0],
        })
      }
    }

    for (let level = 0; level < tiers; level++) {
      const roofY = wallY + level * tierH * .9
      const span = baseW * (1 - level * .19)
      roofs.push(makeRoofSlope(span, tierH, compact ? 6 : 12).translate(x, roofY, z))
      for (let side = 0; side < 4; side++) {
        const angle = side * Math.PI / 2
        eaves.push({
          position: [x + Math.sin(angle) * span * .61, roofY + tierH * .16, z + Math.cos(angle) * span * .61],
          scale: [span * 1.23, tierH * .07, span * .025],
          rotation: [0, angle, 0],
        })
      }
    }
    const peakY = wallY + tiers * tierH
    spires.push(new THREE.ConeGeometry(baseW * .035, tierH * 1.1, compact ? 5 : 8).translate(x, peakY + tierH * .18, z))
    for (let collar = 0; collar < 3; collar++) collars.push(new THREE.TorusGeometry(
      baseW * (.045 - collar * .009), baseW * .009, compact ? 4 : 6, compact ? 8 : 12,
    ).translate(x, peakY + collar * tierH * .19, z))
  }
  const ramparts: Piece[] = Array.from({ length: 12 }, (_, i) => ({
    position: [(i / 11 - .5) * 28, 3.6, 12],
    scale: [1.4, 1.4, 1.4],
  }))
  ramparts.push({ position: [-6.5, 9.5, 1.5], scale: [13, .7, 2.2], rotation: [0, 0, .05] })
  return {
    walls, shaded, framing, trim, windows, eaves, ramparts,
    roof: mergeLandmarkParts(roofs), spire: mergeLandmarkParts(spires), collar: mergeLandmarkParts(collars),
  }
}

export function LibraryArchitecture() {
  const cinematic = useExperienceSettings((state) => state.quality === 'cinematic')
  const origin = useRef<THREE.Group>(null)
  const cameraDistance = useRef(new THREE.Vector3())
  const [near, setNear] = useState(false)
  useFrame(({ camera }) => {
    if (!origin.current || cinematic) return
    const distance = origin.current.getWorldPosition(cameraDistance.current).distanceToSquared(camera.position)
    const next = distance < (near ? 76 ** 2 : 64 ** 2)
    if (next !== near) setNear(next)
  })
  const compact = !cinematic && !near
  const stone = useStoneTexture()
  const model = useMemo(() => makeLibrary(compact), [compact])
  useEffect(() => () => {
    model.roof.dispose()
    model.spire.dispose()
    model.collar.dispose()
  }, [model])

  return <group ref={origin} name="Torres da Biblioteca do Fim">
    <SceneryInstances pieces={model.walls} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial color="#41473d" bumpMap={compact ? null : stone} bumpScale={.14} roughness={.9} emissive="#caa675" emissiveIntensity={.035} />
    </SceneryInstances>
    <SceneryInstances pieces={model.shaded} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial color="#41473d" bumpMap={compact ? null : stone} bumpScale={.14} roughness={.9} emissive="#caa675" emissiveIntensity={.01} />
    </SceneryInstances>
    <SceneryInstances pieces={model.trim}>
      <boxGeometry />
      <meshStandardMaterial color={FORT_TRIM} roughness={.85} />
    </SceneryInstances>
    <SceneryInstances pieces={model.ramparts} castShadow>
      <boxGeometry />
      <meshStandardMaterial color={FORT_TRIM} roughness={.85} />
    </SceneryInstances>
    <StoneInstances pieces={model.framing} color="#968263" />
    <StoneInstances pieces={model.eaves} color={BRONZE} />
    <SceneryInstances pieces={model.windows}>
      {compact ? <planeGeometry /> : <boxGeometry />}
      <meshBasicMaterial color={WINDOW_GLOW} toneMapped={false} />
    </SceneryInstances>
    <mesh geometry={model.roof} castShadow receiveShadow>
      <meshStandardMaterial color="#354442" roughness={.67} metalness={.24} bumpMap={compact ? null : stone}
        bumpScale={.045} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={model.spire} castShadow>
      <meshStandardMaterial color={BRONZE} metalness={.8} roughness={.35} />
    </mesh>
    <mesh geometry={model.collar}>
      <meshStandardMaterial color={BRONZE} metalness={.8} roughness={.35} />
    </mesh>
  </group>
}

export function LibraryIsland() {
  const model = useMemo(() => {
    const crown = new THREE.ConeGeometry(9, 12, 6).rotateY(.4).rotateX(Math.PI).translate(0, -13, 0)
    const stalactites = [0, 2.4, 4.2].map((angle, index) => new THREE.ConeGeometry(1.4, 5 + index, 5)
      .rotateX(Math.PI).translate(Math.cos(angle) * 5, -17, Math.sin(angle) * 5))
    const fragments = Array.from({ length: 3 }, (_, index) => {
      const angle = index * Math.PI * 2 / 3
      const orbit = 19 + index * 2
      return new THREE.DodecahedronGeometry(1.1).rotateY(angle * 2).rotateX(angle)
        .translate(Math.cos(angle) * orbit, 8 + index * 4, Math.sin(angle) * orbit)
    })
    return { peak: mergeLandmarkParts([crown, ...stalactites]), orbit: mergeLandmarkParts(fragments) }
  }, [])
  useEffect(() => () => {
    model.peak.dispose()
    model.orbit.dispose()
  }, [model])

  return <>
    <mesh position-y={-7} castShadow>
      <cylinderGeometry args={[15, 9, 7, 8]} />
      <meshStandardMaterial color="#241d16" roughness={.95} flatShading />
    </mesh>
    <mesh geometry={model.peak}>
      <meshStandardMaterial color="#1d1711" roughness={1} flatShading />
    </mesh>
    <mesh position-y={1} castShadow receiveShadow>
      <boxGeometry args={[30, 4, 24]} />
      <meshStandardMaterial color="#2a221b" roughness={.88} />
    </mesh>
    <mesh geometry={model.orbit}>
      <meshStandardMaterial color="#2a221b" roughness={.95} emissive="#d4a017" emissiveIntensity={.12} flatShading />
    </mesh>
  </>
}
