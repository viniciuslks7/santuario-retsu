import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { AirDust, FloorShade, FoundObject, Glow, Masonry, Sconces, Shaft, Station, StoneArch, type SconceFixture } from './RoomPrimitives'
import { assembleParts, floorBlocks, seeded, STATIONS, wallBands, type Block, type ControlIndex, type Point, type RoomProps } from './roomGeometry'

const BRASS = '#b89358'
const PATINA = '#556960'
const PLASTER = '#ab8b66'
const FAR_WALL = -8.1
const AIM_LEVELS = [.58, 1.82, 3.66]
const GLASS_TINTS = ['#e29858', '#ffe3a5', '#a6e4d9']
const ARCH_DEPTHS = [3.6, -.6, -4.5, -7.65]
const ARCH_POSITIONS = ARCH_DEPTHS.map<Point>((z) => [0, 3.5, z])
const LAMPS = [-1, 1].flatMap<SconceFixture>((side) => [
  { at: [side * 4.15, 2.55, -.13], color: '#ffc078', phase: side * 1.7 },
  { at: [side * 4.15, 2.55, -4], color: '#ffd285', phase: side * 2.1 },
])

function ViewBeyondWall({ at, yaw = 0 }: { at: Point; yaw?: number }) {
  return <mesh position={at} rotation-y={yaw}>
    <planeGeometry args={[25, 12]} />
    <shaderMaterial
      vertexShader={`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec2 vUv;
        void main() {
          vec2 p = vUv;
          vec3 sky = mix(vec3(.58, .30, .16), vec3(.095, .116, .185), smoothstep(.31, .94, p.y));
          vec2 haloUv = (p - vec2(.392, .55)) * vec2(2.08, 1.);
          float warmth = exp(-dot(haloUv, haloUv) * 16.);
          sky += vec3(.32, .18, .09) * warmth;
          float glow = length(haloUv);
          sky += vec3(.54, .34, .15) * (1. - smoothstep(.038, .042, glow));
          float farDune = .390 + .021 * sin(p.x * 33.) + .034 * sin(p.x * 13.);
          float nearDune = .306 + .054 * sin(p.x * 16. + 1.4) + .019 * sin(p.x * 39. - 2.);
          sky = mix(vec3(.29, .204, .174), sky, smoothstep(farDune - .002, farDune + .007, p.y));
          sky = mix(vec3(.176, .155, .148), sky, smoothstep(nearDune - .002, nearDune + .007, p.y));
          gl_FragColor = vec4(sky, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `}
    />
  </mesh>
}

