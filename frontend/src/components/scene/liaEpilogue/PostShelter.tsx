import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FloorShade, Glow, Masonry } from '../investigation/RoomPrimitives'
import { seeded, type Block, type Point } from '../investigation/roomGeometry'
import { TABLE_CENTER, type Verdict } from './postGeometry'

const WOOD = '#745c48'
const PALE_WOOD = '#a28663'
const BRONZE = '#b89c63'
const POSTS: Point[] = [[-1.59, 0, .31], [-1.59, 0, 4.39], [2.37, 0, .31], [2.37, 0, 4.39]]

function ropeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const rand = seeded(572)
  ctx.fillStyle = '#b89e73'
  ctx.fillRect(0, 0, 256, 256)
  for (let t = 0; t < 256; t += 2) {
    ctx.fillStyle = rand() > .55 ? '#f1dcc458' : '#735d4f34'
    ctx.fillRect(0, t, 256, 1)
    ctx.fillRect(t, 0, 1, 256)
  }
  for (const edge of [5, 237]) {
    ctx.fillStyle = '#4e6963'
    ctx.fillRect(edge, 0, 14, 256)
    ctx.strokeStyle = '#e5c7a0'
    ctx.lineWidth = 2
    for (let y = 0; y < 256; y += 19) {
      ctx.beginPath()
      ctx.moveTo(edge + 1, y)
      ctx.lineTo(edge + 12, y + 9)
      ctx.lineTo(edge + 1, y + 18)
      ctx.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function shadeHeight(x: number, z: number, sway: number) {
  const stretch = (1 - (x / 2.24) ** 2)
  const slack = Math.sin((z + 2.19) * Math.PI / 4.38)
  return .02 + stretch * (.50 - .175 * slack + Math.sin(sway + x * 2.6 + z * 1.8) * .042 * slack)
}

function WovenShade({ reducedMotion }: { reducedMotion: boolean }) {
  const geo = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(4.48, 4.38, 15, 12)
    mesh.rotateX(-Math.PI / 2)
    const positions = mesh.attributes.position
    for (let index = 0; index < positions.count; index++) {
      positions.setY(index, shadeHeight(positions.getX(index), positions.getZ(index), 0))
    }
    mesh.computeVertexNormals()
    return mesh
  }, [])
  const weave = useMemo(() => ropeTexture(), [])
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => () => weave.dispose(), [weave])
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const positions = geo.attributes.position
    const drift = clock.elapsedTime * 1.16
    for (let index = 0; index < positions.count; index++) {
      positions.setY(index, shadeHeight(positions.getX(index), positions.getZ(index), drift))
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  })
  return <mesh geometry={geo} position={[TABLE_CENTER[0], 3.02, TABLE_CENTER[2]]} castShadow receiveShadow>
    <meshStandardMaterial map={weave} bumpMap={weave} bumpScale={.057} side={THREE.DoubleSide} roughness={.95} />
  </mesh>
}

function Guyline({ start, end }: { start: Point; end: Point }) {
  const setup = useMemo(() => {
    const a = new THREE.Vector3(...start)
    const b = new THREE.Vector3(...end)
    const edge = b.clone().sub(a)
    return {
      center: a.add(b).multiplyScalar(.5),
      length: edge.length(),
      rotation: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), edge.normalize()),
    }
  }, [start, end])
  return <mesh position={setup.center} quaternion={setup.rotation}>
    <cylinderGeometry args={[.017, .017, setup.length, 5]} />
    <meshStandardMaterial color="#8e7357" roughness={.97} />
  </mesh>
}

export function Pot({ at, color, scale = 1, tilt = 0 }: { at: Point; color: string; scale?: number; tilt?: number }) {
  const profile = useMemo(() => [[.055, 0], [.16, .01], [.215, .075], [.279, .23], [.254, .37],
    [.188, .455], [.135, .463], [.126, .51], [.158, .535], [.153, .57], [.124, .58], [.11, .548]]
    .map(([x, y]) => new THREE.Vector2(x, y)), [])
  return <group position={at} scale={scale} rotation-z={tilt}>
    <mesh castShadow>
      <latheGeometry args={[profile, 24]} />
      <meshStandardMaterial color={color} roughness={.51} metalness={.15} side={THREE.DoubleSide} />
    </mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={.499}>
      <circleGeometry args={[.112, 24]} />
      <meshStandardMaterial color="#432f27" roughness={.95} />
    </mesh>
    <mesh rotation-x={Math.PI / 2} position-y={.35}>
      <torusGeometry args={[.259, .012, 5, 24]} />
      <meshStandardMaterial color="#c8a579" roughness={.76} metalness={.23} />
    </mesh>
  </group>
}

function TravellerLamp({ reducedMotion }: { reducedMotion: boolean }) {
  const wick = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (!wick.current) return
    const lighting = reducedMotion ? 1 : .93 + Math.sin(clock.elapsedTime * 8.9) * .057
    wick.current.color.setRGB(1.58 * lighting, .91 * lighting, .45 * lighting)
  })
  return <group position={[1.81, 2.05, .40]}>
    <mesh position-y={.47}><cylinderGeometry args={[.019, .019, .99, 8]} /><meshStandardMaterial color="#7d664a" metalness={.54} roughness={.48} /></mesh>
    <mesh><cylinderGeometry args={[.16, .13, .35, 8]} /><meshBasicMaterial ref={wick} color="#ffe0a6" toneMapped={false} /></mesh>
    {[-.17, .17].map((y) => <mesh key={y} position-y={y}>
      <cylinderGeometry args={[.18, .23, .075, 8]} />
      <meshStandardMaterial color="#676452" metalness={.57} roughness={.43} />
    </mesh>)}
    <Glow at={[0, 0, .035]} color="#ffbe70" scale={1.25} intensity={.34} />
  </group>
}

