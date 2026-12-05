import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { AirDust, FloorShade, FoundObject, Glow, Masonry, Sconces, Shaft, Station, StoneArch, type SconceFixture } from './RoomPrimitives'
import { assembleParts, floorBlocks, seeded, STATIONS, wallBands, type ControlIndex, type Point, type RoomProps } from './roomGeometry'

const COPPER = '#ab8c59'
const GREEN_STONE = '#54756c'
const RIBS = [-7.65, -4.9, -1.94, 2.15]
const ARCH_POSITIONS = RIBS.map<Point>((z) => [0, 3.56, z])
const LAMPS = [-1, 1].flatMap<SconceFixture>((side) => [
  { at: [side * 3.82, 2.36, -3.9], color: '#ffd79b', phase: side * .85 },
  { at: [side * 3.85, 2.38, 1.12], color: '#ebc695', phase: side * 1.42 },
])

function CisternStructure({ reducedMotion }: { reducedMotion: boolean }) {
  const stonework = useMemo(() => {
    const palette = ['#5c6b60', '#747a63', '#646850', '#4c6059', '#82775f']
    const pieces = floorBlocks(13, 18, palette, (x, z) => Math.abs(x) < 2.3 && z < 5.5 && z > -6)
    pieces.push({ at: [0, -.65, -.65], size: [14.65, .54, 19.2], tint: '#2e504b' })
    pieces.push({ at: [0, 3.81, -8.55], size: [13.3, 7.8, .68], tint: '#647369' })
    pieces.push({ at: [0, .11, -5.95], size: [6.7, .35, .63], tint: '#60786b' })
    pieces.push({ at: [0, -.03, 5.12], size: [5.06, .31, .51], tint: '#777660' })
    pieces.push({ at: [0, -.52, -.45], size: [5.68, .26, 11.8], tint: '#264442' })
    pieces.push({ at: [0, 1.38, -7.94], size: [4.03, .14, .83], tint: '#576e62' })
    for (const side of [-1, 1]) {
      pieces.push({ at: [side * 6.25, 3.85, -.94], size: [.61, 8.13, 16.65], tint: '#53665b' })
      pieces.push({ at: [side * 2.46, .10, -.95], size: [.37, .34, 10.94], tint: '#8a8c70' })
      pieces.push({ at: [side * 2.27, -.04, -.9], size: [.16, .28, 10.93], tint: GREEN_STONE })
      pieces.push({ at: [side * 2.86, .25, -4.63], size: [1.26, .53, 1.67], tint: '#4f675c' })
      pieces.push({ at: [side * 3.16, .25, .41], size: [1.27, .53, 1.84], tint: '#5b695a' })
      for (const z of RIBS) pieces.push(...wallBands(side, 4.79, z, '#748274', '#9a947b'))
      for (const z of [-6.2, -3.25, -.36, 2.61]) {
        pieces.push({ at: [side * 6.03, 1.64, z], size: [.28, .23, 2.90], tint: '#82775e' })
        pieces.push({ at: [side * 6.03, 5, z], size: [.24, .15, 2.87], tint: '#84846b' })
      }
      for (const step of [0, 1, 2]) pieces.push({
        at: [side * (3.85 + step * .45), .08 + step * .15, -6.72],
        size: [.64, .2 + step * .23, 2.03],
        tint: palette[step],
      })
    }
    for (const x of [-.7, .7]) {
      pieces.push({ at: [x, -.014, -.94], size: [.16, .32, 10.72], tint: '#626d60' })
      pieces.push({ at: [x, .154, -.94], size: [.17, .046, 10.72], tint: '#87856c' })
    }
    return pieces
  }, [])
  return <>
    <Masonry pieces={stonework} seed={38} />
    <StoneArch positions={ARCH_POSITIONS} radius={4.77} width={.42} depth={.65} color="#8c9c85" />
    <StoneArch positions={[[0, 2.91, -7.87]]} radius={1.95} width={.42} depth={.24} color="#8b9e91" />
    <mesh position={[0, 2.44, -8.16]}>
      <boxGeometry args={[3.18, 4.19, .22]} />
      <meshStandardMaterial color="#28433e" roughness={.9} />
    </mesh>
    <Sconces fixtures={LAMPS} reducedMotion={reducedMotion} />
    {[-1, 1].map((side) => <Glow key={side} at={[side * 2.66, .41, -5.22]} color="#78d6c1" scale={2.4} intensity={.26} />)}
    <Shaft source={[2.9, 6.75, -6.25]} end={[-1.7, .24, -.63]} width={.94} color="#afd8ce" opacity={.12} />
    <Shaft source={[-3, 5.59, -4.7]} end={[.2, .21, 1.48]} width={.6} color="#c6d8b9" opacity={.06} />
  </>
}