function BelfryArchitecture({ reducedMotion }: { reducedMotion: boolean }) {
  const structures = useMemo(() => {
    const swatches = ['#7a644d', '#81725e', '#9a8060', '#ae9070', '#6f6458']
    const random = seeded(879)
    const masonry = floorBlocks(13.1, 18, swatches)
    masonry.push({ at: [0, -.38, -.6], size: [14, .64, 20], tint: '#4f4038' })
    for (const depth of ARCH_DEPTHS) {
      for (const side of [-1, 1]) {
        masonry.push(...wallBands(side, 4.75, depth, '#ad9070', '#79634f'))
        masonry.push({ at: [side * 4.77, 2.26, depth + .465], size: [.26, 1.45, .07], tint: '#746350' })
      }
    }
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 12; col++) {
        const x = (col - 5.5) * 1.08 + (row % 2 ? .29 : 0)
        const y = .34 + row * .55
        if (Math.abs(x) < 1.5 && y < 4.58) continue
        masonry.push({ at: [x, y, FAR_WALL], size: [1.065, .535, .57], tint: swatches[Math.floor(random() * swatches.length)] })
      }
    }
    for (const side of [-1, 1]) {
      for (const z of [-6.5, -3, .75, 4.7]) {
        masonry.push({ at: [side * 6.04, .72, z], size: [.66, 1.44, 3.9], tint: '#75624d' })
        masonry.push({ at: [side * 6.04, 1.55, z], size: [.84, .22, 4], tint: '#a28b6c' })
        masonry.push({ at: [side * 6.02, 4.46, z], size: [.55, .40, 3.85], tint: '#8c7968' })
        masonry.push({ at: [side * 5.94, 6.65, z], size: [.62, .28, 3.96], tint: '#845b43' })
        for (const support of [-1.86, 1.86]) {
          masonry.push({ at: [side * 6.04, 3.01, z + support], size: [.61, 3.12, .4], tint: PLASTER })
        }
      }
      masonry.push({ at: [side * 2.53, .065, -.8], size: [.07, .028, 15.2], tint: '#ba976b' })
      masonry.push({ at: [side * 2.69, .065, -.8], size: [.035, .028, 15.2], tint: '#856746' })
    }
    for (let step = 0; step < 3; step++) {
      masonry.push({ at: [0, .12 + step * .1, -6.15 - step * .45], size: [3.62 - step * .24, .21, 1], tint: swatches[2 + step % 3] })
    }
    return masonry
  }, [])
  return <>
    <ViewBeyondWall at={[0, 4.35, -12.4]} />
    <ViewBeyondWall at={[-8.5, 4.35, -.3]} yaw={Math.PI / 2} />
    <ViewBeyondWall at={[8.5, 4.35, -.3]} yaw={-Math.PI / 2} />
    <Masonry pieces={structures} seed={48} />
    <StoneArch positions={ARCH_POSITIONS} radius={4.77} width={.59} depth={.72} color={PLASTER} />
    <StoneArch positions={[[0, 3.2, FAR_WALL + .31]]} radius={1.63} width={.26} depth={.25} color="#b09674" />
    <StoneArch positions={[[0, 3.19, FAR_WALL + .5]]} radius={1.52} width={.065} depth={.05} color="#bf9d67" />
    <mesh position={[0, 2.55, FAR_WALL - .22]}>
      <boxGeometry args={[3.4, 5.1, .12]} />
      <meshBasicMaterial color="#203238" />
    </mesh>
    {[-1, 1].map((side) => <group key={side}>
      {[.21, .55, .9, 1.23].map((x) => <mesh key={x} position={[side * x, 2.02, FAR_WALL + .46]}>
        <boxGeometry args={[.08, 3.8 + (1.2 - x) * .45, .13]} />
        <meshStandardMaterial color="#695641" roughness={.48} metalness={.52} />
      </mesh>)}
      <SuspendedCloth at={[side * 3.83, 5.72, -6.95]} reducedMotion={reducedMotion} ink={side > 0 ? '#746b48' : '#865542'} />
    </group>)}
    <Sconces fixtures={LAMPS} reducedMotion={reducedMotion} />
    <Shaft source={[-6.1, 4.42, -3]} end={[2.1, .19, -4.9]} color="#eaba83" width={.75} opacity={.09} />
    <Shaft source={[6.05, 3.73, -.1]} end={[-1.72, .12, -4.2]} color="#b5c594" width={.8} opacity={.05} />
  </>
}

function SuspendedCloth({ at, ink, reducedMotion }: { at: Point; ink: string; reducedMotion: boolean }) {
  const fabric = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!fabric.current || reducedMotion) return
    fabric.current.rotation.x = Math.sin(clock.elapsedTime * .85 + at[0]) * .08
  })
  return <group position={at}>
    <mesh rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[.045, .045, 1.6, 9]} />
      <meshStandardMaterial color={BRASS} metalness={.65} roughness={.42} />
    </mesh>
    <group ref={fabric}>
      <mesh position-y={-.98}>
        <boxGeometry args={[1.27, 1.94, .035]} />
        <meshStandardMaterial color={ink} roughness={1} />
      </mesh>
      <mesh position={[0, -1.15, .029]}>
        <torusGeometry args={[.34, .017, 5, 22]} />
        <meshStandardMaterial color="#c9ac74" roughness={.83} />
      </mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * .51, -.96, .032]}>
        <boxGeometry args={[.023, 1.91, .01]} />
        <meshStandardMaterial color="#b49b66" roughness={.8} />
      </mesh>)}
    </group>
  </group>
}

