import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Glow, Shaft } from '../investigation/RoomPrimitives'
import { assembleParts, seeded, type Point } from '../investigation/roomGeometry'
import { Carpentry, colors as C } from './fortressJoinery'
import { useMechanism, usePrint } from './useFortressCraft'
import { Lanterns, PrintSurface, StationHit, Workshop } from './FortressCraft'
import { enamelPrint } from './fortressArt'
import { vaultCeiling, vaultRibs } from './vaultMasonry'
import type { FortressStationProps } from './fortressViews'

const TAU = Math.PI * 2
const wellZ = -2.83
const radius = 6.34
const stone = ['#455654', '#5d6a64', '#3b4e50', '#52635f', '#657169', '#4b6160']
const bronze = ['#8b7756', '#93946c', '#a58d62', '#7a7357']
const fixtures = [
  { at: [-3.74, 2.85, .23] as Point, scale: .66 }, { at: [3.74, 2.85, .23] as Point, scale: .66 },
  { at: [-3.19, 3.76, -7.17] as Point, scale: .58 }, { at: [3.19, 3.76, -7.17] as Point, scale: .58 },
]
const sections = [-2, -1, 0, 1, 2].map(i => Math.PI + i * Math.PI / 4)
function radial(angle: number, distance: number, y: number): Point {
  return [Math.sin(angle) * distance, y, wellZ + Math.cos(angle) * distance]
}

