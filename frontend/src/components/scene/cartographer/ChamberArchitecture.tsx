import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { getGlowTexture } from '../../../lib/particleTextures'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { chamberRandom } from './chamberTextures'

const TAU = Math.PI * 2
const WALL_RADIUS = 9.6
const MOUTH = .61
const BAY_COUNT = 9
const WALL_ARC = TAU - MOUTH * 2
const BAY_ANGLE = WALL_ARC / BAY_COUNT
const PLINTH_Z = -1.7
const STONE_COLORS = ['#726a58', '#7a7160', '#807460', '#6f6656', '#746f60', '#8a7d65']

type Point = [number, number, number]
type Block = { position: Point; scale: Point; rotation?: Point; color: string }

function at(angle: number, radius: number, height: number): Point {
  return [Math.sin(angle) * radius, height, Math.cos(angle) * radius]
}

function block(position: Point, scale: Point, color: string, angle: number): Block {
  return { position, scale, color, rotation: [0, angle, 0] }
}

function BlockBatch({ blocks, stone, metalness = 0, compact = false }: {
  blocks: Block[]; stone?: THREE.Texture; metalness?: number; compact?: boolean
}) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(() => compact ? new THREE.BoxGeometry() : new RoundedBoxGeometry(1, 1, 1, 1, .045), [compact])

  useEffect(() => () => geometry.dispose(), [geometry])

  useLayoutEffect(() => {
    const instances = mesh.current
    if (!instances) return
    const stamp = new THREE.Object3D()
    const color = new THREE.Color()
    blocks.forEach(({ position, scale, rotation, color: tint }, index) => {
      stamp.position.set(...position)
      stamp.scale.set(...scale)
      stamp.rotation.set(...(rotation ?? [0, 0, 0]))
      stamp.updateMatrix()
      instances.setMatrixAt(index, stamp.matrix)
      instances.setColorAt(index, color.set(tint))
    })
    instances.instanceMatrix.needsUpdate = true
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true
    instances.computeBoundingSphere()
  }, [blocks])

  return <instancedMesh ref={mesh} args={[geometry, undefined, blocks.length]} receiveShadow>
    <meshStandardMaterial map={stone} bumpMap={stone} bumpScale={stone ? .045 : 0} roughness={stone ? .94 : .58} metalness={metalness} />
  </instancedMesh>
}

function archSegment(start: number, end: number, innerWidth: number, innerHeight: number, thickness: number) {
  const shape = new THREE.Shape()
  // Segment gaps expose the curved joints of the actual arch stones.
  for (let i = 0; i <= 4; i++) {
    const angle = THREE.MathUtils.lerp(start, end, i / 4)
    const x = (innerWidth + thickness) * Math.cos(angle)
    const y = (innerHeight + thickness) * Math.sin(angle)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  for (let i = 4; i >= 0; i--) {
    const angle = THREE.MathUtils.lerp(start, end, i / 4)
    shape.lineTo(innerWidth * Math.cos(angle), innerHeight * Math.sin(angle))
  }
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, { depth: .42, bevelSize: .022, bevelThickness: .025, bevelSegments: 1, steps: 1 })
}

function setVertexColor(geometry: THREE.BufferGeometry, tint: string) {
  const color = new THREE.Color(tint)
  const rgb = new Float32Array(geometry.getAttribute('position').count * 3)
  for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
  geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
}

function makeArches() {
  const fragments: THREE.BufferGeometry[] = []
  for (let bay = 0; bay < BAY_COUNT; bay++) {
    const heading = MOUTH + (bay + .5) * BAY_ANGLE
    const [x, , z] = at(heading, WALL_RADIUS - .65, 0)
    for (let i = 0; i < 13; i++) {
      const start = i * Math.PI / 13 + .009
      const end = (i + 1) * Math.PI / 13 - .009
      const stone = archSegment(start, end, 2.09, 1.52, i === 6 ? .45 : .32)
      stone.translate(0, 3.46, 0).rotateY(heading).translate(x, 0, z)
      setVertexColor(stone, i === 6 ? '#ae956d' : STONE_COLORS[(i + bay * 2) % STONE_COLORS.length])
      fragments.push(stone)
    }
    const inlay = archSegment(.025, Math.PI - .025, 2.07, 1.49, .061)
    inlay.translate(0, 3.46, -.037).rotateY(heading).translate(x, 0, z)
    setVertexColor(inlay, '#a88b5c')
    fragments.push(inlay)
  }
  const merged = mergeGeometries(fragments)
  fragments.forEach((part) => part.dispose())
  return merged
}