function ArchivePlaque({ verdict }: { verdict: Verdict }) {
  const ink = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 196
    canvas.height = 112
    const ctx = canvas.getContext('2d')!
    const open = verdict === 'share'
    ctx.fillStyle = open ? '#416359' : '#685442'
    ctx.fillRect(0, 0, 196, 112)
    ctx.strokeStyle = '#ddc193'
    ctx.lineWidth = 3
    ctx.strokeRect(5, 5, 186, 102)
    ctx.beginPath()
    ctx.moveTo(57, 72)
    ctx.lineTo(57, 37)
    ctx.quadraticCurveTo(79, 24, 98, 42)
    ctx.quadraticCurveTo(119, 24, 139, 37)
    ctx.lineTo(139, 72)
    ctx.quadraticCurveTo(118, 61, 98, 80)
    ctx.quadraticCurveTo(79, 61, 57, 72)
    ctx.closePath()
    ctx.moveTo(98, 43)
    ctx.lineTo(98, 80)
    ctx.stroke()
    if (open) {
      ctx.strokeStyle = '#a9dfd1'
      for (const x of [40, 157]) {
        ctx.beginPath()
        ctx.moveTo(x, 44)
        ctx.lineTo(x, 64)
        ctx.moveTo(x - 9, 54)
        ctx.lineTo(x + 9, 54)
        ctx.stroke()
      }
    } else {
      ctx.beginPath()
      ctx.arc(98, 58, 10, 0, Math.PI * 2)
      ctx.stroke()
    }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [verdict])
  useEffect(() => () => ink.dispose(), [ink])
  return <group position={[-.97, 1.98, .40]} rotation-y={.1}>
    <mesh><boxGeometry args={[1.23, .73, .094]} /><meshStandardMaterial color="#7d5f46" roughness={.81} /></mesh>
    <mesh position-z={.053}><planeGeometry args={[1.13, .645]} /><meshStandardMaterial map={ink} roughness={.91} /></mesh>
    <Guyline start={[-.46, .34, -.02]} end={[.03, .91, -.01]} />
    <Guyline start={[.46, .34, -.02]} end={[.03, .91, -.01]} />
  </group>
}

export function PostShelter({ verdict, reducedMotion }: { verdict: Verdict; reducedMotion: boolean }) {
  const timbers = useMemo(() => {
    const wood: Block[] = []
    for (const [x, , z] of POSTS) {
      wood.push({ at: [x, 1.54, z], size: [.164, 3.04, .175], tint: WOOD })
      wood.push({ at: [x, .13, z], size: [.36, .26, .36], tint: '#736754' })
      wood.push({ at: [x, 2.93, z], size: [.288, .19, .283], tint: '#ad8a61' })
      for (let wrap = 0; wrap < 3; wrap++) {
        wood.push({ at: [x, 2.76 - wrap * .039, z], size: [.189, .026, .202], tint: '#c3a16b' })
      }
    }
    for (const x of [-1.59, 2.37]) wood.push({ at: [x, 3.018, 2.35], size: [.161, .172, 4.38], tint: PALE_WOOD })
    for (const z of [.31, 4.39]) {
      wood.push({ at: [.38, 3.018, z], size: [4.27, .152, .151], tint: PALE_WOOD })
      wood.push({ at: [.38, 3.522, z], size: [.099, .107, .136], tint: '#997b55' })
    }
    wood.push({ at: [.38, 3.52, 2.35], size: [.086, .095, 4.34], tint: PALE_WOOD })
    for (let plank = 0; plank < 12; plank++) {
      const x = .38 + (plank - 5.5) * .34
      wood.push({ at: [x, .115, 2.42], size: [.32, .135, 4.46 - (plank % 3 ? 0 : .041)], tint: plank % 3 ? '#85725a' : '#9d8467' })
    }
    for (const side of [-1, 1]) {
      const x = .38 + side * 1.47
      wood.push({ at: [x, .43, 1.60], size: [.68, .11, .47], tint: '#90795a' })
      wood.push({ at: [x, .26, 1.57], size: [.39, .3, .33], tint: WOOD })
    }
    wood.push({ at: [-1.24, .32, .63], size: [.73, .36, .56], tint: '#6c5b45' })
    wood.push({ at: [-1.24, .518, .63], size: [.805, .092, .64], tint: '#927755' })
    wood.push({ at: [-1.24, .41, .924], size: [.185, .15, .046], tint: BRONZE })
    return wood
  }, [])
  return <>
    <FloorShade at={[.38, .093, 2.35]} extent={[6.1, 6.7]} opacity={.57} />
    <Masonry pieces={timbers} seed={715} />
    <WovenShade reducedMotion={reducedMotion} />
    <Guyline start={[-1.68, 2.97, .17]} end={[-2.83, .027, -.44]} />
    <Guyline start={[2.45, 2.96, 4.54]} end={[3.55, .009, 5.39]} />
    <Guyline start={[-1.70, 2.96, 4.52]} end={[-2.79, .019, 5.39]} />
    <Pot at={[-.93, .17, .54]} color="#9b8765" scale={1.09} />
    <Pot at={[-1.34, .17, 1.00]} color="#7b7062" scale={.73} />
    <Pot at={[1.89, .17, .83]} color="#537470" scale={.90} tilt={-.08} />
    <ArchivePlaque verdict={verdict} />
    <TravellerLamp reducedMotion={reducedMotion} />
  </>
}
