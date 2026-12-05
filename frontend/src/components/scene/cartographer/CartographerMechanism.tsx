import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LYANA_FRAGMENTS } from '../../../data/lyana'
import { INVESTIGATION_IDS, type InvestigationId } from '../../../data/investigations'
import { getGlowTexture, getSparkTexture } from '../../../lib/particleTextures'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { GeometryAttachment } from '../GeometryAttachment'
import { AssemblyBench } from './AssemblyBench'

type Verdict = 'share' | 'archive' | null
const TAU = Math.PI * 2
const AXIS_Z = -1.7
const LATHE_PROFILE = [
  [0, -.17], [1.23, -.17], [1.42, -.11], [1.47, -.03], [1.47, .08], [1.39, .18],
  [1.25, .21], [1.21, .28], [1.27, .35], [1.18, .4], [1.05, .4],
  [.99, .36], [.94, .25], [.80, .19], [.79, .07], [0, .07],
].map(([x, y]) => new THREE.Vector2(x, y))

const palette = {
  resting: new THREE.Color('#ba9467'),
  share: new THREE.Color('#ffc16b'),
  archive: new THREE.Color('#80dfc6'),
}

function DialEngraving() {
  const ticks = useMemo(() => {
    const positions: number[] = []
    for (let i = 0; i < 108; i++) {
      const angle = i * TAU / 108
      const from = i % 12 === 0 ? 1.34 : i % 3 === 0 ? 1.39 : 1.43
      const to = 1.46
      positions.push(Math.cos(angle) * from, Math.sin(angle) * from, .44, Math.cos(angle) * to, Math.sin(angle) * to, .44)
    }
    for (let spot = 0; spot < 9; spot++) {
      const a = spot * TAU / 9
      const x = Math.cos(a) * 1.67
      const y = Math.sin(a) * 1.67
      positions.push(x - .07, y, .22, x + .07, y, .22, x, y - .14, .22, x, y + .14, .22)
    }
    return makeBufferGeometry(new Float32Array(positions))
  }, [])
  return <lineSegments>
    <GeometryAttachment geometry={ticks} />
    <lineBasicMaterial color="#dec391" transparent opacity={.86} />
  </lineSegments>
}

function DialStuds() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    const transform = new THREE.Object3D()
    for (let i = 0; i < 45; i++) {
      const a = i * TAU / 45
      const radius = i % 5 === 0 ? 1.69 : 1.605
      transform.position.set(radius * Math.cos(a), radius * Math.sin(a), .22)
      transform.scale.setScalar(i % 5 === 0 ? .106 : .039)
      transform.rotation.z = a
      transform.updateMatrix()
      target.setMatrixAt(i, transform.matrix)
    }
    target.instanceMatrix.needsUpdate = true
    target.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={mesh} args={[undefined, undefined, 45]}>
    <octahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color="#dfb474" emissive="#684823" emissiveIntensity={.25} metalness={.54} roughness={.46} />
  </instancedMesh>
}

