import type { AtlasGuidance } from '../../ui/AtlasMarks'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AtlasMiniatures } from './AtlasMiniatures'
import { getGlowTexture } from '../../../lib/particleTextures'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { GeometryAttachment } from '../GeometryAttachment'
import { ATLAS_ROUTES, atlasHeight, atlasZoom, makeContourLines, makeRelief, makeRoute, type AtlasSiteId } from './atlasGeometry'

const TARGET: [number, number, number] = [0, 3.15, 0]

function FitCamera() {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera) || !(size.width > 0 && size.height > 0)) return
    camera.zoom = atlasZoom(size.width, size.height)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, invalidate, size.height, size.width])
  return null
}

function MapTray() {
  const relief = useMemo(() => makeRelief(), [])
  const contours = useMemo(() => makeBufferGeometry(makeContourLines()), [])
  const shadow = useMemo(() => getGlowTexture(), [])
  useEffect(() => () => {
    relief.top.dispose()
    relief.sides.dispose()
  }, [relief])

  return <>
    <mesh position={[0, -5.17, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[165, 128]} />
      <meshBasicMaterial color="#071b14" map={shadow} transparent opacity={.44} depthWrite={false} />
    </mesh>
    <RoundedBox args={[111.4, 2.65, 83.3]} radius={1.31} smoothness={2} position={[0, -3.77, 0]}>
      <meshStandardMaterial color="#2d413d" roughness={.72} metalness={.15} />
    </RoundedBox>
    <RoundedBox args={[109.6, 1.93, 81.3]} radius={.85} smoothness={2} position={[0, -1.88, 0]}>
      <meshStandardMaterial color="#997447" roughness={.59} metalness={.49} />
    </RoundedBox>
    <RoundedBox args={[107.8, .75, 79.5]} radius={.34} smoothness={2} position={[0, -.92, 0]}>
      <meshStandardMaterial color="#566256" roughness={.81} metalness={.22} />
    </RoundedBox>
    <mesh geometry={relief.top} name="Relevo das dunas do santuário">
      <meshStandardMaterial vertexColors roughness={.92} />
    </mesh>
    <mesh geometry={relief.sides}>
      <meshStandardMaterial vertexColors roughness={.9} side={THREE.DoubleSide} />
    </mesh>
    <lineSegments>
      <GeometryAttachment geometry={contours} />
      <lineBasicMaterial color="#dbc5a1" transparent opacity={.29} depthWrite={false} />
    </lineSegments>
    {[-1, 1].flatMap((side) => [-1, 1].map((end) => <mesh key={side + ':' + end} position={[53.57 * side, -.42, 39.25 * end]}>
      <cylinderGeometry args={[.70, .80, .23, 10]} />
      <meshStandardMaterial color="#ae905c" metalness={.65} roughness={.52} />
    </mesh>))}
  </>
}

function Compass() {
  const plate = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const context = canvas.getContext('2d')
    if (context) {
      context.translate(128, 128)
      context.fillStyle = '#334940'
      context.beginPath()
      context.arc(0, 0, 118, 0, Math.PI * 2)
      context.fill()
      for (const radius of [101, 111]) {
        context.beginPath()
        context.arc(0, 0, radius, 0, Math.PI * 2)
        context.strokeStyle = '#c2a174'
        context.lineWidth = radius === 111 ? 3 : 1.5
        context.stroke()
      }
      context.fillStyle = '#d8b783'
      context.beginPath()
      context.moveTo(0, -74)
      context.lineTo(24, 40)
      context.lineTo(0, 21)
      context.lineTo(-24, 40)
      context.closePath()
      context.fill()
      context.fillStyle = '#8e7654'
      context.beginPath()
      context.moveTo(0, -74)
      context.lineTo(0, 21)
      context.lineTo(-24, 40)
      context.closePath()
      context.fill()
      context.fillStyle = '#e1c69b'
      context.font = '600 47px Georgia'
      context.textAlign = 'center'
      context.fillText('N', 0, 86)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => plate.dispose(), [plate])
  const x = -42.7
  const z = -28.9
  return <mesh position={[x, atlasHeight(x, z) + .80, z]} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[5.2, 36]} />
    <meshStandardMaterial map={plate} transparent roughness={.81} />
  </mesh>
}