function forgeVault(compact: boolean) {
  const vault = new Carpentry(), rand = seeded(9612)
  // Cut back the rectangular approach tiles around a circular shaft. The bridge continues beyond the camera.
  vault.part('stone', [0, -.55, .4], [14.8, .51, 23], '#2c3a3b')
  for (let row = 0; row < 20; row++) for (let col = -5; col <= 5; col++) {
    const x = col * 1.20 + row % 2 * .35, z = 10.05 - row * 1.13
    if (Math.hypot(x, z - wellZ) < 2.21) continue
    vault.part('stone', [x, -.11, z], [1.18, .231, 1.108], stone[Math.floor(rand() * stone.length)])
  }
  for (const side of [-1, 1]) {
    vault.part('metal', [side * 1.43, .039, 4.31], [.060, .034, 8.71], '#a88f60')
    vault.part('stone', [side * 1.55, .034, 4.31], [.093, .033, 8.71], '#394c4a')
    for (let i = 0; i < 11; i++) {
      const z = .52 + i * .69
      vault.part('metal', [side * 1.21, .048, z], [.34, .03, .052], '#a18556', [0, side * .57, 0])
    }
    for (let row = 0; row < 10; row++) for (let col = 0; col < 7; col++) {
      vault.part('stone', [side * radius, .30 + row * .63, .46 + col * 1.71],
        [.40, .616, 1.696], stone[(row + col * 3) % stone.length])
    }
    vault.part('stone', [side * radius, .68, 5.79], [.66, 1.36, 12.38], '#475a54')
    vault.part('metal', [side * (radius - .3), 1.38, 5.79], [.13, .097, 12.38], '#9e906a')
    vault.part('stone', [side * 4.73, 6.33, 5.88], [3.36, .25, 12.12], '#4a5b54')
    for (const z of [2.4, 5.89, 9.2]) {
      vault.part('stone', [side * 5.95, 3.14, z], [.57, 6.4, .57], '#5b6860')
      vault.part('metal', [side * 5.95, 1.02, z], [.6, .12, .6], C.bronze)
    }
  }
  const span = 2 * radius * Math.tan(Math.PI / 8)
  sections.forEach((a, index) => {
    const face = a + Math.PI
    // The centre section is recessed. Long dressed blocks give the chamber a visible bond.
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 4; col++) {
        const width = span / 4, offset = (col - 1.5) * width
        const centre = radial(a, radius, .27 + row * .57)
        centre[0] += Math.cos(a) * offset; centre[2] -= Math.sin(a) * offset
        vault.part('stone', centre, [width - .027, .548, .32], stone[(row + index * 3 + col * 13) % stone.length], [0, face, 0])
      }
    }
    vault.part('stone', radial(a, radius - .16, .60), [span + .18, 1.17, .43], '#4a5550', [0, face, 0])
    vault.part('metal', radial(a, radius - .32, 1.18), [span + .21, .094, .15], '#988762', [0, face, 0])
    vault.part('stone', radial(a, radius - .12, 6.18), [span + .15, .83, .59], '#60716a', [0, face, 0])
    vault.part('metal', radial(a, radius - .31, 5.88), [span + .2, .073, .27], '#ac946b', [0, face, 0])
    for (const lateral of [-1, 1]) {
      const foot = radial(a, radius - .17, 3.56)
      foot[0] += Math.cos(a) * lateral * 1.36; foot[2] -= Math.sin(a) * lateral * 1.36
      vault.part('metal', foot, [.089, 4.23, .16], '#9d8d6b', [0, face, 0])
      for (let k = 0; k < 5; k++) {
        const eye = radial(a, radius - .45, 2.08 + k * .58)
        eye[0] += Math.cos(a) * lateral * 1.71; eye[2] -= Math.sin(a) * lateral * 1.71
        vault.part('light', eye, [.097, .18, .052], k % 2 ? '#909a81' : '#c0b58d', [0, face, Math.PI / 4])
      }
    }
    // Hanging plumb weights differ in height, as the room is loaded on more than one bearing.
    if (index !== 2) for (let k = 0; k < (compact ? 2 : 3); k++) {
      const along = (k - 1) * .32, point = radial(a, radius - 1.17, 0)
      point[0] += Math.cos(a) * along; point[2] -= Math.sin(a) * along
      const y = 1.93 + .57 * Math.sin(index * 1.3 + k * 1.8)
      vault.strut('roundMetal', [point[0], y, point[2]], [point[0], 5.87, point[2]], .026, '#8c7b57')
      vault.part('roundStone', [point[0], y, point[2]], [.24, .49, .24], '#374b4c')
      vault.part('roundMetal', [point[0], y + .11, point[2]], [.25, .074, .25], '#b69c68')
      vault.part('roundMetal', [point[0], y - .16, point[2]], [.205, .048, .205], '#8b805e')
    }
  })
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * TAU / 8
    vault.part('roundStone', radial(a, 5.95, .24), [1.18, .48, 1.18], '#66756c')
    vault.part('roundMetal', radial(a, 5.95, .49), [.96, .09, .96], C.bronze)
    vault.part('roundStone', radial(a, 5.95, 1.56), [.67, 2.09, .67], '#4d635f')
    for (const y of [.64, 2.28, 2.54]) vault.part('roundMetal', radial(a, 5.95, y), [.717, .074, .717], '#928263')
  }
  // A scored outer flange bolts the suspension mechanism to the floor.
  for (let i = 0; i < 56; i++) {
    const a = i * TAU / 56, long = i % 7 === 0
    vault.part('metal', radial(a, long ? 2.46 : 2.39, .104), [long ? .083 : .037, .03, long ? .51 : .22], long ? '#c9b37e' : '#a39169', [0, a, 0])
    if (i % 2 === 0) vault.part('roundMetal', radial(a, 2.06, .224), [.075, .052, .075], '#b29d6e')
    if (i % 7 === 0) {
      vault.part('stone', radial(a, 1.64, .32), [.53, .27, .60], '#63766b', [0, a, 0])
      vault.part('stone', radial(a, 1.66, .49), [.45, .17, .43], '#819084', [0, a, 0])
      vault.part('metal', radial(a, 1.66, .602), [.40, .065, .37], '#978d6e', [0, a, 0])
      for (const offset of [-.067, .067]) {
        const line = radial(a, 1.96, .32)
        line[0] += Math.cos(a) * offset; line[2] -= Math.sin(a) * offset
        vault.part('metal', line, [.028, .18, .022], '#bba477', [0, a, 0])
      }
      vault.part('metal', radial(a, 1.66, .655), [.33, .04, .31], '#ac976b', [0, a, 0])
    }
  }
  vault.part('stone', [0, 6.48, 7.30], [13.03, .42, 8.43], '#4b5e55')
  for (const z of [3.62, 6.51, 9.40]) vault.part('timber', [0, 6.24, z], [12.69, .23, .29], '#615a43')
  return vault
}