function Flow({ at, width, length, vertical = false, strength, reducedMotion, tint = '#55ab9b' }: {
  at: Point; width: number; length: number; vertical?: boolean
  strength: number; reducedMotion: boolean; tint?: string
}) {
  const shader = useRef<THREE.ShaderMaterial>(null)
  const [initialStrength] = useState(strength)
  const uniforms = useMemo(() => ({
    time: { value: 0 },
    tint: { value: new THREE.Color(tint) },
    amount: { value: initialStrength },
    drop: { value: vertical ? 1 : 0 },
  }), [initialStrength, tint, vertical])
  useFrame(({ clock }, delta) => {
    if (!shader.current) return
    const { amount, time } = shader.current.uniforms
    amount.value = reducedMotion ? strength : THREE.MathUtils.damp(amount.value, strength, 3.8, delta)
    if (!reducedMotion) time.value = clock.elapsedTime
  })
  return <mesh position={at} rotation-x={vertical ? 0 : -Math.PI / 2}>
    <planeGeometry args={[width, length]} />
    <shaderMaterial ref={shader} uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide}
      vertexShader={`
        varying vec2 waterUv;
        void main() {
          waterUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec2 waterUv;
        uniform float time;
        uniform float amount;
        uniform float drop;
        uniform vec3 tint;
        void main() {
          vec2 p = waterUv;
          if (amount < .01) discard;
          float flow = time * (3.5 + amount * 2.4 + drop * 4.);
          float crossing = sin(p.x * 29. + p.y * 46. - flow) * .5 + .5;
          float ribbon = sin(p.y * (66. + drop * 22.) + flow + cos(p.x * (16. + drop * 42.)) * 2.9) * .5 + .5;
          float crest = pow(ribbon * crossing, 5.);
          float strand = .5 + .5 * cos(p.x * 61. + sin(p.y * 29. + flow) * .64);
          float shore = smoothstep(.02, .14, p.x) * (1. - smoothstep(.86, .98, p.x));
          float head = 1. - smoothstep(.69 + amount * .21, 1., p.y);
          float cover = shore * (drop > .5 ? 1. : head);
          vec3 shaded = tint * (.39 + crest * .73 + strand * .14);
          if (drop > .5) {
            float column = .5 + .5 * sin(p.x * 93. + cos(p.x * 33.) * 1.9 + sin(p.y * 4. + flow * .57) * 1.7);
            float lace = .5 + .5 * sin(p.x * 153. + flow * .72 + p.y * 8.3 + p.x * p.y * 6.);
            float mist = .5 + .5 * sin(p.y * 27. + flow * 2.0 + cos(p.x * 43.) * 2.5);
            shaded = tint * (.38 + .37 * pow(column, 3.) + .26 * pow(lace, 5.) * mist + .28 * (1. - p.y));
          } else {
            shaded += vec3(.27, .51, .42) * pow(crest, 1.6);
          }
          gl_FragColor = vec4(shaded, cover * (.24 + amount * .67));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `} />
  </mesh>
}

function Fountain({ reducedMotion, solved }: { reducedMotion: boolean; solved: boolean }) {
  return <group>
    <mesh position={[0, 3.66, -7.94]}>
      <boxGeometry args={[2.83, .61, .78]} />
      <meshStandardMaterial color="#597367" roughness={.71} />
    </mesh>
    <mesh position={[0, 3.26, -7.67]}>
      <boxGeometry args={[2.98, .142, .52]} />
      <meshStandardMaterial color={COPPER} metalness={.57} roughness={.38} />
    </mesh>
    <Flow at={[0, 1.77, -7.55]} width={2.61} length={2.96} vertical strength={.83} reducedMotion={reducedMotion} tint="#73b5a6" />
    <Flow at={[.08, 1.76, -7.42]} width={2.22} length={2.98} vertical strength={.52} reducedMotion={reducedMotion} tint="#91d8b9" />
    <Flow at={[0, -.005, -6.43]} width={6.45} length={2.3} strength={.89} reducedMotion={reducedMotion} tint="#64b1a1" />
    <Glow at={[0, .53, -7.24]} color="#70d8c8" scale={4.6} intensity={solved ? .47 : .22} />
    <mesh position={[0, .45, -5.88]}>
      <boxGeometry args={[4.93, .46, .30]} />
      <meshStandardMaterial color={GREEN_STONE} roughness={.68} />
    </mesh>
  </group>
}