function WatchBell({ solved, reducedMotion }: { solved: boolean; reducedMotion: boolean }) {
  const swinging = useRef<THREE.Group>(null)
  const sinceRung = useRef(0)
  const profile = useMemo(() => [
    [.70, -.77], [.69, -.72], [.59, -.56], [.46, -.16], [.39, .05],
    [.29, .16], [.18, .19], [.15, .24], [.085, .27],
  ].map(([radius, y]) => new THREE.Vector2(radius, y)), [])
  useFrame((_, delta) => {
    if (!swinging.current) return
    if (!solved) sinceRung.current = 0
    else sinceRung.current += delta
    const progress = sinceRung.current
    swinging.current.rotation.z = solved && !reducedMotion
      ? Math.sin(progress * 5.6) * Math.exp(-progress * .56) * .23
      : 0
  })
  return <group position={[-2.22, 5.71, -6.25]}>
    <mesh position-y={.38}>
      <cylinderGeometry args={[.055, .055, .79, 8]} />
      <meshStandardMaterial color="#6c6249" metalness={.61} roughness={.51} />
    </mesh>
    <group ref={swinging}>
      <mesh>
        <latheGeometry args={[profile, 32]} />
        <meshStandardMaterial color="#7d7860" metalness={.66} roughness={.46} side={THREE.DoubleSide} />
      </mesh>
      {[-.44, -.55, -.67].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
        <torusGeometry args={[.44 + (-.44 - y) * .9, .026, 6, 32]} />
        <meshStandardMaterial color="#bf9e63" metalness={.62} roughness={.36} />
      </mesh>)}
      <mesh position-y={-.73}>
        <cylinderGeometry args={[.039, .043, .42, 9]} />
        <meshStandardMaterial color="#51473b" metalness={.66} roughness={.38} />
      </mesh>
      <mesh position-y={-.93}>
        <icosahedronGeometry args={[.13, 1]} />
        <meshStandardMaterial color="#937857" metalness={.63} roughness={.41} />
      </mesh>
    </group>
  </group>
}

function VigilPlate({ reducedMotion }: { reducedMotion: boolean }) {
  return <FoundObject at={[0, 2.42, -2.98]} reducedMotion={reducedMotion}>
    <mesh rotation-z={Math.PI / 4} scale={[1, 1, .72]}>
      <boxGeometry args={[.77, .77, .10]} />
      <meshStandardMaterial color="#ad854f" metalness={.59} roughness={.37} />
    </mesh>
    <mesh position-z={.042} rotation-z={Math.PI / 4}>
      <boxGeometry args={[.66, .66, .027]} />
      <meshStandardMaterial color="#586158" metalness={.47} roughness={.44} />
    </mesh>
    {[-.18, 0, .18].map((y, index) => <group key={y} position={[(index - 1) * .12, y, .068]}>
      <mesh><torusGeometry args={[.075, .015, 6, 24]} /><meshBasicMaterial color="#ffd899" toneMapped={false} /></mesh>
      <mesh position-x={.13}><boxGeometry args={[.149, .019, .008]} /><meshBasicMaterial color="#dfbd82" toneMapped={false} /></mesh>
    </group>)}
    <Glow at={[0, 0, -.054]} color="#ffd8a4" scale={2.08} intensity={.52} />
  </FoundObject>
}

