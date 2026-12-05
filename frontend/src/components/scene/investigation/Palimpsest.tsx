import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { AirDust, FloorShade, FoundObject, Glow, Masonry, Sconces, Shaft, Station, StoneArch, type SconceFixture } from './RoomPrimitives'
import { assembleParts, floorBlocks, seeded, STATIONS, wallBands, type Block, type ControlIndex, type Point, type RoomProps } from './roomGeometry'

const COPPER = '#b48a56'
const DARK_WOOD = '#53473d'
const JADE = '#51706a'
const SYMBOL_COLORS = ['#d7b975', '#b9dcc9', '#d6b6e2']
const DRUM_STEP = Math.PI * 2 / 3
const LIBRARY_ARCHES = [-7.65, -4.9, -1.7, 2.55]
const ARCH_POSITIONS = LIBRARY_ARCHES.map<Point>((z) => [0, 3.6, z])
const LAMPS = [-1, 1].flatMap<SconceFixture>((side) => [
  { at: [side * 2.52, 2.66, -4.09], color: '#efbd83', phase: side * 2.1 },
  { at: [side * 2.54, 2.63, -.99], color: '#ffd18d', phase: side * 1.1 },
  { at: [side * 2.56, 2.76, -7.19], color: '#b6deda', phase: side * .7 },
])

function builtShelves() {
  const swatches = ['#87634e', '#5b6d66', '#44565b', '#9a8965', '#745e55', '#ae9161', '#5d6555']
  const walls: Block[] = []
  const books: Block[] = []
  const random = seeded(318)
  for (const side of [-1, 1]) {
    for (const slot of [0, 1, 2]) {
      const z = -7 + slot * 3.15
      const x = side * 4.22
      const columns = [-1.38, 1.38]
      walls.push({ at: [x, 2.3, z - .25], size: [3.04, 4.57, .34], tint: '#51483b' })
      for (const offset of columns) {
        walls.push({ at: [x + offset, 2.26, z + .12], size: [.21, 4.47, .68], tint: '#7a6a50' })
        walls.push({ at: [x + offset, .28, z + .44], size: [.15, .34, .06], tint: COPPER })
        walls.push({ at: [x + offset, 4.12, z + .42], size: [.15, .26, .06], tint: COPPER })
      }
      for (const y of [.36, 1.31, 2.31, 3.26, 4.25]) {
        walls.push({ at: [x, y, z + .18], size: [2.66, .15, .68], tint: DARK_WOOD })
        walls.push({ at: [x, y + .048, z + .53], size: [2.59, .032, .04], tint: '#a78d65' })
        if (y > 4) continue
        for (let b = 0; b < 12; b++) {
          if (random() < .12) continue
          const local = -.119 + (b - 5.5) * .217
          const h = .38 + random() * .44
          const width = .135 + random() * .074
          const tint = swatches[Math.floor(random() * swatches.length)]
          const spineZ = z + .32 + random() * .10
          books.push({
            at: [x + local, y + .087 + h * .5, spineZ],
            size: [width, h, .30],
            tint,
            angle: (random() - .5) * .10,
          })
          books.push({
            at: [x + local, y + h * .79, spineZ + .154],
            size: [width * .8, .034, .018],
            tint: random() > .35 ? '#aa8b61' : '#c3b08c',
          })
        }
      }
    }
  }
  return { walls, books }
}

