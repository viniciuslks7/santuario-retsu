import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FloorShade, Glow, Masonry, Shaft } from '../investigation/RoomPrimitives'
import { seeded, type Block } from '../investigation/roomGeometry'
import { TABLE_CENTER, type Pick, type Verdict } from './postGeometry'

const DRAWING_Y = 1.205
const SHEET_WIDTH = 1.88
const SHEET_DEPTH = 1.18
const COPPER = '#ae9368'
const TABLE_WOOD = '#746049'

function cartographyTexture(verdict: Verdict, published: boolean) {
  const art = document.createElement('canvas')
  art.width = 768
  art.height = 512
  const ctx = art.getContext('2d')!
  const shade = ctx.createRadialGradient(374, 258, 32, 401, 261, 494)
  shade.addColorStop(0, '#f2e5bd')
  shade.addColorStop(.64, '#ddc696')
  shade.addColorStop(1, '#9f895e')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 768, 512)
  const random = seeded(1915)
  for (let speck = 0; speck < 2500; speck++) {
    ctx.fillStyle = random() > .5 ? '#725d4021' : '#f6ecc338'
    ctx.fillRect(random() * 768, random() * 512, 1.2 + random() * 3, 1.1 + random() * 1.2)
  }
  ctx.strokeStyle = '#886a49'
  ctx.lineWidth = 3
  ctx.strokeRect(19, 19, 730, 472)
  ctx.lineWidth = 1.5
  ctx.strokeRect(27, 27, 715, 458)
  ctx.strokeStyle = '#977c4a62'
  for (let row = 71; row < 480; row += 37) {
    ctx.beginPath()
    ctx.moveTo(31, row)
    ctx.lineTo(737, row)
    ctx.stroke()
  }
  for (let col = 51; col < 738; col += 47) {
    ctx.beginPath()
    ctx.moveTo(col, 31)
    ctx.lineTo(col, 477)
    ctx.stroke()
  }
  const contours = [
    [167, 313, 95, 52],
    [283, 212, 61, 110],
    [492, 290, 128, 111],
    [617, 147, 74, 66],
  ]
  contours.forEach(([x, y, rx, ry], terrain) => {
    for (let ring = 0; ring < 5; ring++) {
      const r = .49 + ring * .14
      ctx.beginPath()
      for (let point = 0; point <= 80; point++) {
        const angle = point / 80 * Math.PI * 2
        const offset = 1 + Math.sin(angle * 2 + terrain) * .20 + Math.cos(angle * 3 - ring) * .085
        const sx = x + Math.cos(angle) * rx * r * offset
        const sy = y + Math.sin(angle) * ry * r * offset
        if (point === 0) ctx.moveTo(sx, sy)
        else ctx.lineTo(sx, sy)
      }
      ctx.stroke()
    }
  })
  const route: [number, number][] = [[625, 410], [501, 402], [413, 352], [353, 304], [271, 301], [208, 242], [178, 176], [112, 115]]
  ctx.strokeStyle = verdict === 'share' ? '#416862' : '#875a49'
  ctx.lineWidth = 5
  ctx.setLineDash([10, 7])
  ctx.beginPath()
  route.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#50483c'
  ctx.strokeStyle = '#f9e9ba'
  for (const [x, y] of route) {
    ctx.beginPath()
    ctx.arc(x, y, 7.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.textAlign = 'left'
  ctx.fillStyle = '#584730'
  ctx.font = 'bold 26px Georgia'
  ctx.fillText('A rota do posto', 50, 69)
  ctx.font = '21px Georgia'
  ctx.fillText('Portão', 67, 154)
  ctx.fillText('Bica', 579, 376)
  ctx.fillText('Ninho', 182, 222)
  ctx.font = 'italic 28px Georgia'
  ctx.fillText('Lyana', 564, 91)
  if (published) {
    ctx.fillStyle = '#416865'
    ctx.font = 'italic 29px Georgia'
    ctx.fillText('Lia', 652, 113)
    ctx.strokeStyle = '#557977'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(642, 123)
    ctx.quadraticCurveTo(664, 128, 696, 115)
    ctx.stroke()
  }
  const map = new THREE.CanvasTexture(art)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 3
  return map
}

function Drawing({ choice, verdict, reducedMotion }: { choice?: Pick; verdict: Verdict; reducedMotion: boolean }) {
  const rolled = choice === 1
  const roll = useRef(rolled && reducedMotion ? 1 : 0)
  const drawn = useRef(-1)
  const shape = useMemo(() => {
    const paper = new THREE.PlaneGeometry(SHEET_WIDTH, SHEET_DEPTH, 2, 39)
    paper.rotateX(-Math.PI / 2)
    const coords = paper.attributes.position
    const originals = new Float32Array(coords.count)
    for (let i = 0; i < coords.count; i++) originals[i] = coords.getZ(i)
    return { paper, originals }
  }, [])
  const layer = useMemo(() => cartographyTexture(verdict, choice === 0), [verdict, choice])
  useEffect(() => () => shape.paper.dispose(), [shape])
  useEffect(() => () => layer.dispose(), [layer])
  useFrame((_, delta) => {
    const goal = rolled ? 1 : 0
    const value = reducedMotion ? goal : THREE.MathUtils.damp(roll.current, goal, 3.25, delta)
    roll.current = delta > 0 && Math.abs(goal - value) < .001 ? goal : value
    if (roll.current === drawn.current) return
    drawn.current = roll.current
    const curlStart = SHEET_DEPTH * (.5 - roll.current)
    const coords = shape.paper.attributes.position
    for (let i = 0; i < coords.count; i++) {
      const z = shape.originals[i]
      const curved = Math.max(0, z - curlStart) / .082
      const radius = .081 + curved * .002
      coords.setZ(i, curved === 0 ? z : curlStart + Math.sin(curved) * radius)
      coords.setY(i, (1 - Math.cos(curved)) * radius + (curved > 0 ? curved * .0013 : 0))
    }
    coords.needsUpdate = true
    shape.paper.computeVertexNormals()
  })
  return <group position-y={DRAWING_Y}>
    <mesh geometry={shape.paper} receiveShadow>
      <meshStandardMaterial map={layer} roughness={.92} side={THREE.DoubleSide} emissiveMap={layer} emissive="#e6cc9c" emissiveIntensity={.125} />
    </mesh>
    {choice === 0 && [-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={sx + '/' + sz} position={[sx * .865, .022, sz * .515]}>
      <cylinderGeometry args={[.058, .074, .038, 12]} />
      <meshStandardMaterial color="#998357" roughness={.42} metalness={.62} />
    </mesh>))}
  </group>
}

