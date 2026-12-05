import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FloorShade, Glow, Masonry, StoneArch } from '../investigation/RoomPrimitives'
import { seeded, type Block, type Point } from '../investigation/roomGeometry'
import { BICA_CENTER, type Pick } from './postGeometry'
import { Pot } from './PostShelter'
import { PackMule } from './PackMule'

const CREEK_GREEN = '#568a7f'
const COPPER = '#a18557'
const LIP = .64
const CUP_SHIFTS = [-.36, .37]
const TUB_X = 1.34
const TUB_Z = 1.32

function MetalPipe({ route, radius }: { route: Point[]; radius: number }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(route.map((point) => new THREE.Vector3(...point)))
    return new THREE.TubeGeometry(curve, 24, radius, 8, false)
  }, [radius, route])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry}><meshStandardMaterial color={COPPER} metalness={.68} roughness={.37} /></mesh>
}

function WaterLevel({ at, radius, depth, reducedMotion }: { at: Point; radius: number; depth: number; reducedMotion: boolean }) {
  const body = useRef<THREE.Mesh>(null)
  const surface = useRef<THREE.ShaderMaterial>(null)
  const [initial] = useState(reducedMotion ? depth : 0)
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useFrame(({ clock }, delta) => {
    if (body.current) body.current.position.y = reducedMotion ? at[1] + depth : THREE.MathUtils.damp(body.current.position.y, at[1] + depth, 2.2, delta)
    if (surface.current && !reducedMotion) surface.current.uniforms.time.value = clock.elapsedTime
  })
  return <mesh ref={body} position={[at[0], at[1] + initial, at[2]]} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[radius, 28]} />
    <shaderMaterial ref={surface} uniforms={uniforms}
      vertexShader={`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec2 vUv;
        uniform float time;
        void main() {
          vec2 p = vUv - .5;
          float ripple = .5 + .5 * sin(length(p + vec2(.11,-.013)) * 88. - time * 5.4 + sin(p.x * 14.) * .8);
          float trace = pow(ripple, 10.) * (.34 + .18 * sin(p.y * 12.));
          float glint = pow(max(0., 1. - abs(2.3 * p.y + .65 * p.x)), 6.) * .24;
          vec3 tint = mix(vec3(.055, .181, .172), vec3(.14, .41, .33), clamp(1. - length(p),0.,1.));
          gl_FragColor = vec4(tint + vec3(.38,.49,.39) * (trace + glint), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `} />
  </mesh>
}