function makeValveWheel() {
  return assembleParts([
    { geometry: new THREE.TorusGeometry(.39, .062, 8, 29), color: COPPER },
    { geometry: new THREE.CylinderGeometry(.128, .13, .30, 10), color: '#8a7857' },
    ...Array.from({ length: 6 }, (_, n) => {
      const angle = n * Math.PI / 3
      const at = (radius: number): Point => [-Math.sin(angle) * radius, Math.cos(angle) * radius, 0]
      return [
        { geometry: new THREE.BoxGeometry(.052, .44, .08), color: '#998259', at: at(.245), rotation: [0, 0, angle] as Point },
        { geometry: new THREE.SphereGeometry(.057, 8, 6), color: '#82876a', at: at(.465) },
      ]
    }).flat(),
  ])
}

function Valve({ index, x, value, solved, reducedMotion, onControl, wheelMesh }: {
  index: ControlIndex; x: number; value: number; solved: boolean; reducedMotion: boolean
  onControl: RoomProps['onControl']
  wheelMesh: THREE.BufferGeometry
}) {
  const wheel = useRef<THREE.Group>(null)
  const gate = useRef<THREE.Mesh>(null)
  const angle = -value * .71
  const lift = -.17 + value * .13
  const [initialAngle] = useState(angle)
  const [initialLift] = useState(lift)
  useFrame((_, delta) => {
    if (wheel.current) wheel.current.rotation.z = reducedMotion ? angle : THREE.MathUtils.damp(wheel.current.rotation.z, angle, 6.8, delta)
    if (gate.current) gate.current.position.y = reducedMotion ? lift : THREE.MathUtils.damp(gate.current.position.y, lift, 5.3, delta)
  })
  return <>
    <Flow at={[x, -.12, -2.45]} width={1.16} length={6.58} reducedMotion={reducedMotion} strength={value / 2}
      tint="#5ab7a3" />
    <Flow at={[x, -.107, 2.94]} width={1.16} length={4.25} reducedMotion={reducedMotion} strength={value / 2} tint={solved ? '#84cfac' : '#58b9a6'} />
    <Station at={[x, 1.10, 1.25]} index={index} accent="#b4ccb5" solved={solved} onControl={onControl} hitSize={[1.33, 1.47, 1.09]}
      tagOffset={[0, -.57, .62]}>
      <mesh position-y={-.60}>
        <boxGeometry args={[1.13, .62, .43]} />
        <meshStandardMaterial color="#61766a" roughness={.63} metalness={.23} />
      </mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * .59, -.27, .015]}>
        <boxGeometry args={[.18, 1.55, .56]} />
        <meshStandardMaterial color={GREEN_STONE} roughness={.62} metalness={.21} />
      </mesh>)}
      <mesh position={[0, .38, -.01]}>
        <boxGeometry args={[1.35, .15, .61]} />
        <meshStandardMaterial color="#879078" roughness={.71} metalness={.28} />
      </mesh>
      <mesh position={[0, .465, -.035]}>
        <boxGeometry args={[.62, .038, .19]} />
        <meshStandardMaterial color="#324944" roughness={.65} metalness={.42} />
      </mesh>
      {[0, 1].map((notch) => <mesh key={notch} position={[(notch - .5) * .28, .487, -.04]}>
        <boxGeometry args={[.20, .021, .12]} />
        <meshStandardMaterial color={value > notch ? '#88cfb0' : '#5d7665'} roughness={.53}
          emissive={value > notch ? '#8dcdb6' : '#000000'} emissiveIntensity={value > notch ? .85 : 0} />
      </mesh>)}
      <mesh ref={gate} position={[.01, initialLift, -.27]}>
        <boxGeometry args={[1.05, 1.12, .16]} />
        <meshStandardMaterial color="#a48960" metalness={.59} roughness={.45} />
      </mesh>
      <group ref={wheel} rotation-z={initialAngle} position={[0, .07, .42]}>
        <mesh geometry={wheelMesh}>
          <meshStandardMaterial vertexColors metalness={.63} roughness={.43} />
        </mesh>
      </group>
      {value > 0 && <Glow at={[0, -1.1, .31]} color="#74dec5" scale={1.02 + value * .3} intensity={solved ? .68 : .38} />}
    </Station>
  </>
}