function BorrowedCloth() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#727760'
    ctx.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 256; i += 9) {
      ctx.fillStyle = i % 3 ? '#c6b391' : '#918068'
      ctx.fillRect(i, 0, 2, 128)
    }
    for (let i = 0; i < 128; i += 6) {
      ctx.fillStyle = '#e3c99c3d'
      ctx.fillRect(0, i, 256, 1)
    }
    ctx.fillStyle = '#8c5942'
    ctx.fillRect(7, 0, 18, 128)
    ctx.fillRect(228, 0, 18, 128)
    const cloth = new THREE.CanvasTexture(canvas)
    cloth.colorSpace = THREE.SRGBColorSpace
    return cloth
  }, [])
  const drape = useMemo(() => {
    const folded = new THREE.PlaneGeometry(.68, 1.12, 6, 16)
    folded.rotateX(-Math.PI / 2)
    const points = folded.attributes.position
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i)
      const z = points.getZ(i)
      const overhang = Math.max(0, z - .155)
      points.setY(i, Math.sin(x * 27.2 - z * 5.74) * .018 - Math.pow(overhang, 1.3) * 1.96)
      if (overhang > 0) points.setZ(i, .155 + overhang * .29)
    }
    folded.computeVertexNormals()
    return folded
  }, [])
  useEffect(() => () => drape.dispose(), [drape])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh geometry={drape} position={[-1.035, DRAWING_Y + .021, .42]} rotation-y={.045}>
    <meshStandardMaterial map={texture} roughness={.96} side={THREE.DoubleSide} />
  </mesh>
}

function InkAndWax() {
  return <group>
    <mesh position={[1.02, DRAWING_Y + .123, -.43]}>
      <cylinderGeometry args={[.085, .132, .241, 9]} />
      <meshStandardMaterial color="#3e5a55" metalness={.19} roughness={.5} />
    </mesh>
    <mesh position={[1.02, DRAWING_Y + .246, -.43]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[.073, .015, 6, 24]} />
      <meshStandardMaterial color={COPPER} metalness={.61} roughness={.37} />
    </mesh>
    <mesh position={[1.13, DRAWING_Y + .397, -.44]} rotation-z={-.54}>
      <cylinderGeometry args={[.013, .009, .39, 6]} />
      <meshStandardMaterial color="#bba787" roughness={.73} />
    </mesh>
    <mesh position={[1.207, DRAWING_Y + .577, -.44]} rotation-z={-.56} scale={[.065, .156, .028]}>
      <sphereGeometry args={[1, 11, 7]} />
      <meshStandardMaterial color="#e8d5ab" roughness={.89} />
    </mesh>
    <mesh position={[.983, DRAWING_Y + .015, .445]}>
      <cylinderGeometry args={[.078, .082, .03, 13]} />
      <meshStandardMaterial color="#9a5847" roughness={.61} />
    </mesh>
  </group>
}

export function MapTable({ choice, verdict, reducedMotion }: { choice?: Pick; verdict: Verdict; reducedMotion: boolean }) {
  const assembly = useMemo(() => {
    const wood: Block[] = [
      { at: [0, 1.119, .035], size: [2.76, .132, 1.55], tint: '#9e815f' },
      { at: [0, .968, .718], size: [2.48, .18, .128], tint: TABLE_WOOD },
      { at: [0, .94, -.652], size: [2.48, .162, .132], tint: TABLE_WOOD },
      { at: [0, .942, .795], size: [1.68, .039, .018], tint: COPPER },
      { at: [0, .45, -.492], size: [2.22, .13, .139], tint: '#695d49' },
    ]
    for (const x of [-1.07, 1.07]) for (const z of [-.57, .62]) {
      wood.push({ at: [x, .581, z], size: [.157, .943, .153], tint: TABLE_WOOD })
      wood.push({ at: [x, .19, z], size: [.237, .111, .223], tint: COPPER })
    }
    return wood
  }, [])
  return <group position={TABLE_CENTER} name="Mesa de desenho de Lia">
    <FloorShade at={[0, .191, .068]} extent={[3.76, 2.71]} opacity={.62} />
    <Masonry pieces={assembly} seed={7897} />
    <Drawing choice={choice} verdict={verdict} reducedMotion={reducedMotion} />
    <BorrowedCloth />
    <InkAndWax />
    {choice === 1 && <Glow at={[0, 1.32, -.55]} color="#ffdd99" scale={1.18} intensity={.41} />}
    {choice === 1 && <Shaft source={[-.07, 1.31, -.54]} end={[-4.01, .55, -1.43]} width={.29} color="#ffd59c" opacity={.18} />}
  </group>
}
