import { useWalkTiles } from './walkBatches'
import { Flagstones } from './landmarks/Flagstones'
import { useStoneTexture } from '../../lib/useStoneTexture'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { skyLight } from '../../lib/storm'
import { useFrame } from '@react-three/fiber'
import { duneHeight, duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { SceneryInstances, type SceneryPiece } from './SceneryInstances'

export const STONE = '#655e50'
export const DARK_STONE = '#373a35'
export const BRONZE = '#b59659'
export const WOOD = '#743c2c'

type Piece = SceneryPiece

/** Static decoration batches keep hundreds of masonry pieces to one draw call. */
export function StoneInstances({ pieces, color = STONE, kind = 'box' }: { pieces: Piece[]; color?: string; kind?: 'box' | 'rock' }) {
  return (
    <SceneryInstances pieces={pieces} color={color} castShadow receiveShadow>
      {kind === 'rock' ? <dodecahedronGeometry args={[1, 0]} /> : <boxGeometry />}
      <meshStandardMaterial roughness={.93} flatShading={kind === 'rock'} />
    </SceneryInstances>
  )
}

/** Stone tōrō: broad plinth, narrow stem, luminous chamber and flared cap. */
export function StoneLantern({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const placements = useMemo(() => [{ position, scale }], [position, scale])
  return <StoneLanterns placements={placements} />
}

type LanternPlacement = { position: [number, number, number]; scale: number }

function lanternPiece({ position, scale }: LanternPlacement, x: number, y: number, z: number, yaw = 0): Piece {
  return {
    position: [position[0] + x * scale, position[1] + y * scale, position[2] + z * scale],
    scale: [scale, scale, scale],
    rotation: [0, yaw, 0],
  }
}

function StoneLanterns({ placements }: { placements: LanternPlacement[] }) {
  const flame = useRef<THREE.MeshStandardMaterial>(null)
  const origin = placements[0].position
  const time = useRef(origin[0] + origin[2])
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const pieces = useMemo(() => ({
    plinths: placements.map((placement) => lanternPiece(placement, 0, .14, 0)),
    stems: placements.map((placement) => lanternPiece(placement, 0, .67, 0)),
    aprons: placements.map((placement) => lanternPiece(placement, 0, 1.16, 0)),
    flames: placements.map((placement) => lanternPiece(placement, 0, 1.48, 0)),
    supports: placements.flatMap((placement) => [-1, 1].flatMap((x) => [-1, 1].map((z) => lanternPiece(placement, x * .25, 1.5, z * .25)))),
    caps: placements.map((placement) => lanternPiece(placement, 0, 1.88, 0, Math.PI / 4)),
    finials: placements.map((placement) => lanternPiece(placement, 0, 2.15, 0)),
  }), [placements])
  useFrame((_, delta) => {
    if (!flame.current) return
    if (!reducedMotion) time.current += Math.min(delta, .05)
    const flicker = Math.sin(time.current * 3) * .25 + Math.sin(time.current * 7) * .1
    flame.current.emissiveIntensity = .025 + skyLight.lamps * (2.4 + flicker)
  })
  return (
    <>
      <SceneryInstances pieces={pieces.plinths} castShadow receiveShadow><boxGeometry args={[.9, .28, .9]} /><meshStandardMaterial color={STONE} roughness={.93} /></SceneryInstances>
      <SceneryInstances pieces={pieces.stems} castShadow><cylinderGeometry args={[.18, .27, .85, 8]} /><meshStandardMaterial color={DARK_STONE} roughness={.9} /></SceneryInstances>
      <SceneryInstances pieces={pieces.aprons} castShadow><cylinderGeometry args={[.48, .29, .23, 4]} /><meshStandardMaterial color={STONE} roughness={.9} /></SceneryInstances>
      <SceneryInstances pieces={pieces.flames}><boxGeometry args={[.48, .5, .48]} /><meshStandardMaterial ref={flame} color="#ffcb75" emissive="#ffae42" emissiveIntensity={1.8} /></SceneryInstances>
      <SceneryInstances pieces={pieces.supports}><boxGeometry args={[.065, .65, .065]} /><meshStandardMaterial color={DARK_STONE} /></SceneryInstances>
      <SceneryInstances pieces={pieces.caps} castShadow><cylinderGeometry args={[.15, .62, .32, 4]} /><meshStandardMaterial color={DARK_STONE} roughness={.9} /></SceneryInstances>
      <SceneryInstances pieces={pieces.finials}><sphereGeometry args={[.13, 8, 6]} /><meshStandardMaterial color={BRONZE} metalness={.65} roughness={.45} /></SceneryInstances>
    </>
  )
}

const courtLanterns = Array.from({ length: 9 }, (_, i): LanternPlacement => {
  const angle = (i + .5) / 9 * Math.PI * 2 + Math.PI / 2
  return { position: [Math.cos(angle) * 12, .46, Math.sin(angle) * 12], scale: .8 }
})

export function ShrineCourt() {
  const texture = useStoneTexture()
  const masonry = useMemo(() => {
    const pieces: Piece[] = []
    // Segmented outer coping and an inner, weathered procession path.
    for (let row = 0; row < 3; row++) for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2 + row * .025
      const r = 12.7 + row * .52
      pieces.push({ position: [Math.sin(a) * r, .34 - row * .16, Math.cos(a) * r], scale: [1.2, .22, .48], rotation: [0, a, 0], color: i % 7 === 0 ? '#9c8b70' : '#746e5e' })
    }
    for (let i = 0; i < 45; i++) {
      const a = i / 45 * Math.PI * 2
      pieces.push({ position: [Math.sin(a) * 6.2, .46, Math.cos(a) * 6.2], scale: [.67, .08, 1.35], rotation: [0, a + .03, 0], color: i % 3 === 0 ? '#918371' : '#777463' })
    }
    for (let arm = 0; arm < 9; arm++) {
      const a = arm / 9 * Math.PI * 2 + Math.PI / 2
      for (let step = 0; step < 6; step++) {
        const r = 3.6 + step * .66
        pieces.push({ position: [Math.cos(a) * r, .48, Math.sin(a) * r], scale: [.035, .018, .43], rotation: [0, -a + Math.PI / 2, 0], color: BRONZE })
      }
    }
    return pieces
  }, [])
  return (
    <group>
      <mesh position-y={.16} castShadow receiveShadow><cylinderGeometry args={[12.8, 13.5, .5, 72]} /><meshStandardMaterial color={DARK_STONE} bumpMap={texture} bumpScale={.12} roughness={.97} /></mesh>
      <mesh position-y={.414} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[12.66, 72]} /><meshStandardMaterial color="#777563" bumpMap={texture} bumpScale={.08} roughness={.92} /></mesh>
      <StoneInstances pieces={masonry} />
      {[3.15, 3.3, 7.3, 11.65].map((r, i) => <mesh key={r} rotation-x={-Math.PI / 2} position-y={.47}><ringGeometry args={[r, r + (i === 0 ? .12 : .028), 96]} /><meshStandardMaterial color={BRONZE} metalness={.65} roughness={.48} /></mesh>)}
      {/* The nine gaps preserve the sightlines and each weapon's original radius. */}
      <StoneLanterns placements={courtLanterns} />
      <mesh position-y={.55} castShadow><cylinderGeometry args={[2.75, 3.1, .22, 12]} /><meshStandardMaterial color={DARK_STONE} bumpMap={texture} bumpScale={.08} roughness={.92} /></mesh>
    </group>
  )
}