function makeMasonry() {
  const random = chamberRandom(2437)
  const infill: Block[] = []
  const stones: Block[] = []
  const bronze: Block[] = []
  const jewelry: Block[] = []
  for (let row = 0; row < 6; row++) {
    const count = 62
    for (let i = 0; i < count; i++) {
      const heading = MOUTH + (i + .5 + row % 2 * .22) * WALL_ARC / count
      const y = .255 + row * .364
      const width = WALL_RADIUS * WALL_ARC / count - .034
      const tint = STONE_COLORS[Math.floor(random() * STONE_COLORS.length)]
      infill.push(block(at(heading, WALL_RADIUS + random() * .04, y), [width, .33, .66], tint, heading))
    }
  }

  for (let row = 0; row < 4; row++) {
    for (let piece = 0; piece < 64; piece++) {
      const angle = MOUTH + (piece + .5) * WALL_ARC / 64
      const tint = STONE_COLORS[Math.floor(random() * STONE_COLORS.length)]
      infill.push(block(at(angle, WALL_RADIUS - .06, 5.41 + row * .395), [.71, .362, .60], tint, angle))
    }
  }

  for (let pier = 0; pier <= BAY_COUNT; pier++) {
    const angle = MOUTH + pier * BAY_ANGLE
    for (const [radius, height, width, depth, tall, color] of [
      [WALL_RADIUS - .32, .16, 1.28, 1.31, .32, '#514e43'],
      [WALL_RADIUS - .38, .39, 1.09, 1.23, .16, '#8c8068'],
      [WALL_RADIUS - .43, 2.02, .82, .96, 3.12, '#7e7460'],
      [WALL_RADIUS - .43, 3.63, 1.03, 1.08, .24, '#958466'],
      [WALL_RADIUS - .45, 4.54, .70, .93, 1.61, '#736b59'],
      [WALL_RADIUS - .45, 5.49, 1.06, 1.12, .28, '#877961'],
      [WALL_RADIUS - .42, 6.12, .84, .93, .98, '#746752'],
      [WALL_RADIUS - .44, 6.71, 1.24, 1.27, .25, '#958267'],
    ] as const) stones.push(block(at(angle, radius, height), [width, tall, depth], color, angle))

    for (const y of [.49, 3.48, 3.74, 5.38, 5.65, 6.53]) {
      bronze.push(block(at(angle, WALL_RADIUS - .47, y), [1.02, .058, 1.1], '#a07a45', angle))
    }
    // Narrow hammered straps along each support, with countersunk rivets.
    for (const x of [-.245, .245]) {
      const [px, , pz] = at(angle, WALL_RADIUS - .95, 0)
      bronze.push(block([px + Math.cos(angle) * x, 1.94, pz - Math.sin(angle) * x], [.069, 2.64, .049], '#8e794f', angle))
      for (const y of [.79, 1.36, 1.92, 2.55, 3.12]) {
        jewelry.push(block([px + Math.cos(angle) * x, y, pz - Math.sin(angle) * x], [.117, .117, .065], '#bea070', angle))
      }
    }
    stones.push(block(at(angle, WALL_RADIUS - .62, 2.52), [.48, 1.0, 1.03], '#655b48', angle))
    bronze.push(block(at(angle, WALL_RADIUS - 1.24, 2.54), [.51, .06, 1.08], '#9e8051', angle))
  }

  // Lower lintels and a carved half-moon rail subdivide each deep opening.
  for (let bay = 0; bay < BAY_COUNT; bay++) {
    const angle = MOUTH + (bay + .5) * BAY_ANGLE
    const radius = WALL_RADIUS - .5
    const [x, , z] = at(angle, radius, 0)
    const pos = (lateral: number, height: number): Point => [x + Math.cos(angle) * lateral, height, z - Math.sin(angle) * lateral]
    stones.push(block(pos(0, 2.29), [4.53, .23, .79], '#91816a', angle))
    bronze.push(block(pos(0, 2.42), [4.29, .045, .68], '#a38a60', angle))
    bronze.push(block(pos(0, 3.02), [4.18, .045, .17], '#65634e', angle))
    for (const offset of [-1.62, -1.08, -.54, 0, .54, 1.08, 1.62]) {
      bronze.push(block(pos(offset, 2.69), [.062, .55, .06], '#73755f', angle))
      jewelry.push({ position: pos(offset, 2.96), scale: [.15, .15, .09], rotation: [0, angle, Math.PI / 4], color: '#a58d60' })
    }
  }
  return { infill, stones, full: [...infill, ...stones], bronze, jewelry }
}