function SanctuaryEmblem() {
  const colonnade = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const places = colonnade.current
    if (!places) return
    const post = new THREE.Object3D()
    for (let i = 0; i < 9; i++) {
      const rotation = i * Math.PI * 2 / 9
      post.position.set(Math.cos(rotation) * 5.94, .91, Math.sin(rotation) * 5.94)
      post.rotation.y = rotation
      post.updateMatrix()
      places.setMatrixAt(i, post.matrix)
    }
    places.instanceMatrix.needsUpdate = true
    places.computeBoundingSphere()
  }, [])
  return <group position={[0, atlasHeight(0, 0) + .08, 0]} name="Círculo das nove lâminas">
    <mesh position-y={.17}>
      <cylinderGeometry args={[8.15, 8.43, .32, 36]} />
      <meshStandardMaterial color="#6a705b" roughness={.94} />
    </mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={.345}>
      <ringGeometry args={[7.15, 7.48, 40]} />
      <meshStandardMaterial color="#a69368" roughness={.62} metalness={.44} />
    </mesh>
    <instancedMesh ref={colonnade} args={[undefined, undefined, 9]}>
      <cylinderGeometry args={[.48, .64, 1.13, 6]} />
      <meshStandardMaterial color="#b7a586" roughness={.83} />
    </instancedMesh>
    <mesh position-y={1.45} rotation-y={Math.PI / 4}>
      <boxGeometry args={[1.85, 2.40, 1.85]} />
      <meshStandardMaterial color="#6f7d68" roughness={.89} />
    </mesh>
    <mesh position-y={2.82} rotation-y={Math.PI / 4}>
      <cylinderGeometry args={[.26, 1.48, .67, 4]} />
      <meshStandardMaterial color="#354f46" roughness={.77} />
    </mesh>
  </group>
}

function AtlasRoutes({ selected, locked, completed }: { selected: string; locked: readonly string[]; completed: readonly string[] }) {
  const paths = useMemo(() => ATLAS_ROUTES.map((route) => {
    const { positions, indices } = makeRoute(route.from, route.to, route.via)
    return makeBufferGeometry(positions, {}, indices)
  }), [])
  return <group name="Trajetos gravados">
    {ATLAS_ROUTES.map(({ from, to }, index) => {
      const closed = locked.includes(from) || locked.includes(to)
      const tracked = selected === from || selected === to
      const explored = completed.includes(from) && completed.includes(to)
      const tone = explored ? '#a8d3bc' : closed ? '#939b87' : '#d2ae77'
      return <mesh key={from + to}>
        <GeometryAttachment geometry={paths[index]} />
        <meshBasicMaterial color={tone} opacity={closed ? .50 : tracked ? 1 : .79} transparent
          side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    })}
  </group>
}

export function ReliefAtlasScene({ guidance, selected, locked, completed, reducedMotion, largeText, onPick, showFortress }: {
  selected: string
  locked: readonly string[]
  completed: readonly string[]
  guidance: AtlasGuidance
  reducedMotion: boolean
  largeText: boolean
  onPick: (id: AtlasSiteId) => void
  showFortress: boolean
}) {
  const canvas = useThree((state) => state.gl.domElement)
  return <>
    <color attach="background" args={['#203430']} />
    <hemisphereLight args={['#c0d1ba', '#405b56', 1.15]} />
    <directionalLight position={[-38, 47, -14]} color="#f7deb9" intensity={1.98} />
    <directionalLight position={[21, 25, 34]} color="#add6c7" intensity={.83} />
    <FitCamera />
    <MapTray />
    <Compass />
    <SanctuaryEmblem />
    <AtlasRoutes selected={selected} locked={locked} completed={completed} />
    <AtlasMiniatures guidance={guidance} selected={selected} locked={locked} completed={completed} onPick={onPick} largeText={largeText} showFortress={showFortress} />
    <OrbitControls domElement={canvas.parentElement ?? canvas} target={TARGET} enableDamping={!reducedMotion} dampingFactor={.092}
      enablePan={false} enableZoom={false} rotateSpeed={.55}
      minPolarAngle={.37} maxPolarAngle={1.03} minAzimuthAngle={-1.21} maxAzimuthAngle={1.21} />
  </>
}