function Well({ active }: { active: boolean }) {
  const rims = [[1.72, .19, .192], [2.05, .11, .13], [2.55, .048, .067], [1.34, .038, -.047]]
  return <group position-z={wellZ}>
    <mesh rotation-x={-Math.PI / 2} position-y={.071}><ringGeometry args={[1.61, 2.62, 72]} />
      <meshStandardMaterial color="#63736a" roughness={.66} metalness={.2} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={-.24}><circleGeometry args={[1.85, 72]} />
      <meshStandardMaterial color="#16393d" emissive="#447e70" emissiveIntensity={active ? .47 : .17} /></mesh>
    {rims.map(([r, tube, y], i) => <mesh key={r} position-y={y} rotation-x={-Math.PI / 2}>
      <torusGeometry args={[r, tube, 8, 64]} />
      <meshStandardMaterial color={i ? '#ae9970' : '#45615d'} metalness={i ? .51 : .29} roughness={.56} />
    </mesh>)}
    <Glow at={[0, .14, 0]} color={active ? '#8ed3c8' : '#55a99e'} scale={3.5} intensity={active ? .34 : .17} />
  </group>
}

function carveKeystone() {
  const levels = [[-.99, .19], [-.67, .48], [.17, .69], [.81, .46], [1.04, .18]]
  const bands = levels.map(([height, width], k) => Array.from({ length: 7 }, (_, i) => {
    const a = i * TAU / 7 + .25 + k * .086
    const r = width * (.96 + .10 * Math.sin(i * 2.11 + k))
    return new THREE.Vector3(Math.sin(a) * r, height + .034 * Math.sin(i * 3.1 + k), Math.cos(a) * r)
  }))
  const pos: number[] = [], colors: number[] = [], tint = new THREE.Color()
  const material = ['#506962', '#516d68', '#324c4e', '#496963', '#768678', '#3b5351', '#6a7e72']
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, shade: string) {
    tint.set(shade)
    for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); colors.push(tint.r, tint.g, tint.b) }
  }
  const markings: Parameters<typeof assembleParts>[0][number][] = []
  for (let k = 1; k < bands.length; k++) for (let i = 0; i < 7; i++) {
    const n = (i + 1) % 7, p0 = bands[k - 1][i], p1 = bands[k - 1][n], p2 = bands[k][n], p3 = bands[k][i]
    face(p0, p1, p3, material[(i + k * 2) % 7])
    face(p3, p1, p2, material[(i * 2 + k) % 7])
    if (k === 2 || k === 3) {
      const mark = (u: number, v: number) => {
        const p = p0.clone().lerp(p1, u).lerp(p3.clone().lerp(p2, u), v)
        p.x *= 1.045; p.z *= 1.045
        return p
      }
      const strokes = k === 2 ? [[.34, .23], [.34, .71], [.52, .88], [.70, .70], [.70, .49], [.51, .34]]
        : [[.25, .31], [.55, .48], [.70, .68]]
      for (let j = 1; j < strokes.length; j++) {
        const start = mark(strokes[j - 1][0], strokes[j - 1][1])
        const end = mark(strokes[j][0], strokes[j][1])
        markings.push({ geometry: new THREE.TubeGeometry(new THREE.LineCurve3(start, end), 1, .018, 5, false), color: '#dfc58b' })
      }
    }
  }
  for (let i = 1; i < 6; i++) {
    face(bands[0][0], bands[0][i + 1], bands[0][i], '#425551')
    const tip = bands.at(-1)!
    face(tip[0], tip[i], tip[i + 1], '#829185')
  }
  const rock = new THREE.BufferGeometry()
  rock.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  rock.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  rock.computeVertexNormals()
  return { rock, writing: assembleParts(markings) }
}

function ring(radius: number, index: number) {
  const pieces: Parameters<typeof assembleParts>[0][number][] = []
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    const a = quadrant * Math.PI / 2, span = Math.PI / 2 - .085
    pieces.push({ geometry: new THREE.TorusGeometry(radius, index === 2 ? .046 : .060, 8, 30, span), rotation: [0, 0, a + .042], color: bronze[(index + quadrant) % 4] })
  }
  for (let j = 0; j < 28; j++) {
    const a = j * TAU / 28
    pieces.push({
      geometry: new THREE.BoxGeometry(j % 7 === 0 ? .116 : .028, j % 7 === 0 ? .179 : .086, .104),
      at: [-Math.sin(a) * radius, Math.cos(a) * radius, 0], rotation: [0, 0, a], color: j % 7 === 0 ? '#d9b57b' : '#ac9d7b',
    })
  }
  return assembleParts(pieces)
}