function ArchiveStructure({ reducedMotion }: { reducedMotion: boolean }) {
  const built = useMemo(() => {
    const palettes = ['#585b54', '#65716a', '#716d62', '#55524a', '#77746b']
    const frame = floorBlocks(13, 18, palettes)
    frame.push({ at: [0, -.35, -.8], size: [14.3, .58, 20], tint: '#343c40' })
    for (const poster of LIBRARY_ARCHES) {
      for (const side of [-1, 1]) {
        frame.push(...wallBands(side, 5.83, poster, '#777c71', '#a69d8b'))
      }
    }
    for (let i = 0; i < 10; i++) {
      frame.push({ at: [0, 7.91, -7.94 + i * 1.34], size: [13.6, .31, .27], tint: '#564d43' })
    }
    for (const side of [-1, 1]) {
      frame.push({ at: [side * 6.85, 3.86, -.88], size: [.43, 8.2, 16.7], tint: '#6c7266' })
      frame.push({ at: [side * 1.95, .095, -.8], size: [.052, .016, 14.1], tint: '#aa996c' })
      frame.push({ at: [side * 2.08, .095, -.8], size: [.024, .016, 14.1], tint: '#947d59' })
    }
    frame.push({ at: [0, 4.18, -8.45], size: [13.7, 8.37, .59], tint: '#676f62' })
    return { frame, shelves: builtShelves() }
  }, [])
  return <>
    <Masonry pieces={built.frame} seed={98} />
    <Masonry pieces={built.shelves.walls} seed={15} />
    <Masonry pieces={built.shelves.books} seed={62} />
    <StoneArch positions={ARCH_POSITIONS} radius={5.83} width={.38} depth={.43} color="#7d8b80" />
    <StoneArch positions={[[0, 3.75, -7.81]]} radius={1.95} width={.36} depth={.36} color="#b5a387" />
    <mesh position={[0, 2.49, -8.11]}>
      <boxGeometry args={[3.52, 4.9, .18]} />
      <meshStandardMaterial color="#242f33" roughness={.86} />
    </mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[(i - 1.5) * .82, 2.72, -7.98]}>
      <boxGeometry args={[.032, 5.05, .04]} />
      <meshStandardMaterial color="#8e805f" metalness={.65} roughness={.49} />
    </mesh>)}
    <mesh position={[0, 3.5, -7.94]}><torusGeometry args={[1.10, .035, 8, 64]} /><meshStandardMaterial color="#ae895f" metalness={.62} roughness={.33} /></mesh>
    <mesh position={[0, 3.5, -7.93]}><torusGeometry args={[.87, .013, 5, 38]} /><meshStandardMaterial color="#937f5b" metalness={.57} roughness={.38} /></mesh>
    <Glow at={[0, 3.5, -7.91]} color="#94bfca" scale={4.1} intensity={.22} />
    <Shaft source={[0, 3.7, -7.92]} end={[0, 1.10, 2.25]} width={1.2} color="#9dbfd1" opacity={.065} />
    <Sconces fixtures={LAMPS} reducedMotion={reducedMotion} />
  </>
}