export function DesertDetails() {
  const cinematic = useExperienceSettings((s) => s.quality === 'cinematic')
  const segments = duneSegments(cinematic)
  const rocks = useMemo(() => {
    let state = 7627
    const random = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296)
    const pieces: Piece[] = []
    for (let i = 0; i < (cinematic ? 320 : 150); i++) {
      const a = random() * Math.PI * 2
      const r = 15 + Math.pow(random(), 1.4) * 95
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      if (Math.hypot(x - 30, z - 9) < 8 || Math.hypot(x + 29, z + 19) < 7 || (Math.abs(x) < 4 && z > 12 && z < 34)) continue
      const size = .15 + random() * (r > 45 ? 2.5 : .9)
      pieces.push({ position: [x, duneSurfaceHeight(x, z, segments) + size * .08, z], scale: [size * 1.5, size * .55, size], rotation: [random(), random() * 6, random()], color: ['#776653', '#897a64', '#a19075', '#615b4e'][i % 4] })
    }
    return pieces
  }, [cinematic, segments])
  const paths = useMemo(() => {
    const pieces: Piece[] = []
    const destinations = [[0, 30], [-29, -19], [30, 9]]
    for (const [endX, endZ] of destinations) {
      const length = Math.hypot(endX, endZ)
      const a = Math.atan2(endX, endZ)
      for (let d = 14; d < length; d += 1.05) {
        const x = Math.sin(a) * d, z = Math.cos(a) * d
        for (let lane = -1; lane <= 1; lane++) {
          const px = x + Math.cos(a) * lane * .85, pz = z - Math.sin(a) * lane * .85
          const variation = Math.sin(d*13 + lane*3.1 + a)
          pieces.push({
            position: [px, duneSurfaceHeight(px, pz, segments) + .025, pz],
            scale: [.805, .14, .941],
            rotation: [.025 * Math.sin(d), a + variation*.052 + (variation > .44 ? Math.PI : 0), 0],
            color: !lane ? '#aa987b' : variation > 0 ? '#918570' : '#837c69',
          })
        }
      }
    }
    return pieces
  }, [segments])
  return <group><HorizonRidges /><StoneInstances pieces={rocks} kind="rock" /><Flagstones pieces={paths} /></group>
}