function ValleyModel({ solved, reducedMotion }: { solved: boolean; reducedMotion: boolean }) {
  const relief = useMemo(() => {
    const pieces: Block[] = []
    const random = seeded(631)
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 25; col++) {
        const x = (col - 12) * .177
        const z = -2.95 + (row - 5.5) * .17
        const slope = Math.abs(x - Math.sin(row * .26) * .47)
        const h = .1 + slope * .13 + Math.pow(slope, 1.7) * random() * .21
        const valley = slope < .18
        pieces.push({ at: [x, .82 + h / 2, z], size: [.166, h, .155], tint: valley ? '#738678' : random() > .68 ? '#a08762' : '#76674c' })
      }
    }
    pieces.push(
      { at: [0, .18, -2.94], size: [4.85, .36, 2.34], tint: '#6c6152' },
      { at: [0, .47, -2.94], size: [4.73, .24, 2.20], tint: '#85755c' },
      { at: [0, .65, -2.94], size: [4.65, .12, 2.15], tint: BRASS },
      { at: [0, .76, -2.94], size: [4.46, .13, 2.04], tint: '#464a42' },
    )
    return pieces
  }, [])
  const door = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (!door.current) return
    const destination = solved ? 1.04 : 0
    door.current.position.y = reducedMotion ? destination : THREE.MathUtils.damp(door.current.position.y, destination, 2.5, delta)
  })
  return <>
    <Masonry pieces={relief} seed={42} />
    <group position={[0, 1.07, -3.57]}>
      <mesh position-y={.32}>
        <boxGeometry args={[.94, .72, .24]} />
        <meshStandardMaterial color="#b69965" metalness={.36} roughness={.55} />
      </mesh>
      <mesh position={[0, .28, .15]}>
        <boxGeometry args={[.40, .58, .12]} />
        <meshBasicMaterial color={solved ? '#ffc983' : '#211f27'} toneMapped={false} />
      </mesh>
      <group ref={door}>
        <mesh position={[0, .29, .245]}>
          <boxGeometry args={[.38, .57, .052]} />
          <meshStandardMaterial color="#7a6551" metalness={.55} roughness={.56} />
        </mesh>
      </group>
      {solved && <Glow at={[0, .32, .24]} color="#ffc283" scale={1.4} intensity={.64} />}
    </group>
  </>
}

function SignalBoard({ values, solved }: { values: RoomProps['values']; solved: boolean }) {
  return <group position={[0, .6, -5.44]}>
    <mesh position-y={1.6}>
      <boxGeometry args={[5.31, 3.72, .28]} />
      <meshStandardMaterial color="#4e4a3e" metalness={.47} roughness={.53} />
    </mesh>
    <mesh position={[0, 1.6, .169]}>
      <boxGeometry args={[4.98, 3.41, .08]} />
      <meshStandardMaterial color="#7c6c4e" metalness={.6} roughness={.38} />
    </mesh>
    <mesh position={[0, 1.6, .215]}>
      <boxGeometry args={[4.83, 3.27, .06]} />
      <meshStandardMaterial color="#303934" roughness={.66} metalness={.4} />
    </mesh>
    {STATIONS.flatMap(({ index, x }) => AIM_LEVELS.map((level, value) => {
      const lit = values[index] === value
      return <group key={index + '/' + value} position={[x, level - .6, .256]}>
        <mesh>
          <torusGeometry args={[.24, .026, 6, 22]} />
          <meshStandardMaterial color={lit ? GLASS_TINTS[index] : '#857450'} metalness={.53} roughness={.44}
            emissive={lit ? GLASS_TINTS[index] : '#000000'} emissiveIntensity={lit ? .34 : 0} />
        </mesh>
        {lit && <Glow at={[0, 0, .02]} color={GLASS_TINTS[index]} scale={solved ? 1.36 : .81} intensity={solved ? .63 : .43} />}
      </group>
    }))}
    {[0, 1].map((i) => <mesh position={[(i - .5) * 1.4, 1.6, .255]} key={i}>
      <boxGeometry args={[.025, 3.11, .02]} />
      <meshStandardMaterial color="#8e794a" metalness={.5} roughness={.51} />
    </mesh>)}
  </group>
}

function makeLanternParts() {
  const stand = assembleParts([
    { geometry: new THREE.CylinderGeometry(.48, .55, .2, 10), at: [0, -.64, 0], color: PATINA },
    { geometry: new THREE.CylinderGeometry(.16, .31, .29, 10), at: [0, -.43, 0], color: BRASS },
    ...[-1, 1].map((side) => ({
      geometry: new THREE.CylinderGeometry(.128, .128, .22, 12),
      at: [side * .45, -.02, 0] as Point,
      rotation: [0, 0, Math.PI / 2] as Point,
      color: BRASS,
    })),
  ])
  const housing = assembleParts([
    { geometry: new THREE.CylinderGeometry(.33, .38, .7, 8), rotation: [Math.PI / 2, 0, 0], color: PATINA },
    { geometry: new THREE.TorusGeometry(.213, .018, 6, 24), at: [0, 0, .406], color: '#6c5b46' },
    ...[-.33, .33].map((depth) => ({
      geometry: new THREE.CylinderGeometry(.43, .43, .1, 10),
      at: [0, 0, depth] as Point,
      rotation: [Math.PI / 2, 0, 0] as Point,
      color: BRASS,
    })),
  ])
  return { stand, housing }
}