function drawSigil(index: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const wash = ctx.createLinearGradient(0, 0, 256, 256)
  wash.addColorStop(0, ['#665043', '#405854', '#564b66'][index])
  wash.addColorStop(1, '#15202a')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 256, 256)
  const random = seeded(index * 24 + 541)
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = random() > .5 ? '#e7dfa815' : '#080d1117'
    ctx.fillRect(random() * 256, random() * 256, 1 + random() * 3, 1 + random() * 2)
  }
  ctx.strokeStyle = '#baa375'
  ctx.lineWidth = 3
  ctx.strokeRect(14, 16, 228, 224)
  ctx.strokeStyle = '#baa37590'
  ctx.lineWidth = 1.6
  ctx.strokeRect(24, 28, 208, 200)
  ctx.strokeStyle = SYMBOL_COLORS[index]
  ctx.fillStyle = SYMBOL_COLORS[index]
  ctx.shadowColor = SYMBOL_COLORS[index]
  ctx.shadowBlur = 7
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 9
  if (index === 0) {
    ctx.beginPath()
    ctx.arc(128, 126, 49, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(128, 126, 11, 0, Math.PI * 2)
    ctx.fill()
  } else if (index === 1) {
    ctx.beginPath()
    ctx.moveTo(128, 77)
    ctx.lineTo(188, 166)
    ctx.lineTo(68, 166)
    ctx.closePath()
    ctx.stroke()
  } else {
    for (const y of [101, 127, 153]) {
      ctx.beginPath()
      ctx.moveTo(62, y)
      ctx.bezierCurveTo(91, y - 32, 109, y + 27, 134, y)
      ctx.bezierCurveTo(158, y - 29, 169, y + 22, 192, y)
      ctx.stroke()
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

function Drums({ values, solved, onControl, reducedMotion }: RoomProps) {
  const sigils = useMemo(() => [drawSigil(0), drawSigil(1), drawSigil(2)], [])
  const edging = useMemo(() => assembleParts([0, 1, 2].flatMap((face) => [-1, 1].map((side) => {
    const angle = face * DRUM_STEP
    const x = side * .51
    return {
      geometry: new THREE.BoxGeometry(.046, .91, .060),
      at: [x * Math.cos(angle) + .339 * Math.sin(angle), .06, -x * Math.sin(angle) + .339 * Math.cos(angle)] as Point,
      rotation: [0, angle, 0] as Point,
      color: COPPER,
    }
  }))), [])
  useEffect(() => () => sigils.forEach((texture) => texture.dispose()), [sigils])
  useEffect(() => () => edging.dispose(), [edging])
  return <>
    {STATIONS.map(({ index, x }) => <Drum key={index} x={x} index={index} value={values[index]}
      solved={solved} onControl={onControl} reducedMotion={reducedMotion} sigils={sigils} edging={edging} />)}
    {[-.7, .7].map((x) => <group key={x} position={[x, 1.3, .56]} rotation-z={Math.PI / 2}>
      <mesh><cylinderGeometry args={[.046, .046, .58, 10]} /><meshStandardMaterial color={COPPER} metalness={.64} roughness={.41} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position-y={(i - 1) * .14} rotation-x={Math.PI / 2}>
        <torusGeometry args={[.094, .025, 6, 15]} />
        <meshStandardMaterial color={JADE} metalness={.48} roughness={.55} />
      </mesh>)}
    </group>)}
  </>
}

function Drum({ x, index, value, sigils, solved, reducedMotion, onControl, edging }: {
  x: number; index: ControlIndex; value: number; sigils: THREE.Texture[]
  solved: boolean; reducedMotion: boolean; onControl: RoomProps['onControl']
  edging: THREE.BufferGeometry
}) {
  const cylinder = useRef<THREE.Group>(null)
  const [firstAngle] = useState(-value * DRUM_STEP)
  useFrame((_, delta) => {
    if (!cylinder.current) return
    const current = cylinder.current.rotation.y
    const target = -value * DRUM_STEP
    const turn = Math.atan2(Math.sin(target - current), Math.cos(target - current))
    cylinder.current.rotation.y = reducedMotion ? target : THREE.MathUtils.damp(current, current + turn, 7.5, delta)
  })
  return <Station at={[x, 1.55, 1.15]} index={index} solved={solved} accent="#c6ad7a" onControl={onControl}
    hitSize={[1.36, 1.41, 1.18]} tagOffset={[0, -.62, .91]}>
    <mesh position-y={-.545}>
      <cylinderGeometry args={[.49, .51, .15, 12]} />
      <meshStandardMaterial color={JADE} metalness={.44} roughness={.51} />
    </mesh>
    <group ref={cylinder} rotation-y={firstAngle}>
      <mesh rotation-y={Math.PI} position-y={.06}>
        <cylinderGeometry args={[.64, .64, .93, 3]} />
        <meshStandardMaterial color="#725d45" metalness={.59} roughness={.48} />
      </mesh>
      <mesh position-y={.548}>
        <cylinderGeometry args={[.15, .21, .19, 10]} />
        <meshStandardMaterial color={COPPER} metalness={.75} roughness={.36} />
      </mesh>
      <mesh geometry={edging}>
        <meshStandardMaterial vertexColors metalness={.65} roughness={.43} />
      </mesh>
      {[0, 1, 2].map((face) => <group key={face} rotation-y={face * DRUM_STEP}>
        <mesh position={[0, .06, .334]}>
          <planeGeometry args={[.96, .86]} />
          <meshStandardMaterial map={sigils[face]} emissiveMap={sigils[face]} emissive="#ffffff"
            emissiveIntensity={solved ? .39 : .21} roughness={.73} metalness={.14} />
        </mesh>
      </group>)}
    </group>
    {solved && <Glow at={[0, .02, .62]} scale={1.7} color={SYMBOL_COLORS[value]} intensity={.24} />}
  </Station>
}

function CopperTray({ solved, reducedMotion }: { solved: boolean; reducedMotion: boolean }) {
  const tray = useRef<THREE.Group>(null)
  const paper = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 420
    canvas.height = 210
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#e9d9ad'
    ctx.fillRect(0, 0, 420, 210)
    ctx.strokeStyle = '#977f55'
    ctx.strokeRect(9, 8, 402, 194)
    ctx.strokeRect(13, 12, 394, 186)
    ctx.strokeStyle = '#817658'
    for (const y of [50, 74, 98, 122, 146, 170]) {
      ctx.beginPath()
      ctx.moveTo(113, y)
      ctx.lineTo(381, y)
      ctx.stroke()
    }
    ctx.lineWidth = 2
    ctx.strokeStyle = '#7e7556'
    ctx.beginPath()
    ctx.arc(69, 80, 32, .2, Math.PI * 1.8)
    ctx.stroke()
    ctx.moveTo(53, 83)
    ctx.quadraticCurveTo(71, 56, 83, 82)
    ctx.lineTo(96, 101)
    ctx.stroke()
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => paper.dispose(), [paper])
  useFrame((_, delta) => {
    if (!tray.current) return
    const destination = solved ? 2.43 : 1.09
    tray.current.position.z = reducedMotion ? destination : THREE.MathUtils.damp(tray.current.position.z, destination, 3.8, delta)
  })
  return <>
    <group ref={tray} position={[0, .82, 1.09]}>
      <mesh><boxGeometry args={[2.52, .12, 1.06]} /><meshStandardMaterial color={DARK_WOOD} roughness={.71} /></mesh>
      <mesh position={[0, -.023, .57]}><boxGeometry args={[2.53, .183, .16]} /><meshStandardMaterial color={COPPER} metalness={.63} roughness={.37} /></mesh>
      {!solved && <mesh position-y={.068} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.26, .86]} />
        <meshStandardMaterial map={paper} roughness={.94} emissiveMap={paper} emissive="#fff3c7" emissiveIntensity={.29} />
      </mesh>}
    </group>
    {solved && <FoundObject at={[0, 2.78, -.12]} reducedMotion={reducedMotion}>
      <mesh>
        <planeGeometry args={[1.88, .94]} />
        <meshStandardMaterial map={paper} roughness={.96} emissiveMap={paper} emissive="#fff1cc" emissiveIntensity={.33} />
      </mesh>
      {[-1, 1].map((side) => <mesh key={side} position-x={side * .925}>
        <cylinderGeometry args={[.036, .036, .98, 9]} />
        <meshStandardMaterial color="#c5a978" metalness={.35} roughness={.66} />
      </mesh>)}
      <Glow at={[0, 0, -.046]} scale={3.4} color="#ffe6b1" intensity={.29} />
    </FoundObject>}
  </>
}