function GravitySeal({ activated, reducedMotion, onActivate }: FortressStationProps) {
  const body = useRef<THREE.Group>(null), hoopA = useRef<THREE.Mesh>(null), hoopB = useRef<THREE.Mesh>(null), hoopC = useRef<THREE.Mesh>(null)
  const copper = useRef<THREE.MeshStandardMaterial>(null), glyph = useRef<THREE.MeshStandardMaterial>(null)
  const core = useMemo(() => carveKeystone(), []), hoops = useMemo(() => [ring(1.19, 0), ring(1.48, 1), ring(1.76, 2)], [])
  useEffect(() => () => { core.rock.dispose(); core.writing.dispose(); hoops.forEach(h => h.dispose()) }, [core, hoops])
  useMechanism(activated, reducedMotion, (p, time) => {
    const idle = Math.sin(time * .57) * .039
    if (body.current) {
      body.current.position.y = 2.53 + p * .58 + idle
      body.current.rotation.y = -.42 + .54 * p + Math.sin(time * .15) * .076
    }
    if (hoopA.current) hoopA.current.rotation.set(.81 * (1 - p) + .024, -.53 * (1 - p) - .11, -.31 + .64 * p)
    if (hoopB.current) hoopB.current.rotation.set(-.68 * (1 - p) - .08, .94 * (1 - p) + .10, .42 - .57 * p)
    if (hoopC.current) hoopC.current.rotation.set(.18 * (1 - p) + .06, -.50 * (1 - p) - .04, .22 - .47 * p)
    if (copper.current) copper.current.emissiveIntensity = .08 + .42 * p
    if (glyph.current) glyph.current.emissiveIntensity = .39 + 1.13 * p
  })
  return <StationHit name="Alinhar os anéis de gravidade" at={[0, 2.89, wellZ]} span={[3.92, 4.0, 2]} active={activated} onActivate={onActivate}>
    <group ref={body} position={[0, activated ? 3.11 : 2.53, wellZ]}>
      <mesh geometry={core.rock} scale={1.07}><meshStandardMaterial vertexColors roughness={.57} metalness={.21} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={core.writing} scale={1.07}><meshStandardMaterial ref={glyph} vertexColors color="#e0bb88" emissive="#e9af65" emissiveIntensity={activated ? 1.52 : .39} /></mesh>
    </group>
    <group position={[0, 2.84, wellZ]}>
      {hoops.map((geometry, i) => <mesh key={i} ref={[hoopA, hoopB, hoopC][i]} geometry={geometry}>
        <meshStandardMaterial ref={i === 1 ? copper : undefined} vertexColors metalness={.56} roughness={.37}
          emissive={i === 1 ? '#c69555' : '#977b53'} emissiveIntensity={.08} />
      </mesh>)}
    </group>
  </StationHit>
}

export function GravityVault(props: FortressStationProps) {
  const hall = useMemo(() => forgeVault(props.compact), [props.compact]), ribs = useMemo(() => vaultRibs(wellZ), []), ceiling = useMemo(() => vaultCeiling(wellZ), []), enamel = usePrint(enamelPrint)
  useEffect(() => () => { ribs.dispose(); ceiling.dispose() }, [ribs, ceiling])
  return <group name="Abóbada das runas de gravidade">
    <Workshop model={hall} />
    <mesh geometry={ceiling}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={.87} /></mesh>
    <mesh geometry={ribs}><meshStandardMaterial vertexColors metalness={.16} roughness={.70} side={THREE.DoubleSide} /></mesh>
    {sections.map(a => <PrintSurface key={a} position={radial(a, radius - .19, 3.51)} rotation={[0, a + Math.PI, 0]}
      width={2.61} height={4.27} texture={enamel} />)}
    <group position={[0, 7.07, wellZ]} rotation-x={Math.PI / 2}>
      <mesh><ringGeometry args={[1.41, 1.84, 64]} /><meshStandardMaterial color="#617c6b" roughness={.74} side={THREE.DoubleSide} /></mesh>
      <mesh><torusGeometry args={[1.57, .17, 8, 48]} /><meshStandardMaterial color="#a39365" metalness={.41} roughness={.46} /></mesh>
      <mesh position-z={-1.11}><circleGeometry args={[1.72, 48]} /><meshBasicMaterial color="#b2c7b1" toneMapped={false} side={THREE.DoubleSide} /></mesh>
    </group>
    <Lanterns fixtures={fixtures} cool />
    <Well active={props.activated} /><GravitySeal {...props} />
    <Shaft source={[.25, 7.05, wellZ]} end={[-.46, .10, wellZ + .27]} width={props.compact ? 1.04 : 1.30} color="#9bc8b4" opacity={.19} />
  </group>
}