function leafyBanks() {
  const leafColors = ['#405441', '#567253', '#7e8c56', '#80986c', '#455e4d']
  const soilPatches: Point[] = [[-2.88, .43, -4.41], [2.88, .43, -4.88], [-3.21, .44, .55], [3.18, .45, .18], [-2.95, .08, 3.5], [3.29, .1, 3.64]]
  const random = seeded(916)
  const positions: number[] = []
  const colors: number[] = []
  const shade = new THREE.Color()
  for (const [x, y, z] of soilPatches) {
    for (let stem = 0; stem < 12; stem++) {
      const origin = [x + (random() - .5) * 1.0, y - .08, z + (random() - .5) * 1.12]
      const a = random() * Math.PI * 2
      const h = .27 + random() * .83
      const lean = (.10 + random() * .39) * h
      const spread = (.08 + random() * .16) * h
      const dx = Math.cos(a), dz = Math.sin(a)
      const tips = [
        origin,
        [origin[0] + dx * lean * .55 - dz * spread, origin[1] + h * .49, origin[2] + dz * lean * .55 + dx * spread],
        [origin[0] + dx * lean * .66, origin[1] + h * .57, origin[2] + dz * lean * .66],
        [origin[0] + dx * lean * .55 + dz * spread, origin[1] + h * .40, origin[2] + dz * lean * .55 - dx * spread],
        [origin[0] + dx * lean * 1.7, origin[1] + h, origin[2] + dz * lean * 1.7],
      ]
      shade.set(leafColors[Math.floor(random() * leafColors.length)])
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [2, 1, 4], [2, 4, 3]]) {
        positions.push(...tips[a], ...tips[b], ...tips[c])
        colors.push(shade.r, shade.g, shade.b, shade.r * .82, shade.g * .79, shade.b * .81, shade.r, shade.g, shade.b)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function CisternPlants({ solved }: { solved: boolean }) {
  const leaves = useMemo(() => leafyBanks(), [])
  useEffect(() => () => leaves.dispose(), [leaves])
  return <>
    <mesh geometry={leaves}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={.89} /></mesh>
    {solved && <group position={[1.39, .13, 4.34]}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = i * Math.PI / 3
        return <mesh key={i} position={[Math.cos(angle) * .119, .025, Math.sin(angle) * .119]} scale={[.88, .32, .61]} rotation-y={-angle}>
          <sphereGeometry args={[.14, 9, 6]} />
          <meshStandardMaterial color="#d4d6a6" emissive="#a5ad77" emissiveIntensity={.39} roughness={.61} />
        </mesh>
      })}
      <Glow at={[0, .06, 0]} color="#b9e6af" scale={1.33} intensity={.55} />
    </group>}
  </>
}

function WaterRuler({ reducedMotion }: { reducedMotion: boolean }) {
  return <FoundObject at={[0, 2.74, -5.39]} reducedMotion={reducedMotion}>
    <group rotation-z={-.26}>
      <mesh>
        <boxGeometry args={[.38, 1.81, .112]} />
        <meshStandardMaterial color="#4c897d" metalness={.37} roughness={.32} emissive="#467b6a" emissiveIntensity={.36} />
      </mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * .177, 0, .052]}>
        <boxGeometry args={[.045, 1.85, .085]} />
        <meshStandardMaterial color="#cfb37c" metalness={.66} roughness={.43} />
      </mesh>)}
      {Array.from({ length: 9 }, (_, index) => <mesh key={index} position={[-.042, (index - 4) * .174, .06]}>
        <boxGeometry args={[index % 2 ? .12 : .225, .021, .017]} />
        <meshBasicMaterial color={index === 5 ? '#fff0ad' : '#c6dcb6'} toneMapped={false} />
      </mesh>)}
      <Glow at={[0, 0, -.06]} scale={2.45} color="#a3dcc0" intensity={.43} />
    </group>
  </FoundObject>
}

export function Cistern({ values, solved, onControl, reducedMotion }: RoomProps) {
  const wheel = useMemo(() => makeValveWheel(), [])
  useEffect(() => () => wheel.dispose(), [wheel])
  return <group name="Câmara da Nascente">
    <ambientLight color="#afc1ad" intensity={.53} />
    <hemisphereLight args={['#a6cbbb', '#415650', 1.75]} />
    <directionalLight position={[-3.45, 7.55, 3.88]} color="#f4d7a9" intensity={1.43} />
    <pointLight position={[.55, 3.66, -5.6]} color="#8fd7c2" intensity={55} distance={16} />
    <CisternStructure reducedMotion={reducedMotion} />
    <Fountain reducedMotion={reducedMotion} solved={solved} />
    {solved && <WaterRuler reducedMotion={reducedMotion} />}
    {[-1, 1].map((side) => <FloorShade key={side} at={[side * 3.14, .09, -.86]} extent={[3.07, 8.40]} opacity={.36} />)}
    {STATIONS.map(({ x, index }) => <Valve key={index} index={index} x={x} value={values[index]} solved={solved}
      reducedMotion={reducedMotion} onControl={onControl} wheelMesh={wheel} />)}
    <CisternPlants solved={solved} />
    <AirDust color="#a2d9bd" seed={88} reducedMotion={reducedMotion} />
  </group>
}
