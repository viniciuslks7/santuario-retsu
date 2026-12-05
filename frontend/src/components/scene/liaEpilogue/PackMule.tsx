import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { assembleParts, type Point } from '../investigation/roomGeometry'

const ARRIVAL: Point = [1.83, .22, .16]
const START: Point = [2.97, .05, -2.87]
const COAT = '#937d68'
const BACK = '#6d5b4d'
const MANE = '#51493e'

const LEGS: Point[] = [[-.24, .68, .42], [.24, .68, .42], [-.25, .67, -.48], [.25, .67, -.48]]

function makeLeg(lowerOffset: number) {
  return assembleParts([
    { geometry: new THREE.CylinderGeometry(.095, .059, .345, 7), at: [0, -.158, 0], color: COAT },
    { geometry: new THREE.CylinderGeometry(.061, .042, .277, 7), at: [0, -.446, lowerOffset], color: BACK },
    { geometry: new THREE.CylinderGeometry(.060, .073, .091, 7), at: [0, -.614, .027], color: MANE },
  ])
}

function makeMuleParts() {
  const head = assembleParts([
    { geometry: new THREE.CylinderGeometry(.123, .212, .53, 8), at: [0, .238, .118], rotation: [.45, 0, 0], color: COAT },
    { geometry: new THREE.IcosahedronGeometry(1, 1), at: [0, .47, .353], rotation: [.26, 0, 0], scale: [.18, .17, .25], color: COAT },
    { geometry: new THREE.IcosahedronGeometry(1, 1), at: [0, .402, .566], rotation: [.08, 0, 0], scale: [.14, .103, .174], color: '#b4a48a' },
    { geometry: new THREE.BoxGeometry(.07, .23, .052), at: [0, .434, .014], rotation: [.50, 0, 0], color: MANE },
    ...[-1, 1].flatMap((side) => [
      { geometry: new THREE.IcosahedronGeometry(1, 0), at: [side * .11, .664, .256] as Point, rotation: [.072, 0, side * -.18] as Point, scale: [.084, .286, .055] as Point, color: BACK },
      { geometry: new THREE.SphereGeometry(.026, 7, 6), at: [side * .152, .524, .407] as Point, color: '#292622' },
      { geometry: new THREE.SphereGeometry(1, 7, 5), at: [side * .072, .424, .702] as Point, scale: [.019, .012, .015] as Point, color: '#58453d' },
    ]),
  ])
  const body = assembleParts([
    { geometry: new THREE.CapsuleGeometry(.341, .65, 5, 11), at: [0, .961, 0], rotation: [Math.PI / 2, 0, 0], color: COAT },
    { geometry: new THREE.IcosahedronGeometry(1, 1), at: [0, 1.247, -.116], scale: [.369, .125, .461], color: '#6a7763' },
    { geometry: new THREE.CylinderGeometry(.131, .131, .78, 9), at: [0, 1.34, -.188], rotation: [0, 0, Math.PI / 2], color: '#97795c' },
    ...[-1, 1].flatMap((side) => [
      { geometry: new THREE.BoxGeometry(.166, .322, .365), at: [side * .335, 1.004, -.213] as Point, rotation: [0, 0, side * .09] as Point, color: '#76634e' },
      { geometry: new THREE.BoxGeometry(.017, .041, .303), at: [side * .421, 1.077, -.193] as Point, color: '#ad9463' },
    ]),
  ])
  const tail = assembleParts([
    { geometry: new THREE.CylinderGeometry(.036, .024, .387, 7), at: [0, -.151, -.158], rotation: [.65, 0, 0], color: MANE },
    { geometry: new THREE.IcosahedronGeometry(1, 0), at: [0, -.36, -.26], rotation: [.33, 0, 0], scale: [.045, .119, .045], color: MANE },
  ])
  return { head, body, tail, frontLeg: makeLeg(.042), backLeg: makeLeg(-.045) }
}

export function PackMule({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const tail = useRef<THREE.Group>(null)
  const gait = useRef<Array<THREE.Group | null>>([])
  const age = useRef(0)
  const [initial] = useState(reducedMotion ? ARRIVAL : START)
  const parts = useMemo(() => makeMuleParts(), [])
  const coat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), [])
  useEffect(() => () => {
    Object.values(parts).forEach((geometry) => geometry.dispose())
    coat.dispose()
  }, [parts, coat])
  useFrame(({ clock }, delta) => {
    age.current += Math.min(delta, .065)
    const time = age.current
    const pace = reducedMotion ? 1 : THREE.MathUtils.smoothstep(time, 0, 2.75)
    const lowered = reducedMotion ? 1 : THREE.MathUtils.smoothstep(time, 2.68, 3.72)
    if (root.current) {
      root.current.position.set(
        THREE.MathUtils.lerp(START[0], ARRIVAL[0], pace),
        THREE.MathUtils.lerp(START[1], ARRIVAL[1], pace),
        THREE.MathUtils.lerp(START[2], ARRIVAL[2], pace),
      )
      root.current.rotation.y = THREE.MathUtils.lerp(-.33, -.48, pace)
    }
    if (head.current) head.current.rotation.x = -.04 + .91 * lowered + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2.5) * .031)
    if (tail.current) tail.current.rotation.y = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2.1) * .24
    for (const [index, leg] of gait.current.entries()) {
      if (leg) leg.rotation.x = reducedMotion ? 0 : Math.sin(time * 8.1 + (index === 0 || index === 3 ? 0 : Math.PI)) * .25 * (1 - pace)
    }
  })
  return <group ref={root} position={initial} scale={.79} rotation-y={-.42} name="Mula na bica">
    <mesh geometry={parts.body} material={coat} castShadow />
    {LEGS.map((start, index) => <group key={index} position={start} ref={(leg) => { gait.current[index] = leg }}>
      <mesh geometry={index < 2 ? parts.frontLeg : parts.backLeg} material={coat} />
    </group>)}
    <group ref={head} position={[0, 1.003, .49]} rotation-x={reducedMotion ? .87 : -.04}>
      <mesh geometry={parts.head} material={coat} />
    </group>
    <group ref={tail} position={[0, 1.116, -.659]}>
      <mesh geometry={parts.tail} material={coat} />
    </group>
  </group>
}
