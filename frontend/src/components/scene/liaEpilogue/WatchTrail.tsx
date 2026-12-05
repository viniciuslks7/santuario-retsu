import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FloorShade, Glow, Masonry } from '../investigation/RoomPrimitives'
import { assembleParts, seeded, type Block, type Point } from '../investigation/roomGeometry'
import { postHeight, WATCH_STONES, type Pick } from './postGeometry'

const WATCH_MARK = WATCH_STONES[0]
const HAND_POSITION: Point = [-3.23, .73, 2.24]
const MARK_POSITION: Point = [WATCH_MARK[0], .61, WATCH_MARK[2]]
const TRAIL_LIGHTS: Point[] = WATCH_STONES.slice(1).map(([x, , z]) => [x, postHeight(x, z) + .705, z])
const LIGHT_STAGGER = .18
const IGNITION_TIME = .43
const ALL_LIT_TIME = (TRAIL_LIGHTS.length - 1) * LIGHT_STAGGER + IGNITION_TIME

function TrailCrystals({ lit, reducedMotion }: { lit: boolean; reducedMotion: boolean }) {
  const crystals = useRef<THREE.InstancedMesh>(null)
  const tint = useMemo(() => new THREE.Color(), [])
  const time = useRef(0)
  useLayoutEffect(() => {
    const batch = crystals.current
    if (!batch) return
    time.current = 0
    const transform = new THREE.Object3D()
    for (const [rank, at] of TRAIL_LIGHTS.entries()) {
      transform.position.set(...at)
      if (lit) transform.rotation.set(.25, rank * .6, .25)
      transform.updateMatrix()
      batch.setMatrixAt(rank, transform.matrix)
      batch.setColorAt(rank, lit ? tint.setRGB(1.42, .89, .46).multiplyScalar(reducedMotion ? 1 : 0) : tint.set('#62645b'))
    }
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    batch.computeBoundingSphere()
  }, [lit, reducedMotion, tint])
  useFrame((_, delta) => {
    const batch = crystals.current
    if (!batch?.instanceColor || !lit || reducedMotion || time.current >= ALL_LIT_TIME) return
    time.current += Math.min(delta, .09)
    for (let rank = 0; rank < TRAIL_LIGHTS.length; rank++) {
      const light = THREE.MathUtils.smoothstep(time.current - rank * LIGHT_STAGGER, 0, IGNITION_TIME)
      batch.setColorAt(rank, tint.setRGB(light * 1.42, light * .89, light * .46))
    }
    batch.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={crystals} args={[undefined, undefined, TRAIL_LIGHTS.length]}>
    <octahedronGeometry args={[lit ? .141 : .12, 0]} />
    {lit ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial roughness={.56} />}
  </instancedMesh>
}

function TrailCairns({ lit, reducedMotion }: { lit: boolean; reducedMotion: boolean }) {
  const shapes = useMemo(() => {
    const pieces: Block[] = []
    const random = seeded(77)
    const palette = ['#80705d', '#9b8367', '#907960', '#6d6659']
    for (const [index, [x, , z]] of WATCH_STONES.entries()) {
      const y = postHeight(x, z)
      const size = index === 0 ? .96 : .69 + random() * .24
      pieces.push(
        { at: [x, y + .06, z], size: [size * 1.03, .18, size * .88], tint: palette[index % 4] },
        { at: [x, y + .225, z], size: [size * .72, .24, size * .64], tint: palette[(index + 1) % 4], angle: .065 + random() * .17 },
        { at: [x, y + .42, z], size: [size * .54, .18, size * .50], tint: palette[(index + 2) % 4], angle: -.12 + random() * .15 },
        { at: [x, y + .536, z], size: [size * .67, .08, size * .61], tint: '#9d896d' },
        { at: [x, y + .35, z + size * .365], size: [.16, .079, .033], tint: '#bea26e' },
      )
      if (index > 0) {
        for (const side of [-1, 1]) pieces.push({
          at: [x + side * .118, y + .7, z],
          size: [.045, .30, .062],
          tint: '#6f6855',
        })
        pieces.push({ at: [x, y + .853, z], size: [.32, .065, .27], tint: '#a2875f' })
      }
    }
    return pieces
  }, [])
  return <>
    <Masonry pieces={shapes} seed={132} />
    <TrailCrystals lit={lit} reducedMotion={reducedMotion} />
    {lit && TRAIL_LIGHTS.map(([x, y, z]) => <group key={x}>
      <Glow at={[x, y, z + .035]} color="#ffc186" scale={1.20} intensity={.31} />
      <Glow at={[x + .15, y - .24, z + .04]} color="#ffb970" scale={.92} intensity={.16} />
    </group>)}
  </>
}

function HandLamp({ placed, reducedMotion }: { placed: boolean; reducedMotion: boolean }) {
  const traveller = useRef<THREE.Group>(null)
  const lampColor = useRef<THREE.MeshBasicMaterial>(null)
  const [start] = useState<Point>(placed && reducedMotion ? MARK_POSITION : HAND_POSITION)
  const housing = useMemo(() => assembleParts([
    { geometry: new THREE.CylinderGeometry(.28, .296, .13, 8), at: [0, .056, 0], color: '#776a50' },
    { geometry: new THREE.CylinderGeometry(.11, .319, .16, 8), at: [0, .578, 0], color: '#9f8758' },
    { geometry: new THREE.TorusGeometry(.093, .026, 6, 20), at: [0, .707, 0], color: '#ba9d64' },
    ...Array.from({ length: 6 }, (_, index) => {
      const angle = Math.PI / 3 * index
      return {
        geometry: new THREE.BoxGeometry(.041, .524, .041),
        at: [Math.cos(angle) * .225, .31, Math.sin(angle) * .225] as Point,
        color: '#675b46',
      }
    }),
  ]), [])
  useEffect(() => () => housing.dispose(), [housing])
  useFrame(({ clock }, delta) => {
    if (!traveller.current) return
    const [x, y, z] = placed ? MARK_POSITION : HAND_POSITION
    if (reducedMotion) traveller.current.position.set(x, y, z)
    else {
      traveller.current.position.x = THREE.MathUtils.damp(traveller.current.position.x, x, 3.4, delta)
      traveller.current.position.y = THREE.MathUtils.damp(traveller.current.position.y, y, 3.4, delta)
      traveller.current.position.z = THREE.MathUtils.damp(traveller.current.position.z, z, 3.4, delta)
    }
    traveller.current.rotation.y = reducedMotion ? -.23 : Math.sin(clock.elapsedTime * .67) * .10 - .23
    if (lampColor.current) {
      const warm = reducedMotion ? 1 : .96 + Math.sin(clock.elapsedTime * 7.7) * .055
      lampColor.current.color.setRGB(warm * 1.56, warm * .87, warm * .41)
    }
  })
  return <group ref={traveller} position={start}>
    <mesh position-y={.31}>
      <cylinderGeometry args={[.223, .204, .45, 8]} />
      <meshBasicMaterial ref={lampColor} color="#ffdfa3" toneMapped={false} />
    </mesh>
    <mesh geometry={housing}>
      <meshStandardMaterial vertexColors metalness={.63} roughness={.42} />
    </mesh>
    <Glow at={[0, .32, .01]} color="#ffbe76" scale={1.86} intensity={.47} />
    <pointLight position={[0, .38, 0]} color="#ffbc75" intensity={16} distance={5.9} />
  </group>
}

function LampHook() {
  const rail = useMemo(() => {
    const profile = new THREE.CatmullRomCurve3([
      new THREE.Vector3(.36, .03, 0), new THREE.Vector3(.36, .91, 0),
      new THREE.Vector3(.35, 1.56, 0), new THREE.Vector3(.19, 1.73, 0),
      new THREE.Vector3(.025, 1.65, 0), new THREE.Vector3(0, 1.46, 0),
    ])
    return new THREE.TubeGeometry(profile, 24, .044, 8, false)
  }, [])
  useEffect(() => () => rail.dispose(), [rail])
  return <group position={[HAND_POSITION[0], 0, HAND_POSITION[2]]}>
    <mesh geometry={rail}>
      <meshStandardMaterial color="#615b4c" roughness={.57} metalness={.69} />
    </mesh>
    <mesh position={[.36, .116, 0]}>
      <cylinderGeometry args={[.166, .22, .226, 7]} />
      <meshStandardMaterial color="#89755c" roughness={.92} />
    </mesh>
  </group>
}

function LightAlongPath({ reducedMotion }: { reducedMotion: boolean }) {
  const ink = useRef<THREE.ShaderMaterial>(null)
  const route = useMemo(() => {
    const path = new THREE.CatmullRomCurve3(WATCH_STONES.map(([x, , z]) => new THREE.Vector3(x + .43, postHeight(x, z) + .08, z)))
    return new THREE.TubeGeometry(path, 79, .024, 5, false)
  }, [])
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useEffect(() => () => route.dispose(), [route])
  useFrame(({ clock }) => {
    if (ink.current) ink.current.uniforms.time.value = reducedMotion ? 0 : clock.elapsedTime
  })
  return <mesh geometry={route}>
    <shaderMaterial ref={ink} uniforms={uniforms} transparent depthWrite={false}
      vertexShader={`
        varying vec2 coords;
        void main() {
          coords = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec2 coords;
        uniform float time;
        void main() {
          float pulse = .3 + .7 * pow(.5 + .5 * sin(coords.x * 38. - time * 1.7), 6.);
          float dashed = smoothstep(.12, .3, fract(coords.x * 29.));
          gl_FragColor = vec4(.88, .68, .43, pulse * dashed);
          #include <colorspace_fragment>
        }
      `} />
  </mesh>
}

export function WatchTrail({ choice, sendRoute, reducedMotion }: { choice?: Pick; sendRoute: boolean; reducedMotion: boolean }) {
  return <>
    <TrailCairns lit={choice === 1 || sendRoute} reducedMotion={reducedMotion} />
    <FloorShade at={[-3.86, .081, 1.42]} extent={[2.48, 2.47]} opacity={.44} />
    <LampHook />
    <HandLamp placed={choice === 0} reducedMotion={reducedMotion} />
    {sendRoute && <LightAlongPath reducedMotion={reducedMotion} />}
  </>
}
