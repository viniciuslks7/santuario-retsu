import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'
import { Glow } from '../investigation/RoomPrimitives'
import { assembleParts, makeGrain, type Point } from '../investigation/roomGeometry'

import { type Carpentry, type Kind } from './fortressJoinery'
import { makeWoodgrain } from './fortressSurfaces'

export function Workshop({ model }: { model: Carpentry }) {
  const surface = useMemo(() => makeGrain(3021), []), wood = useMemo(() => makeWoodgrain(), [])
  useEffect(() => () => { surface.dispose(); wood.dispose() }, [surface, wood])
  return <>{(Object.entries(model.pieces) as [Kind, SceneryPiece[]][]).map(([type, pieces]) => {
    const stone = type === 'stone' || type === 'roundStone'
    const metal = type === 'metal' || type === 'roundMetal'
    const paper = type === 'paper' || type === 'roundPaper'
    const timber = type === 'timber' || type === 'roundWood'
    return <SceneryInstances key={type} pieces={pieces} receiveShadow>
      {type.startsWith('round') ? <cylinderGeometry args={[.5, .5, 1, 12]} /> : <boxGeometry />}
      {type === 'light' ? <meshBasicMaterial toneMapped={false} /> :
        <meshStandardMaterial map={timber ? wood : surface} bumpMap={stone ? surface : null} bumpScale={.034}
          roughness={stone ? .88 : metal ? .48 : paper ? .94 : .66} metalness={metal ? .48 : .025} />}
    </SceneryInstances>
  })}</>
}

export function PrintSurface({ texture, position, width, height, rotation, half, fabric, lit = false }: {
  texture: THREE.Texture
  position: Point
  width: number
  height: number
  rotation?: Point
  half?: -1 | 1
  fabric?: boolean
  lit?: boolean
}) {
  const plane = useMemo(() => {
    const sheet = new THREE.PlaneGeometry(width, height, fabric ? 20 : 1, fabric ? 12 : 1)
    const uv = sheet.attributes.uv
    const pos = sheet.attributes.position
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      if (half) uv.setX(i, (half < 0 ? u : 1 + u) / 2)
      if (fabric) {
        const edge = .3 + .7 * (1 - v)
        pos.setZ(i, Math.sin(u * 19 + v * .7) * .045 * edge + Math.cos(v * 5) * .025)
        pos.setY(i, pos.getY(i) + (1 - v) ** 9 * Math.cos(u * 17) * .024)
      }
    }
    if (fabric) sheet.computeVertexNormals()
    return sheet
  }, [width, height, half, fabric])
  useEffect(() => () => plane.dispose(), [plane])
  return <mesh position={position} rotation={rotation} geometry={plane}>
    {lit ? <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} /> :
      <meshStandardMaterial map={texture} roughness={.89} emissive="#fff3e0" emissiveMap={texture} emissiveIntensity={.105} side={THREE.DoubleSide} />}
  </mesh>
}

export function StationHit({ at, span, active, onActivate, name, children }: {
  at: Point; span: Point; active: boolean; onActivate: () => void; name: string; children?: ReactNode
}) {
  const [hover, setHover] = useState(false)
  useCursor(hover && !active)
  return <group name={name} onClick={(e) => {
    e.stopPropagation()
    if (!active && e.delta < 8) onActivate()
  }} onPointerOver={(e) => { e.stopPropagation(); setHover(true) }} onPointerOut={() => setHover(false)}>
    {children}
    <mesh position={at} visible={false}><boxGeometry args={span} /></mesh>
  </group>
}

export interface Lantern { at: Point; scale: number; ceiling?: number }

function lanternShell() {
  const parts: Parameters<typeof assembleParts>[0][number][] = []
  for (const [y, r, depth] of [[-.61, .20, .09], [-.53, .31, .07], [.50, .31, .07], [.58, .22, .09]]) {
    parts.push({ geometry: new THREE.CylinderGeometry(r, r * .96, depth, 16), color: '#644a37', at: [0, y, 0] })
  }
  for (let j = 0; j < 9; j++) {
    const y = -.43 + j * .108, r = .31 + .083 * Math.cos(y * Math.PI)
    parts.push({ geometry: new THREE.TorusGeometry(r, .0105, 5, 24), rotation: [Math.PI / 2, 0, 0], at: [0, y, 0], color: '#704a36' })
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const points = [-.51, -.31, 0, .31, .51].map(y => {
      const r = .315 + .08 * Math.cos(y * Math.PI)
      return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))
    })
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 7, .009, 4, false), color: '#846347' })
  }
  parts.push({ geometry: new THREE.CylinderGeometry(.015, .014, .63, 5), at: [0, .93, 0], color: '#5d503b' })
  parts.push({ geometry: new THREE.SphereGeometry(.077, 8, 6), at: [0, -.70, 0], color: '#ad8452' })
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * Math.PI / 7
    parts.push({ geometry: new THREE.ConeGeometry(.021, .29, 5), at: [.035 * Math.sin(a), -.87, .035 * Math.cos(a)], color: '#873b30' })
  }
  return assembleParts(parts)
}

export function Lanterns({ fixtures, cool = false }: { fixtures: Lantern[]; cool?: boolean }) {
  const shell = useMemo(() => lanternShell(), [])
  const envelope = useMemo(() => {
    const profile = [-.50, -.42, -.28, -.1, .1, .28, .42, .50].map(y => new THREE.Vector2(.306 + .081 * Math.cos(y * Math.PI), y))
    return new THREE.LatheGeometry(profile, 24)
  }, [])
  useEffect(() => () => { shell.dispose(); envelope.dispose() }, [shell, envelope])
  const parts = useMemo(() => fixtures.map(({ at, scale }): SceneryPiece => ({ position: at, scale: [scale, scale, scale] })), [fixtures])
  const cords = useMemo(() => fixtures.map(({ at: [x, y, z], scale, ceiling = 6.89 }): SceneryPiece => {
    const bottom = y + 1.19 * scale
    return { position: [x, (bottom + ceiling) / 2, z], scale: [.024, ceiling - bottom, .024] }
  }), [fixtures])
  return <>
    <SceneryInstances pieces={cords}><cylinderGeometry args={[.5, .5, 1, 5]} />
      <meshStandardMaterial color="#6a5b45" roughness={.78} /></SceneryInstances>
    <SceneryInstances pieces={parts}><primitive attach="geometry" object={shell} />
      <meshStandardMaterial vertexColors roughness={.62} metalness={.23} /></SceneryInstances>
    <SceneryInstances pieces={parts}><primitive attach="geometry" object={envelope} />
      <meshStandardMaterial color={cool ? '#b6d2bf' : '#ffd190'} emissive={cool ? '#91c8bb' : '#ffc37d'} emissiveIntensity={.66} roughness={.68} /></SceneryInstances>
    {fixtures.map(({ at, scale }, i) => <Glow key={i} at={at} color={cool ? '#9ccbc3' : '#ffac57'} scale={scale * 2.42} intensity={.22} />)}
  </>
}
