import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getGlowTexture } from '../../../lib/particleTextures'
import { chamberRandom } from './chamberTextures'
import { DrawerBank, type DrawerCabinetLayout } from './DrawerBank'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'

type Point = [number, number, number]

function CabinetScrolls() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const rolls = mesh.current
    if (!rolls) return
    const random = chamberRandom(28)
    const stamp = new THREE.Object3D()
    const parchment = ['#b3a482', '#938365', '#c2a97c', '#778b82', '#9c8d74']
    for (let i = 0; i < 45; i++) {
      const level = Math.floor(i / 15)
      const stagger = i % 3
      stamp.position.set((i % 15 - 7) * .285, -.65 + level * .66 + stagger * .051, .07 - .09 * stagger)
      stamp.rotation.set(Math.PI / 2 + random() * .019, 0, 0)
      const roll = .058 + random() * .039
      stamp.scale.set(roll, .30 + random() * .17, roll)
      stamp.updateMatrix()
      rolls.setMatrixAt(i, stamp.matrix)
      rolls.setColorAt(i, new THREE.Color(parchment[i % parchment.length]))
    }
    rolls.instanceMatrix.needsUpdate = true
    if (rolls.instanceColor) rolls.instanceColor.needsUpdate = true
    rolls.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={mesh} args={[undefined, undefined, 45]}>
    <cylinderGeometry args={[1, 1, 1, 9]} />
    <meshStandardMaterial roughness={.92} />
  </instancedMesh>
}

const doorEdges: SceneryPiece[] = [-.88, .88].map((x) => ({ position: [x, 0, .102] }))
const doorBands: SceneryPiece[] = [-.63, 0, .63].map((y) => ({ position: [0, y, .111] }))
const registerShelves: SceneryPiece[] = [-.89, -.27, .35, .96].map((y) => ({ position: [0, y, .14] }))

function RegisterDoor({ side, timber, panel }: { side: number; timber: THREE.Texture; panel: (door: THREE.Group | null) => void }) {
  return <group position-x={side * 1.04} ref={panel}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[2.07, 2.10, .18]} />
      <meshStandardMaterial color="#aa947e" map={timber} roughness={.86} />
    </mesh>
    <SceneryInstances pieces={doorEdges}>
      <boxGeometry args={[.107, 2.11, .035]} />
      <meshStandardMaterial color="#987449" metalness={.50} roughness={.57} />
    </SceneryInstances>
    <SceneryInstances pieces={doorBands}>
      <boxGeometry args={[1.82, .028, .023]} />
      <meshStandardMaterial color="#826b48" metalness={.43} roughness={.62} />
    </SceneryInstances>
    <mesh position={[-side * .80, 0, .127]}>
      <boxGeometry args={[.095, .26, .047]} />
      <meshStandardMaterial color="#b08c58" metalness={.57} roughness={.52} />
    </mesh>
    <mesh position={[-side * .57, .30, .123]} rotation-z={Math.PI / 4}>
      <boxGeometry args={[.245, .245, .022]} />
      <meshStandardMaterial color="#656f61" roughness={.63} metalness={.49} />
    </mesh>
  </group>
}