function Desk({ solved, reducedMotion }: { solved: boolean; reducedMotion: boolean }) {
  const parts: Block[] = useMemo(() => [
    { at: [0, .18, 1.07], size: [4.96, .34, 1.88], tint: '#625545' },
    { at: [0, .51, 1.07], size: [4.55, .33, 1.63], tint: DARK_WOOD },
    { at: [0, .94, 1.04], size: [5.03, .19, 1.91], tint: '#8a7556' },
    { at: [0, 1.065, 1.02], size: [4.85, .08, 1.73], tint: '#746753' },
    { at: [0, .72, 1.934], size: [2.64, .086, .031], tint: COPPER },
    { at: [0, .88, 1.934], size: [2.64, .035, .031], tint: COPPER },
    ...[-1, 1].flatMap((side): Block[] => [
      { at: [side * 1.91, .63, 1.95], size: [.88, .36, .055], tint: JADE },
      { at: [side * 1.91, .62, 2.01], size: [.25, .038, .037], tint: COPPER },
    ]),
  ], [])
  return <>
    <FloorShade at={[0, .095, 1.18]} extent={[6.52, 4.10]} opacity={.64} />
    <Masonry pieces={parts} seed={83} />
    <CopperTray solved={solved} reducedMotion={reducedMotion} />
    <PenRoll at={[-2.16, 1.17, .91]} />
    <PenRoll at={[2.19, 1.17, .71]} />
  </>
}

function PenRoll({ at }: { at: Point }) {
  return <group position={at} rotation={[0, .25, Math.PI / 2]}>
    <mesh>
      <cylinderGeometry args={[.11, .11, .57, 15, 1, true]} />
      <meshStandardMaterial color="#ac9267" roughness={.89} side={THREE.DoubleSide} />
    </mesh>
    <mesh><cylinderGeometry args={[.116, .116, .088, 12, 1, true]} /><meshStandardMaterial color="#657c73" roughness={.74} side={THREE.DoubleSide} /></mesh>
  </group>
}

export function Palimpsest(props: RoomProps) {
  return <group name="Arquivo Inferior">
    <ambientLight intensity={.55} color="#9aa9aa" />
    <hemisphereLight args={['#bacdd0', '#646157', 1.55]} />
    <directionalLight position={[-4.4, 7.1, 6]} intensity={1.7} color="#ffe0aa" />
    <pointLight position={[1.6, 4.9, -1.8]} intensity={31} distance={13} color="#a9ccdf" />
    <ArchiveStructure reducedMotion={props.reducedMotion} />
    {[-1, 1].map((side) => <FloorShade key={side} at={[side * 4.2, .096, -3.93]} extent={[4.35, 12.2]} opacity={.53} />)}
    <Desk solved={props.solved} reducedMotion={props.reducedMotion} />
    <Drums {...props} />
    <AirDust color="#e0d0ae" seed={37} reducedMotion={props.reducedMotion} />
  </group>
}