/** A continuous distant basin gives the world depth from every orbit angle. */
function HorizonRidges() {
  const geometry = useMemo(() => {
    const vertices: number[] = [], colors: number[] = [], indices: number[] = []
    const segments = 160, rows = 10
    const low = new THREE.Color('#99866b'), high = new THREE.Color('#c2aa83'), color = new THREE.Color()
    for (let row = 0; row <= rows; row++) for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2
      const t = row / rows, radius = 132 + t * 95
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius
      const envelope = Math.sin(t * Math.PI) ** 1.7
      const ridge = 10 + Math.sin(a * 5 + 1) ** 2 * 16 + Math.sin(a * 13 + t * 5) * 4
      const h = duneHeight(x, z) + envelope * ridge
      vertices.push(x, h - .15, z)
      color.copy(low).lerp(high, .25 + t * .4 + Math.sin(a * 17 + t * 25) * .1)
      color.toArray(colors, colors.length)
      if (row < rows && i < segments) {
        const p = row * (segments + 1) + i
        indices.push(p, p + 1, p + segments + 1, p + 1, p + segments + 2, p + segments + 1)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const ridge = useWalkTiles(geometry, 32)
  return <mesh ref={ridge} geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} /></mesh>
}

/** Locally generated ripples: no reflection render target or external textures. */
export function OasisWater() {
  const reduced = useExperienceSettings(s => s.reducedMotion)
  const uniforms = useMemo(() => ({ time: { value: 0 }, night: { value: 0 } }), [])
  useFrame(({clock}) => {
    uniforms.time.value = reduced ? 0 : clock.elapsedTime
    uniforms.night.value = skyLight.night
  })
  return (
    <mesh rotation-x={-Math.PI / 2} scale={[1.45, 1, 1]}>
      <circleGeometry args={[3.63, 64]} />
      <shaderMaterial uniforms={uniforms} vertexShader={`
        varying vec2 pos;
        varying float edge;
        void main(){
          pos = position.xy * vec2(1.45, 1.);
          vec4 eye = modelViewMatrix * vec4(position,1.);
          edge = 1. - abs(dot(normalize(eye.xyz), normalize(normalMatrix * normal)));
          gl_Position = projectionMatrix * eye;
        }`} fragmentShader={`
        uniform float time;
        uniform float night;
        varying vec2 pos;
        varying float edge;

        float rings(vec2 center, float rate) {
          float r = length(pos - center);
          float wave = .5 + .5*cos(31.*r - time * rate);
          return smoothstep(.93,.997,wave) * (1.-smoothstep(.1,1.55,r));
        }
        void main(){
          float r = length(pos/vec2(5.26,3.63));
          float ripple = sin(pos.x*7.5 + pos.y*19. - time*.73 + sin(pos.x*3.9+time*.43));
          float foam = smoothstep(.965,1.,r+.007*ripple);
          float shore = smoothstep(.44,.99,r+.018*ripple);
          float flashes = smoothstep(.92,.985,ripple) * smoothstep(.42,.95,sin(pos.x*11.+time*.78));
          vec3 pond = mix(vec3(.016,.163,.186),vec3(.109,.547,.418),shore);
          pond += vec3(.13,.221,.245) * edge*edge;
          pond *= 1. - .41*(1. - smoothstep(.48,.99,abs(pos.x-1.8+.054*ripple)));
          pond *= mix(vec3(1.),vec3(.17,.25,.51),night);
          float shine = .21*foam + .46*flashes + .31*rings(vec2(-1.,.9),4.1)+.25*rings(vec2(.25,-1.7),3.7);
          gl_FragColor = vec4(pond + mix(vec3(.94,.99,.77),vec3(.34,.53,.85),night)*shine,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`} />
    </mesh>
  )
}