function OpticalBed({ stone, map, archived, charge, reducedMotion }: {
  stone: THREE.Texture
  map: THREE.Texture
  archived: boolean
  charge: number
  reducedMotion: boolean
}) {
  const parchment = useRef<THREE.MeshStandardMaterial>(null)
  const illumination = archived ? .32 : .095 + charge * .46
  useFrame((_, delta) => {
    if (!parchment.current) return
    parchment.current.emissiveIntensity = reducedMotion
      ? illumination
      : THREE.MathUtils.damp(parchment.current.emissiveIntensity, illumination, 4.4, delta)
  })
  return <group name="Leito e carta original">
    <mesh position-y={.18} castShadow receiveShadow>
      <cylinderGeometry args={[2.78, 3.06, .32, 12]} />
      <meshStandardMaterial color="#777461" map={stone} bumpMap={stone} bumpScale={.055} roughness={.92} />
    </mesh>
    <mesh position-y={.43} castShadow receiveShadow>
      <cylinderGeometry args={[2.52, 2.69, .21, 12]} />
      <meshStandardMaterial color="#696758" map={stone} roughness={.9} />
    </mesh>
    <mesh position-y={.57}>
      <cylinderGeometry args={[2.44, 2.59, .09, 12]} />
      <meshStandardMaterial color="#a3814e" metalness={.56} roughness={.5} />
    </mesh>
    <mesh position-y={.71} castShadow receiveShadow>
      <cylinderGeometry args={[2.26, 2.45, .19, 12]} />
      <meshStandardMaterial color="#536255" map={stone} bumpMap={stone} bumpScale={.052} roughness={.93} />
    </mesh>
    <mesh position-y={.84} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[2.09, 2.193, 12]} />
      <meshStandardMaterial color="#c99b5f" metalness={.66} roughness={.49} />
    </mesh>
    <group position={[0, 1.24, 1.10]} rotation-x={-1.07}>
      <mesh position-z={-.11} castShadow receiveShadow>
        <boxGeometry args={[2.44, 1.78, .22]} />
        <meshStandardMaterial color="#685449" map={stone} roughness={.92} />
      </mesh>
      <mesh position-z={.009}>
        <planeGeometry args={[2.40, 1.75]} />
        <meshStandardMaterial color="#846841" roughness={.69} metalness={.45} />
      </mesh>
      <mesh position-z={.021}>
        <planeGeometry args={[2.25, 1.61]} />
        <meshStandardMaterial ref={parchment} map={map} roughness={.88} emissive={archived ? '#72bca2' : '#d6a665'} emissiveIntensity={.095} />
      </mesh>
      {[-1, 1].flatMap((x) => [-1, 1].map((y) => <mesh key={x + ':' + y} position={[x * 1.137, y * .815, .043]} rotation-z={Math.PI / 4}>
        <boxGeometry args={[.115, .115, .045]} />
        <meshStandardMaterial color="#a97e43" metalness={.7} roughness={.44} />
      </mesh>))}
    </group>
    {[-1, 1].map((side) => <group key={side} position={[side * 1.97, .72, -.25]}>
      <mesh position-y={.81} castShadow>
        <cylinderGeometry args={[.23, .44, 1.62, 6]} />
        <meshStandardMaterial color="#756955" map={stone} bumpMap={stone} bumpScale={.05} roughness={.88} />
      </mesh>
      <mesh position-y={1.39}>
        <cylinderGeometry args={[.36, .27, .15, 6]} />
        <meshStandardMaterial color="#b48c51" metalness={.55} roughness={.48} />
      </mesh>
      <mesh position-y={1.63} rotation-z={side * Math.PI * .35}>
        <cylinderGeometry args={[.16, .19, .82, 9]} />
        <meshStandardMaterial color="#a07d48" metalness={.6} roughness={.52} />
      </mesh>
    </group>)}
  </group>
}

function makeBlade() {
  const blade = new THREE.Shape()
  blade.moveTo(-.27, .01)
  blade.quadraticCurveTo(-.38, -.19, -.23, -.44)
  blade.quadraticCurveTo(-.11, -.58, 0, -.68)
  blade.quadraticCurveTo(.13, -.54, .28, -.37)
  blade.quadraticCurveTo(.33, -.15, .26, .01)
  blade.closePath()
  return new THREE.ExtrudeGeometry(blade, { depth: .064, bevelSize: .02, bevelThickness: .025, bevelSegments: 2, steps: 1, curveSegments: 7 })
}

const beamVertex = `
varying vec2 lensUv;
varying vec3 surfaceNormal;
varying vec3 cameraVector;
void main() {
  lensUv = uv;
  vec4 positionView = modelViewMatrix * vec4(position, 1.0);
  surfaceNormal = normalMatrix * normal;
  cameraVector = -positionView.xyz;
  gl_Position = projectionMatrix * positionView;
}`

const beamFragment = `
uniform float strength;
uniform vec3 tint;
varying vec2 lensUv;
varying vec3 surfaceNormal;
varying vec3 cameraVector;
void main() {
  float softEdge = pow(abs(dot(normalize(surfaceNormal), normalize(cameraVector))), 2.75);
  float caps = smoothstep(0.0, .16, lensUv.y) * (1.0 - smoothstep(.63, 1.0, lensUv.y));
  gl_FragColor = vec4(tint, softEdge * caps * strength);
  #include <colorspace_fragment>
}`

