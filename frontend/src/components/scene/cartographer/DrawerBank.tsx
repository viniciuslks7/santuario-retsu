import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
type DrawerPart = 'tray' | 'front' | 'pull' | 'map' | 'studs'
const levels = [.55, 1.03, 1.51]
const closedPosition = .25
const travel = [.9, .7, .5]

export type DrawerCabinetLayout = { position: Point; yaw: number }

const parts: { key: DrawerPart; offset: Point; tilt?: number }[] = [
  { key: 'tray', offset: [0, 0, 0] },
  { key: 'front', offset: [0, .012, .45] },
  { key: 'pull', offset: [0, -.02, .524] },
  { key: 'map', offset: [0, .118, .06], tilt: -Math.PI / 2 },
  { key: 'studs', offset: [0, 0, 0] },
]

function arrangeDrawers(cabinets: DrawerCabinetLayout[]) {
  return parts.map(({ key, offset, tilt }) => ({
    key,
    places: cabinets.flatMap(({ position, yaw }) => {
      const cabinet = new THREE.Matrix4().makeRotationY(yaw).setPosition(...position)
      return levels.map((level, row) => ({
        matrix: cabinet.clone().multiply(new THREE.Matrix4().makeRotationX(tilt ?? 0)
          .setPosition(offset[0], level + offset[1], closedPosition + offset[2])),
        alongX: Math.sin(yaw) * travel[row],
        alongZ: Math.cos(yaw) * travel[row],
      }))
    }),
  }))
}

export function DrawerBank({ cabinets, timber, map, opened, reducedMotion }: {
  cabinets: DrawerCabinetLayout[]
  timber: THREE.Texture
  map: THREE.Texture
  opened: boolean
  reducedMotion: boolean
}) {
  const meshes = useRef<Partial<Record<DrawerPart, THREE.InstancedMesh | null>>>({})
  const progress = useRef(opened && reducedMotion ? 1 : 0)
  const pose = useMemo(() => new THREE.Matrix4(), [])
  const formations = useMemo(() => arrangeDrawers(cabinets), [cabinets])
  const drawerCount = levels.length * cabinets.length
  const studs = useMemo(() => {
    const pair = [-1, 1].map((side) => new THREE.BoxGeometry(.075, .075, .034)
      .rotateZ(Math.PI / 4).translate(side * .77, .045, .518))
    const geometry = mergeGeometries(pair)!
    for (const shape of pair) shape.dispose()
    return geometry
  }, [])
  useEffect(() => () => studs.dispose(), [studs])

  const applyMovement = useCallback((amount: number) => {
    for (const { key, places } of formations) {
      const mesh = meshes.current[key]
      if (!mesh) continue
      places.forEach(({ matrix, alongX, alongZ }, index) => {
        pose.copy(matrix)
        pose.elements[12] += alongX * amount
        pose.elements[14] += alongZ * amount
        mesh.setMatrixAt(index, pose)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }, [formations, pose])

  useLayoutEffect(() => {
    const fronts = meshes.current.front
    if (fronts) {
      const color = new THREE.Color()
      for (let i = 0; i < drawerCount; i++) {
        fronts.setColorAt(i, color.set(i % levels.length % 2 ? '#b39b7c' : '#bf9b71'))
      }
      if (fronts.instanceColor) fronts.instanceColor.needsUpdate = true
    }
    applyMovement(progress.current)
  }, [applyMovement, drawerCount])

  useFrame((_, delta) => {
    const target = opened ? 1 : 0
    if (progress.current === target) return
    const amount = reducedMotion ? 1 : 1 - Math.exp(-Math.min(.05, delta) * 3.7)
    const next = THREE.MathUtils.lerp(progress.current, target, amount)
    progress.current = Math.abs(next - target) < .0005 ? target : next
    applyMovement(progress.current)
  })

  return <group name="Gavetas deslizantes da mapoteca">
    <instancedMesh ref={(mesh) => { meshes.current.tray = mesh }} args={[undefined, undefined, drawerCount]} receiveShadow frustumCulled={false}>
      <boxGeometry args={[1.69, .22, .90]} />
      <meshStandardMaterial color="#52463b" roughness={.92} />
    </instancedMesh>
    <instancedMesh ref={(mesh) => { meshes.current.front = mesh }} args={[undefined, undefined, drawerCount]} castShadow frustumCulled={false}>
      <boxGeometry args={[1.77, .355, .115]} />
      <meshStandardMaterial map={timber} roughness={.83} />
    </instancedMesh>
    <instancedMesh ref={(mesh) => { meshes.current.pull = mesh }} args={[undefined, undefined, drawerCount]} frustumCulled={false}>
      <torusGeometry args={[.105, .022, 7, 18]} />
      <meshStandardMaterial color="#bd9a66" roughness={.45} metalness={.61} />
    </instancedMesh>
    <instancedMesh ref={(mesh) => { meshes.current.map = mesh }} args={[undefined, undefined, drawerCount]} frustumCulled={false}>
      <planeGeometry args={[1.39, .69]} />
      <meshStandardMaterial map={map} roughness={.87} emissive="#92b9a7" emissiveIntensity={opened ? .19 : 0} />
    </instancedMesh>
    <instancedMesh ref={(mesh) => { meshes.current.studs = mesh }} args={[studs, undefined, drawerCount]} frustumCulled={false}>
      <meshStandardMaterial color="#b28c58" roughness={.55} metalness={.54} />
    </instancedMesh>
  </group>
}