function Pour({ from, to, reducedMotion, volume }: { from: Point; to: Point; reducedMotion: boolean; volume: number }) {
  const droplets = useRef<THREE.InstancedMesh>(null)
  const { fall, tube, handles } = useMemo(() => {
    const start = new THREE.Vector3(...from)
    const end = new THREE.Vector3(...to)
    const middle = start.clone().lerp(end, .47)
    middle.y += .059
    middle.z += .046
    const fall = new THREE.CatmullRomCurve3([start, middle, end])
    return {
      fall,
      tube: new THREE.TubeGeometry(fall, 15, volume, 6, false),
      handles: { time: { value: 0 } },
    }
  }, [from, to, volume])
  const transform = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => () => tube.dispose(), [tube])
  useFrame(({ clock }) => {
    handles.time.value = reducedMotion ? 0 : clock.elapsedTime
    const drops = droplets.current
    if (!drops) return
    for (let i = 0; i < drops.count; i++) {
      const t = (handles.time.value * 1.45 + i / drops.count) % 1
      transform.position.copy(fall.getPoint(t * t))
      transform.scale.set(.79 + t * .16, 1.1 + t * .6, .70 + t * .23)
      transform.updateMatrix()
      drops.setMatrixAt(i, transform.matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  })
  return <>
    <mesh geometry={tube}>
      <shaderMaterial uniforms={handles} transparent depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform float time;
          void main() {
            float beads = .5 + .5 * sin(vUv.x * 70. - time * 21.);
            gl_FragColor = vec4(.52 + beads * .28, .78 + beads * .15, .70, .68 + beads * .22);
            #include <colorspace_fragment>
          }
        `} />
    </mesh>
    <instancedMesh ref={droplets} args={[undefined, undefined, 8]} frustumCulled={false}>
      <octahedronGeometry args={[volume * .86, 0]} />
      <meshBasicMaterial color="#b8ebd4" toneMapped={false} />
    </instancedMesh>
  </>
}

function Cup({ x, color, filled, reducedMotion }: { x: number; color: string; filled: boolean; reducedMotion: boolean }) {
  const profile = useMemo(() => [
    [.07, 0], [.104, .013], [.130, .041], [.144, .103], [.151, .196], [.169, .229],
    [.165, .247], [.148, .249], [.136, .209], [.119, .069], [.085, .051], [0, .051],
  ].map(([radius, y]) => new THREE.Vector2(radius, y)), [])
  return <group position={[x, LIP + .064, 1.36]}>
    <mesh castShadow>
      <latheGeometry args={[profile, 25]} />
      <meshStandardMaterial color={color} metalness={.37} roughness={.49} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[x > 0 ? .155 : -.155, .139, 0]} rotation-y={.21}>
      <torusGeometry args={[.067, .017, 6, 18]} />
      <meshStandardMaterial color={color} metalness={.44} roughness={.50} />
    </mesh>
    {filled && <WaterLevel at={[0, .065, 0]} radius={.129} depth={.136} reducedMotion={reducedMotion} />}
  </group>
}

function Trough({ filled, reducedMotion }: { filled: boolean; reducedMotion: boolean }) {
  return <group position={[TUB_X, .051, TUB_Z]}>
    <mesh position-y={.265} castShadow>
      <cylinderGeometry args={[.515, .41, .524, 12, 1, true]} />
      <meshStandardMaterial color="#6e7462" roughness={.85} metalness={.24} side={THREE.DoubleSide} />
    </mesh>
    <mesh position-y={.055} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[.415, 32]} />
      <meshStandardMaterial color="#303e37" roughness={.99} />
    </mesh>
    {[.126, .438, .526].map((y, index) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
      <torusGeometry args={[.424 + index * .046, .027, 6, 28]} />
      <meshStandardMaterial color={COPPER} metalness={.57} roughness={.44} />
    </mesh>)}
    {filled && <>
      <WaterLevel at={[0, .102, 0]} radius={.48} depth={.343} reducedMotion={reducedMotion} />
      <Glow at={[0, .34, .032]} color="#a1dec9" scale={1.34} intensity={.37} />
    </>}
  </group>
}

function Reeds() {
  const geometry = useMemo(() => {
    const random = seeded(91)
    const vertices: number[] = []
    const colors: number[] = []
    const tones = ['#7f895a', '#90906a', '#5f7359', '#b2a478']
    const shade = new THREE.Color()
    for (const origin of [[1.91, .046, 1.23], [1.76, .065, 1.94], [-1.18, .086, 1.09]]) {
      const [x, y, z] = origin
      for (let stem = 0; stem < 12; stem++) {
        const baseX = x + (random() - .5) * .35
        const baseZ = z + (random() - .5) * .33
        const height = .21 + random() * .52
        const bend = (random() - .5) * .57
        vertices.push(baseX - .025, y, baseZ, baseX + .03, y + .008, baseZ - .038, baseX + bend, y + height, baseZ + bend * .43)
        shade.set(tones[stem % tones.length])
        for (let face = 0; face < 3; face++) colors.push(shade.r, shade.g, shade.b)
      }
    }
    const mesh = new THREE.BufferGeometry()
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    mesh.computeVertexNormals()
    return mesh
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry}><meshStandardMaterial side={THREE.DoubleSide} roughness={.95} vertexColors /></mesh>
}

const COMMON_PIPE: Point[] = [[0, 1.2, -.10], [0, 1.29, .25], [0, 1.34, .55], [0, 1.295, .76]]
const MUG_DUCTS: Point[][] = CUP_SHIFTS.map((x) => [[0, 1.295, .74], [x * .57, 1.29, .99], [x, 1.28, 1.36], [x, 1.21, 1.36]])
const TUB_PIPE: Point[] = [[0, 1.295, .74], [.52, 1.304, .71], [1.12, 1.19, 1.06], [TUB_X, 1.104, TUB_Z], [TUB_X, 1.03, TUB_Z]]

export function RestStation({ choice, reducedMotion }: { choice?: Pick; reducedMotion: boolean }) {
  const pieces: Block[] = useMemo(() => [
    { at: [.29, .092, .74], size: [3.47, .22, 2.55], tint: '#7c7c64' },
    { at: [.23, .19, .72], size: [3.12, .058, 2.12], tint: '#9a9378' },
    { at: [0, .858, -.155], size: [1.46, 1.57, .42], tint: '#7c8a72' },
    { at: [0, .868, .067], size: [1.26, 1.52, .09], tint: '#58746b' },
    { at: [0, .26, .04], size: [1.67, .26, .84], tint: '#777e67' },
    { at: [0, .54, 1.38], size: [1.53, .581, .66], tint: '#727d6d' },
    { at: [0, LIP + .026, 1.38], size: [1.68, .088, .70], tint: '#a39573' },
    { at: [-.75, .41, .746], size: [.372, .39, .51], tint: '#897b64' },
    { at: [.71, .39, .66], size: [.43, .34, .44], tint: '#6b7a66' },
  ], [])
  return <group position={BICA_CENTER} name="Bica e canecas de Lia">
    <FloorShade at={[.29, .085, .69]} extent={[4.22, 3.55]} opacity={.53} />
    <Masonry pieces={pieces} seed={381} />
    <StoneArch positions={[[0, 1.43, -.12]]} radius={.63} width={.15} depth={.31} color="#9b9a7f" />
    <mesh position={[0, 1.26, .139]}>
      <torusGeometry args={[.315, .022, 6, 34]} />
      <meshStandardMaterial color={COPPER} metalness={.49} roughness={.43} />
    </mesh>
    <mesh position={[0, 1.26, .151]}>
      <circleGeometry args={[.273, 28]} />
      <meshStandardMaterial color={CREEK_GREEN} roughness={.59} metalness={.25} />
    </mesh>
    <MetalPipe route={COMMON_PIPE} radius={.056} />
    {MUG_DUCTS.map((route, index) => <MetalPipe key={index} route={route} radius={.043} />)}
    <MetalPipe route={TUB_PIPE} radius={.063} />
    {CUP_SHIFTS.map((x, index) => <Cup key={x} x={x} color={index === 0 ? '#ab865d' : '#728b80'} filled={choice === 0} reducedMotion={reducedMotion} />)}
    <Trough filled={choice === 1} reducedMotion={reducedMotion} />
    {choice === 0 && CUP_SHIFTS.map((x) => <Pour key={x} from={[x, 1.21, 1.36]} to={[x, .91, 1.36]} reducedMotion={reducedMotion} volume={.019} />)}
    {choice === 1 && <>
      <Pour from={[TUB_X, 1.028, TUB_Z]} to={[TUB_X, .501, TUB_Z]} reducedMotion={reducedMotion} volume={.03} />
      <PackMule reducedMotion={reducedMotion} />
    </>}
    <Pot at={[-.9, .14, -.02]} color="#a78460" scale={1.31} />
    <Pot at={[.92, .14, -.31]} color="#576d61" scale={.91} tilt={.13} />
    <Reeds />
  </group>
}