function RadiantSignature({ reducedMotion, verdict }: { reducedMotion: boolean; verdict: Verdict }) {
  const group = useRef<THREE.Group>(null)
  const stars = useRef<THREE.PointsMaterial>(null)
  const lines = useRef<THREE.LineBasicMaterial>(null)
  const shimmer = useRef(0)
  const glow = useMemo(() => getSparkTexture(), [])
  const geometry = useMemo(() => {
    const positions: number[] = []
    const segments: number[] = []
    for (const { stars } of LYANA_FRAGMENTS) {
      const path = stars.map(([, x, y]) => [(x - 218) * .011, (64 - y) * .014, Math.cos(x * .04) * .046])
      for (const point of path) positions.push(...point)
      for (let i = 0; i < path.length - 1; i++) segments.push(...path[i], ...path[i + 1])
    }
    return { dots: makeBufferGeometry(new Float32Array(positions)), lines: makeBufferGeometry(new Float32Array(segments)) }
  }, [])

  const shared = verdict === 'share'
  const wantedOpacity = shared ? .92 : 0
  useFrame((_, delta) => {
    if (!group.current || !stars.current || !lines.current) return
    if (!reducedMotion) shimmer.current += Math.min(delta, .05)
    const eased = reducedMotion ? wantedOpacity : THREE.MathUtils.damp(lines.current.opacity, wantedOpacity, 3, delta)
    lines.current.opacity = eased
    stars.current.opacity = eased * (reducedMotion ? 1 : .89 + Math.sin(shimmer.current * 2) * .11)
    group.current.visible = eased > .005
    group.current.position.y = 5.65 + eased * .58
  })

  return <group ref={group} name="Nome de Lyana projetado pelo óculo" position={[0, 6.18, -.20]} visible={shared && reducedMotion}>
    <lineSegments>
      <GeometryAttachment geometry={geometry.lines} />
      <lineBasicMaterial ref={lines} color="#ffda96" transparent depthWrite={false} toneMapped={false} opacity={reducedMotion ? wantedOpacity : 0} />
    </lineSegments>
    <points>
      <GeometryAttachment geometry={geometry.dots} />
      <pointsMaterial ref={stars} color="#fff2c4" size={.25} map={glow} transparent depthWrite={false} toneMapped={false}
        blending={THREE.AdditiveBlending} opacity={reducedMotion ? wantedOpacity : 0} />
    </points>
  </group>
}