function Floor({ stone, mosaic }: { stone: THREE.Texture; mosaic: THREE.Texture }) {
  const etchedRings = [2.55, 4.16, 6.1, 7.46, 8.82, 9.24]
  const shadow = useMemo(() => getGlowTexture(), [])
  const contacts = [
    [0, -1.7, 7.8, 7.2, .61],
    [-4.18, -4.14, 2.95, 2.09, .52],
    [4.40, -4.0, 2.95, 2.09, .52],
  ]
  return <group name="Mosaico das nove direções">
    <mesh position-y={-.25} receiveShadow>
      <cylinderGeometry args={[10.05, 10.35, .53, 72]} />
      <meshStandardMaterial color="#807665" map={stone} roughness={.95} />
    </mesh>
    <mesh position-y={.02} rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[9.96, 96]} />
      <meshStandardMaterial map={mosaic} roughness={.83} bumpMap={mosaic} bumpScale={.028} />
    </mesh>
    {etchedRings.map((radius, i) => <mesh key={radius} position-y={.032} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[radius, radius + (i === 3 ? .06 : .035), 92]} />
      <meshStandardMaterial color="#be9c65" roughness={.55} metalness={.53} />
    </mesh>)}
    {contacts.map(([x, z, width, depth, opacity]) => <mesh key={x} position={[x, .039, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial color="#131411" map={shadow} transparent opacity={opacity} depthWrite={false} />
    </mesh>)}
  </group>
}

function CeilingRibs() {
  const ribs = useMemo(() => {
    const stones: Block[] = []
    const inlays: Block[] = []
    const vertical = new THREE.Vector3(0, 1, 0)
    const basis = new THREE.Quaternion()
    const rotation = new THREE.Euler()
    const axis = new THREE.Vector3()
    for (let bay = 0; bay <= BAY_COUNT; bay++) {
      const angle = MOUTH + bay * BAY_ANGLE
      const crown = (t: number) => {
        const radius = THREE.MathUtils.lerp(WALL_RADIUS - .32, 2.65, t)
        return new THREE.Vector3(Math.sin(angle) * radius, 6.7 + Math.sin(t * 1.29) * 1.38, Math.cos(angle) * radius + PLINTH_Z * t)
      }
      for (let step = 0; step < 8; step++) {
        const from = crown(step / 8)
        const to = crown((step + 1) / 8)
        axis.copy(to).sub(from)
        const long = axis.length()
        basis.setFromUnitVectors(vertical, axis.normalize())
        rotation.setFromQuaternion(basis)
        const turn: Point = [rotation.x, rotation.y, rotation.z]
        const center = from.add(to).multiplyScalar(.5)
        stones.push({ position: center.toArray(), scale: [.28, long + .025, .34], rotation: turn, color: '#6d6454' })
        inlays.push({ position: center.add(new THREE.Vector3(0, -.158, 0)).toArray(), scale: [.083, long + .03, .167], rotation: turn, color: '#9a7745' })
      }
    }
    return { stones, inlays }
  }, [])

  return <group name="Óculo sustentado por nervuras">
    <BlockBatch blocks={ribs.stones} />
    <BlockBatch blocks={ribs.inlays} metalness={.56} />
    <mesh position={[0, 8.03, PLINTH_Z]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[2.55, .24, 8, 64]} />
      <meshStandardMaterial color="#655747" roughness={.93} />
    </mesh>
    <mesh position={[0, 7.86, PLINTH_Z]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[2.50, .047, 8, 64]} />
      <meshStandardMaterial color="#aa8753" roughness={.5} metalness={.59} />
    </mesh>
  </group>
}

function WallLanterns() {
  const glow = useMemo(() => getGlowTexture(), [])
  const bodies = useMemo(() => {
    const housing: Block[] = []
    const glass: Block[] = []
    const fire: Point[] = []
    for (let support = 1; support < BAY_COUNT; support++) {
      const angle = MOUTH + support * BAY_ANGLE
      const [x, , z] = at(angle, WALL_RADIUS - 1.31, 0)
      const point = (u: number, y: number, n: number): Point => [
        x + Math.cos(angle) * u + Math.sin(angle) * n,
        y,
        z - Math.sin(angle) * u + Math.cos(angle) * n,
      ]
      housing.push(block(point(0, 2.66, 0), [.43, .085, .45], '#715842', angle))
      housing.push(block(point(0, 3.13, 0), [.46, .13, .48], '#8c6b45', angle))
      housing.push(block(point(0, 3.32, 0), [.063, .33, .063], '#85643b', angle))
      for (const u of [-.175, .175]) for (const n of [-.175, .175]) {
        housing.push(block(point(u, 2.89, n), [.032, .47, .032], '#614f37', angle))
      }
      glass.push(block(point(0, 2.89, 0), [.31, .391, .31], '#ffc177', angle))
      fire.push(point(0, 2.89, -.14))
    }
    return { housing, glass, fire }
  }, [])

  return <>
    <BlockBatch blocks={bodies.housing} metalness={.56} />
    <BlockBatch blocks={bodies.glass} />
    {bodies.fire.map((pos, i) => <sprite key={i} position={pos} scale={[1.21, 1.18, 1]}>
      <spriteMaterial map={glow} color="#f6af59" transparent opacity={.62} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>)}
  </>
}

export function ChamberArchitecture({ stone, mosaic }: { stone: THREE.Texture; mosaic: THREE.Texture }) {
  const compact = useExperienceSettings((state) => state.quality === 'balanced')
  const arches = useMemo(() => makeArches(), [])
  const masonry = useMemo(() => makeMasonry(), [])
  useEffect(() => () => arches.dispose(), [arches])

  return <group name="Rotunda de arenito">
    <Floor stone={stone} mosaic={mosaic} />
    {compact && <BlockBatch blocks={masonry.infill} stone={stone} compact />}
    <BlockBatch blocks={compact ? masonry.stones : masonry.full} stone={stone} />
    <BlockBatch blocks={masonry.bronze} metalness={.55} compact={compact} />
    <BlockBatch blocks={masonry.jewelry} metalness={.51} compact={compact} />
    <mesh geometry={arches} receiveShadow>
      <meshStandardMaterial vertexColors map={stone} bumpMap={stone} bumpScale={.032} roughness={.88} />
    </mesh>
    {[2.16, 5.25, 5.39, 6.84].map((height, i) => <mesh key={height} position-y={height}>
      <cylinderGeometry args={[WALL_RADIUS - .39, WALL_RADIUS - .39, i === 2 ? .07 : .20, 64, 1, true, MOUTH, WALL_ARC]} />
      <meshStandardMaterial color={i === 2 ? '#ad8956' : '#8c7a61'} roughness={.89} side={THREE.DoubleSide} map={stone} />
    </mesh>)}
    <CeilingRibs />
    <WallLanterns />
  </group>
}