function Lantern({ index, x, value, solved, reducedMotion, onControl, parts }: {
  index: ControlIndex; x: number; value: number; solved: boolean; reducedMotion: boolean; onControl: RoomProps['onControl']
  parts: ReturnType<typeof makeLanternParts>
}) {
  const head = useRef<THREE.Group>(null)
  const angle = (value - 1) * .36
  const [initialAngle] = useState(angle)
  const tint = GLASS_TINTS[index]
  useFrame((_, delta) => {
    if (head.current) head.current.rotation.x = reducedMotion ? angle : THREE.MathUtils.damp(head.current.rotation.x, angle, 8, delta)
  })
  return <>
    <Station at={[x, 1.81, 1.1]} index={index} accent="#c89f5e" solved={solved}
      tagOffset={[0, -.57, .72]} hitSize={[1.32, 1.54, 1.36]} onControl={onControl}>
      <mesh geometry={parts.stand}>
        <meshStandardMaterial vertexColors metalness={.66} roughness={.45} />
      </mesh>
      <group ref={head} rotation-x={initialAngle}>
        <mesh geometry={parts.housing}>
          <meshStandardMaterial vertexColors metalness={.61} roughness={.40} />
        </mesh>
        <mesh position-z={.389}><circleGeometry args={[.303, 32]} /><meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={solved ? 2.2 : 1.1} metalness={.21} roughness={.24} /></mesh>
        <Glow at={[0, 0, .41]} color={tint} scale={1.12} intensity={solved ? .66 : .34} />
      </group>
    </Station>
    <Shaft source={[x, 1.81, .65]} end={[x, AIM_LEVELS[value], -5.15]} width={.58} color={tint} opacity={solved ? .38 : .24} />
  </>
}

export function Belfry({ values, solved, onControl, reducedMotion }: RoomProps) {
  const parts = useMemo(() => makeLanternParts(), [])
  useEffect(() => () => {
    parts.stand.dispose()
    parts.housing.dispose()
  }, [parts])
  return <group name="Galeria dos Faróis">
    <ambientLight intensity={.53} color="#c4b99f" />
    <hemisphereLight args={['#d8c8a5', '#5a625c', 1.85]} />
    <directionalLight position={[-4.6, 7, 4]} intensity={2.0} color="#ffd29a" />
    <pointLight position={[1.7, 4.4, -4.7]} intensity={32} color="#9fc3c0" distance={15} />
    <BelfryArchitecture reducedMotion={reducedMotion} />
    <WatchBell solved={solved} reducedMotion={reducedMotion} />
    <SignalBoard values={values} solved={solved} />
    <ValleyModel solved={solved} reducedMotion={reducedMotion} />
    {solved && <VigilPlate reducedMotion={reducedMotion} />}
    <FloorShade at={[0, .092, 1.22]} extent={[6.32, 3.64]} opacity={.52} />
    <mesh position={[0, .35, 1.07]}>
      <boxGeometry args={[4.91, .7, 1.63]} />
      <meshStandardMaterial color="#756550" roughness={.84} />
    </mesh>
    <mesh position={[0, .78, 1.05]}>
      <boxGeometry args={[4.72, .18, 1.49]} />
      <meshStandardMaterial color="#9c8662" roughness={.72} metalness={.29} />
    </mesh>
    {STATIONS.map(({ index, x }) => <Lantern key={index} index={index} x={x} value={values[index]} solved={solved}
      reducedMotion={reducedMotion} onControl={onControl} parts={parts} />)}
    <AirDust color="#ffcfa6" reducedMotion={reducedMotion} />
  </group>
}