export function CartographerMechanism({ stone, map, verdict, reducedMotion, assembly, onPlace }: {
  stone: THREE.Texture
  map: THREE.Texture
  verdict: Verdict
  reducedMotion: boolean
  assembly?: readonly InvestigationId[]
  onPlace?: (id: InvestigationId) => void
}) {
  const orbit = useRef<THREE.Group>(null)
  const petals = useRef<(THREE.Group | null)[]>([])
  const lens = useRef<THREE.MeshStandardMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const lamp = useRef<THREE.SpriteMaterial>(null)
  const blade = useMemo(() => makeBlade(), [])
  const glow = useMemo(() => getGlowTexture(), [])
  const beam = useMemo(() => ({
    strength: { value: 0 },
    tint: { value: palette.share.clone() },
  }), [])
  const phase = useRef(0)
  useEffect(() => () => blade.dispose(), [blade])

  const share = verdict === 'share'
  const archive = verdict === 'archive'
  const fitted = assembly && (verdict ? INVESTIGATION_IDS : assembly)
  const charge = verdict ? 0 : (fitted?.length ?? 0) / INVESTIGATION_IDS.length
  const desiredOpening = share ? -1.28 : archive ? -.70 : -.16 - charge * .28
  const desiredTint = palette[verdict ?? 'resting']

  useFrame((_, delta) => {
    const dt = Math.min(delta, .06)
    const easing = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.5)
    if (!reducedMotion) phase.current += dt
    for (const petal of petals.current) if (petal) {
      petal.rotation.x = THREE.MathUtils.lerp(petal.rotation.x, desiredOpening, easing)
    }
    if (orbit.current) {
      orbit.current.rotation.y = reducedMotion ? .44 : .44 + Math.sin(phase.current * (share ? .37 : .15)) * .44
      orbit.current.rotation.z = reducedMotion ? -.20 : -.20 + Math.sin(phase.current * .26) * .11
    }
    if (lens.current) {
      lens.current.emissive.lerp(desiredTint, easing)
      lens.current.emissiveIntensity = THREE.MathUtils.lerp(lens.current.emissiveIntensity, share ? 2.55 : archive ? .93 : .32 + charge * .75, easing)
    }
    if (light.current) {
      light.current.color.lerp(desiredTint, easing)
      light.current.intensity = THREE.MathUtils.lerp(light.current.intensity, share ? 31 : archive ? 17 : 5 + charge * 13, easing)
    }
    if (lamp.current) {
      lamp.current.color.lerp(desiredTint, easing)
      lamp.current.opacity = THREE.MathUtils.lerp(lamp.current.opacity, share ? .70 : archive ? .42 : .17 + charge * .15, easing)
    }
    beam.strength.value = THREE.MathUtils.lerp(beam.strength.value, share ? .19 : archive ? .025 : .025 * charge, easing)
    beam.tint.value.lerp(desiredTint, easing)
  })

  return <group position-z={AXIS_Z} name="Mecanismo celeste de Lyana">
    <OpticalBed stone={stone} map={map} archived={archive} charge={charge} reducedMotion={reducedMotion} />
    {fitted && <AssemblyBench assembly={fitted} reducedMotion={reducedMotion} onPlace={verdict ? undefined : onPlace} />}
    <group position={[0, 3.51, -.27]} rotation-y={-.10}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <latheGeometry args={[LATHE_PROFILE, 64]} />
        <meshStandardMaterial color="#8b7250" metalness={.63} roughness={.55} />
      </mesh>
      <mesh position-z={.16}>
        <torusGeometry args={[1.61, .106, 10, 72]} />
        <meshStandardMaterial color="#a07947" metalness={.58} roughness={.45} />
      </mesh>
      <mesh position-z={.25}>
        <torusGeometry args={[1.452, .026, 6, 72]} />
        <meshStandardMaterial color="#d2b079" metalness={.48} roughness={.42} />
      </mesh>
      <mesh position-z={.44}>
        <torusGeometry args={[1.196, .045, 7, 68]} />
        <meshStandardMaterial color="#668276" metalness={.52} roughness={.41} />
      </mesh>
      <DialEngraving />
      <DialStuds />
      <group ref={orbit} rotation={[.68, .44, -.2]}>
        <mesh>
          <torusGeometry args={[1.88, .056, 8, 72]} />
          <meshStandardMaterial color="#9c8254" emissive="#795223" emissiveIntensity={.14} roughness={.48} metalness={.61} />
        </mesh>
        <mesh position-z={.05}>
          <torusGeometry args={[1.81, .018, 6, 72]} />
          <meshStandardMaterial color="#c89b58" roughness={.51} metalness={.62} />
        </mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos(i * TAU / 3) * 1.88, Math.sin(i * TAU / 3) * 1.88, 0]}>
          <icosahedronGeometry args={[.119, 1]} />
          <meshStandardMaterial color="#d7b982" emissive="#aa7c47" emissiveIntensity={.30} metalness={.37} roughness={.45} />
        </mesh>)}
      </group>
      <mesh position-z={.46} scale={[.94, .94, .44]}>
        <sphereGeometry args={[.77, 36, 22]} />
        <meshStandardMaterial ref={lens} color="#8b9b7a" roughness={.32} metalness={.39}
          emissive={palette.resting} emissiveIntensity={.32} />
      </mesh>
      <sprite position={[0, 0, .84]} scale={[2.44, 2.44, 1]}>
        <spriteMaterial ref={lamp} map={glow} color={palette.resting} opacity={.17}
          transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {Array.from({ length: 8 }, (_, i) => <group key={i} rotation-z={i * TAU / 8}>
        <group ref={(value) => { petals.current[i] = value }} position={[0, .89, .65]} rotation-x={-.16}>
          <mesh geometry={blade} castShadow>
            <meshStandardMaterial color={i % 2 ? '#846447' : '#b18354'} roughness={.58} metalness={.66} />
          </mesh>
          <mesh position={[0, -.264, .089]} rotation-z={-.24}>
            <boxGeometry args={[.018, .357, .012]} />
            <meshStandardMaterial color="#d3aa71" roughness={.58} metalness={.55} />
          </mesh>
        </group>
        <mesh position={[0, .93, .69]} rotation-z={Math.PI / 4}>
          <boxGeometry args={[.19, .17, .115]} />
          <meshStandardMaterial color="#a08052" roughness={.54} metalness={.59} />
        </mesh>
      </group>)}
      <pointLight ref={light} position={[0, .10, 1.28]} color={palette.resting} intensity={5} distance={13} decay={2} />
    </group>
    <mesh position={[0, 5.88, -.28]} name="Feixe do instrumento">
      <cylinderGeometry args={[.74, .17, 4.7, 28, 1, true]} />
      <shaderMaterial uniforms={beam} vertexShader={beamVertex} fragmentShader={beamFragment}
        transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
    <RadiantSignature reducedMotion={reducedMotion} verdict={verdict} />
  </group>
}