function Aperture({ stone, timber, opened, reducedMotion }: {
  stone: THREE.Texture; timber: THREE.Texture; opened: boolean; reducedMotion: boolean
}) {
  const doors = useRef<(THREE.Group | null)[]>([])
  const glow = useRef<THREE.SpriteMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const halo = useMemo(() => getGlowTexture(), [])
  useFrame((_, dt) => {
    const amount = reducedMotion ? 1 : 1 - Math.exp(-Math.min(.05, dt) * 4)
    for (const [index, door] of doors.current.entries()) if (door) {
      const side = index === 0 ? -1 : 1
      door.position.x = THREE.MathUtils.lerp(door.position.x, side * (opened ? 2.97 : 1.04), amount)
    }
    if (glow.current) glow.current.opacity = THREE.MathUtils.lerp(glow.current.opacity, opened ? .68 : .045, amount)
    if (light.current) light.current.intensity = THREE.MathUtils.lerp(light.current.intensity, opened ? 21 : 1.2, amount)
  })

  return <group name="Registro das cartas originais" position={[0, 2.58, -7.04]}>
    <mesh position-z={-.18} receiveShadow>
      <boxGeometry args={[4.84, 2.72, .34]} />
      <meshStandardMaterial color="#263733" map={stone} bumpMap={stone} bumpScale={.035} roughness={.86} />
    </mesh>
    <SceneryInstances pieces={registerShelves}>
      <boxGeometry args={[4.26, .10, .55]} />
      <meshStandardMaterial color="#656f62" roughness={.82} />
    </SceneryInstances>
    <CabinetScrolls />
    <group position-z={.55}>
      <RegisterDoor timber={timber} side={-1} panel={(door) => { doors.current[0] = door }} />
      <RegisterDoor timber={timber} side={1} panel={(door) => { doors.current[1] = door }} />
    </group>
    {[-1, 1].map((side) => <group key={side} position-x={side * 2.25}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[.34, 2.62, .89]} />
        <meshStandardMaterial color="#827359" map={stone} roughness={.9} />
      </mesh>
      <mesh position-z={.463}>
        <boxGeometry args={[.045, 2.36, .052]} />
        <meshStandardMaterial color="#ad925d" metalness={.52} roughness={.50} />
      </mesh>
    </group>)}
    <mesh position={[0, 1.24, .08]} castShadow>
      <boxGeometry args={[5.1, .28, 1.04]} />
      <meshStandardMaterial color="#9b886c" map={stone} roughness={.89} />
    </mesh>
    <mesh position={[0, -1.26, .08]} castShadow>
      <boxGeometry args={[5.06, .228, 1.0]} />
      <meshStandardMaterial color="#968264" map={stone} roughness={.89} />
    </mesh>
    <sprite position={[0, .05, .74]} scale={[4.87, 2.44, 1]}>
      <spriteMaterial ref={glow} map={halo} color="#71cfb4" opacity={opened ? .68 : .045} transparent
        depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
    <pointLight ref={light} position={[0, .17, 1.21]} color="#95d8c4" intensity={opened ? 21 : 1.2} distance={11} decay={2} />
  </group>
}

function DrawerCabinet({ position, yaw, timber, opened, reducedMotion }: {
  position: Point
  yaw: number
  timber: THREE.Texture
  opened: boolean
  reducedMotion: boolean
}) {
  const glow = useRef<THREE.MeshStandardMaterial>(null)
  useFrame((_, dt) => {
    const amount = reducedMotion ? 1 : 1 - Math.exp(-Math.min(.05, dt) * 3.7)
    if (glow.current) glow.current.emissiveIntensity = THREE.MathUtils.lerp(glow.current.emissiveIntensity, opened ? .72 : .045, amount)
  })

  return <group position={position} rotation-y={yaw} name="Mapoteca de gavetas">
    <mesh position={[0, .13, -.02]} castShadow receiveShadow>
      <boxGeometry args={[2.09, .24, 1.50]} />
      <meshStandardMaterial color="#625648" roughness={.94} />
    </mesh>
    <mesh position={[0, 1.09, -.04]} castShadow receiveShadow>
      <boxGeometry args={[1.92, 1.65, 1.38]} />
      <meshStandardMaterial color="#8d826c" map={timber} roughness={.88} />
    </mesh>
    <mesh position={[0, 1.96, -.035]} castShadow>
      <boxGeometry args={[2.08, .13, 1.48]} />
      <meshStandardMaterial color="#b9a381" map={timber} roughness={.87} />
    </mesh>
    <mesh position={[0, 1.961, .713]}>
      <boxGeometry args={[1.98, .023, .023]} />
      <meshStandardMaterial ref={glow} color="#aa8a64" emissive="#77a995" emissiveIntensity={opened ? .72 : .045} roughness={.56} metalness={.44} />
    </mesh>
  </group>
}

const drawerCabinets: DrawerCabinetLayout[] = [
  { position: [-4.2, .03, -4.12], yaw: .42 },
  { position: [4.4, .03, -4.0], yaw: -.42 },
]

export function MapVault({ stone, timber, map, opened, reducedMotion }: {
  stone: THREE.Texture
  timber: THREE.Texture
  map: THREE.Texture
  opened: boolean
  reducedMotion: boolean
}) {
  return <group name="Mapoteca de Lyana">
    <Aperture stone={stone} timber={timber} opened={opened} reducedMotion={reducedMotion} />
    {drawerCabinets.map(({ position, yaw }) => <DrawerCabinet key={yaw} position={position} yaw={yaw}
      timber={timber} opened={opened} reducedMotion={reducedMotion} />)}
    <DrawerBank cabinets={drawerCabinets} timber={timber} map={map} opened={opened} reducedMotion={reducedMotion} />
  </group>
}
