import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { FloorShade } from '../investigation/RoomPrimitives'
import { seeded, type Point } from '../investigation/roomGeometry'
import { Carpentry, colors as C, facadeGrille } from './fortressJoinery'
import { useMechanism, usePrint } from './useFortressCraft'
import { Lanterns, PrintSurface, StationHit, Workshop } from './FortressCraft'
import { deskLiningPrint, gardenPrint, registryPrint } from './fortressArt'
import { ScribeObjects } from './ScribeObjects'
import type { FortressStationProps } from './fortressViews'

const stock = ['#705444', '#59665c', '#8d604a', '#355454', '#826b50', '#97664c', '#72644c', '#4b565f', '#575044']
const lamps = [
  { at: [-2.91, 3.32, -.41] as Point, scale: .72 }, { at: [3.22, 3.53, -2.72] as Point, scale: .78 },
  { at: [-3.94, 4.81, -5.34] as Point, scale: .53 }, { at: [3.94, 4.81, -5.34] as Point, scale: .53 },
]

// Each shelf has a local face so the same joinery wraps around the reading room.
function shelves(model: Carpentry, centre: Point, angle: number, width: number, seed: number, compact: boolean) {
  const rand = seeded(seed), cosine = Math.cos(angle), sine = Math.sin(angle)
  const transform = (x: number, y: number, z: number): Point => [centre[0] + x * cosine + z * sine, centre[1] + y, centre[2] - x * sine + z * cosine]
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle)
  function put(kind: Parameters<Carpentry['part']>[0], x: number, y: number, z: number, w: number, h: number, d: number, color: string, euler?: Point) {
    let rotation: Point = [0, angle, 0]
    if (euler) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler)).premultiply(turn)
      const r = new THREE.Euler().setFromQuaternion(q)
      rotation = [r.x, r.y, r.z]
    }
    model.part(kind, transform(x, y, z), [w, h, d], color, rotation)
  }
  put('timber', 0, 2.66, -.37, width, 5.28, .10, '#403a32')
  for (const side of [-1, 1]) put('timber', side * width / 2, 2.67, 0, .15, 5.32, .83, '#76543d')
  put('timber', 0, .24, .03, width + .2, .43, .90, '#6a523f')
  put('timber', 0, 5.37, .02, width + .26, .21, .95, '#986f50')
  put('metal', 0, 5.325, .517, width + .16, .039, .03, '#b68d57')
  const division = 3, bay = width / division
  for (let level = 0; level < 5; level++) {
    const base = .48 + level * .96
    put('timber', 0, base, 0, width, .13, .84, '#957152')
    put('timber', 0, base - .065, .40, width, .094, .080, '#70503d')
    for (let bayIndex = 0; bayIndex < division; bayIndex++) {
      const mid = (bayIndex - 1) * bay
      if (bayIndex) put('timber', mid - bay / 2, base + .47, -.05, .066, .9, .70, '#785943')
      const labelX = mid + bay * .24
      put('paper', labelX, base, .451, .19, .083, .024, '#c7b78d')
      if (!compact) put('timber', labelX, base + .001, .466, .09, .012, .012, '#595342')
      const category = (bayIndex + level * 2 + seed) % 4
      if (category === 0) {
        // Textile wrappers and a woven cord retain boxes of correspondence.
        const tint = stock[Math.floor(rand() * stock.length)]
        put('paper', mid, base + .36, -.02, bay * .77, .52, .53, tint)
        put('paper', mid, base + .62, -.02, bay * .81, .09, .55, tint)
        put('paper', mid - .14, base + .37, .255, .041, .57, .023, '#c4ad80')
        put('paper', mid + .09, base + .44, .26, .23, .11, .021, '#d9cba5')
      } else if (category === 1) {
        // Scrolls are packed in a low triangular stack. Cores and light paper rims remain visible.
        for (let row = 0; row < 2; row++) for (let i = 0; i < 3 - row; i++) {
          const x = mid + (i - 1 + row / 2) * .263, y = base + .25 + row * .235, z = .044 + rand() * .065
          put('roundPaper', x, y, z, .249, .56, .249, ['#bba580', '#dac69e', '#ab967b'][i], [Math.PI / 2, 0, 0])
          put('roundWood', x, y, z + .295, .076, .043, .076, '#65503e', [Math.PI / 2, 0, 0])
          if (!compact) put('roundPaper', x, y, z + .23, .254, .041, .254, '#88684c', [Math.PI / 2, 0, 0])
        }
      } else {
        const baseX = mid + (rand() - .5) * .12, count = 3 + Math.floor(rand() * 3)
        let bottom = base + .083
        for (let i = 0; i < count; i++) {
          const x = baseX + (rand() - .5) * .16, height = .069 + rand() * .055
          const w = bay * (.66 + rand() * .16), z = -.025 + rand() * .11, tint = stock[Math.floor(rand() * stock.length)]
          put('paper', x, bottom + height / 2, z, w, height, .52, '#c7b794')
          put('paper', x, bottom + height, z, w + .042, .027, .553, tint)
          put('paper', x, bottom, z, w + .042, .024, .553, tint)
          put('paper', x, bottom + height / 2, z + .273, w + .023, height, .042, tint)
          if (!compact) for (let n = 0; n < 3; n++) put('paper', x - .15 + n * .13, bottom + height / 2, z + .302, .013, height + .019, .013, '#d2c19a')
          bottom += height + .033
        }
      }
    }
  }
}

function gardenPlants(model: Carpentry, x: number, z: number, seed: number) {
  const r = seeded(seed), soilY = 1.34
  model.part('timber', [x, soilY - .17, z], [1.35, .38, .61], '#8a6146')
  model.part('stone', [x, soilY + .019, z], [1.21, .031, .51], '#554f3b')
  for (let i = 0; i < 18; i++) {
    const sx = x + (r() - .5) * 1.1, sz = z + (r() - .5) * .39
    const h = .18 + r() * .71, ex = sx + (r() - .5) * .38
    model.strut('roundWood', [sx, soilY, sz], [ex, soilY + h, sz], .017, '#6b714e')
    for (let j = 1; j <= 4; j++) {
      const side = j % 2 ? 1 : -1, y = soilY + h * j / 5, xx = sx + (ex - sx) * j / 5
      model.strut('paper', [xx, y, sz], [xx + side * .11, y + .084, sz + .015], .040, j % 2 ? '#697c54' : '#526f54', .056)
    }
  }
}

function makeGallery(compact: boolean) {
  const model = new Carpentry(), rand = seeded(81)
  model.part('stone', [0, -.28, 0], [14.0, .42, 20.2], '#4a4c44')
  const woodFloor = ['#8c7357', '#84715b', '#927b5f', '#796a53', '#a08663', '#8f795e']
  for (let row = 0; row < 25; row++) for (let col = 0; col < 5; col++) {
    const x = (row - 12) * .511, z = (col - 2) * 3.80 + (row % 3) * .69
    model.part('timber', [x, -.031, z], [.497, .098, 3.78], woodFloor[Math.floor(rand() * woodFloor.length)])
  }
  for (const side of [-1, 1]) {
    // The green borders around the woven rush mats lead back to the gallery window.
    model.part('paper', [side * .90, .035, 2.09], [1.71, .042, 9.3], '#a5a183')
    for (const x of [-.84, .84]) model.part('paper', [side * .90 + x, .064, 2.09], [.062, .029, 9.35], '#485e52')
    for (let z = -2.5; z < 7; z += 1.65) model.part('paper', [side * .90, .067, z], [1.66, .018, .043], '#6d795e')
    if (!compact) for (let i = 0; i < 65; i++) model.part('paper', [side * .90, .059, -2.44 + i * .14], [1.61, .009, .009], '#938b6d')
    const sideX = side * 6.25
    model.part('stone', [side * 6.62, 3.13, 0], [.4, 6.26, 19.6], '#a19a82')
    for (const [j, z] of [-4.09, .25, 4.60, 8.92].entries()) {
      shelves(model, [sideX, 0, z], -side * Math.PI / 2, 3.99, 26 + 3 * j + (side + 1) * 3, compact)
      model.part('timber', [side * 5.91, 3.28, z - 2.18], [.31, 6.55, .39], C.wood)
    }
    shelves(model, [side * 4.39, 0, -6.52], 0, 3.93, 8 + (side + 1) * 2, compact)
    if (side < 0) gardenPlants(model, -1.54, -5.96, 79)
  }
  // A lower sill, diagonal braces and cut screens keep the plaster window at human scale.
  model.part('timber', [0, 1.00, -6.13], [5.0, .26, .79], '#927458')
  model.part('timber', [0, .51, -6.44], [5.06, .89, .45], '#645341')
  for (let i = -8; i <= 8; i++) model.part('timber', [i * .282, .57, -6.18], [.07, .67, .05], '#957856')
  for (const side of [-1, 1]) {
    facadeGrille(model, side * 2.68, 5.77, -6.30, 1.4, .65, '#6e5b46')
    for (const z of [-6.05, -.88, 4.35, 9.38]) {
      model.strut('timber', [side * 5.85, 5.31, z], [side * 4.87, 6.31, z], .17, '#785b44')
      model.part('metal', [side * 5.71, 5.48, z + .12], [.09, .09, .042], C.gold)
    }
  }
  for (const z of [-6.05, -.88, 4.35, 9.38]) {
    model.part('timber', [0, 6.38, z], [13.1, .40, .49], '#6d5541')
    model.part('metal', [0, 6.29, z + .254], [10.65, .039, .025], '#a88b5c')
  }
  for (let x = -6.6; x <= 6.6; x += .61) model.part('timber', [x, 6.78, .2], [.113, .29, 19.4], '#80664c')
  model.part('paper', [0, 6.96, .2], [13.7, .14, 19.3], '#b9ae8e')
  // Desk joinery, drawers, low seat and inkstone all remain below the sightline to the reading roller.
  const zDesk = -.64
  model.part('timber', [0, 1.19, zDesk], [4.68, .18, 1.89], '#917052')
  model.part('metal', [0, 1.12, zDesk + .93], [4.51, .042, .04], '#a48657')
  for (const side of [-1, 1]) for (const back of [-1, 1]) {
    const x = side * 1.97, z = zDesk + back * .69
    model.part('timber', [x, .58, z], [.20, 1.14, .22], '#72513d')
    model.part('metal', [x, .14, z], [.219, .16, .239], '#746044')
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.33
    model.part('timber', [x, .94, zDesk + .68], [1.24, .25, .27], '#8d684e')
    model.part('metal', [x, .94, zDesk + .84], [.24, .031, .059], C.gold)
  }
  model.part('timber', [.06, .32, 1.18], [1.31, .17, .72], '#7f5e40')
  model.part('paper', [.06, .448, 1.18], [1.16, .14, .63], '#64766a')
  for (const x of [-.45, .55]) model.part('timber', [x, .17, 1.18], [.14, .32, .58], '#684c38')
  model.part('stone', [1.83, 1.345, -.07], [.45, .13, .29], '#3d4442', [0, -.18, 0])
  model.part('roundStone', [1.86, 1.419, -.071], [.19, .018, .12], '#303835')
  for (let i = 0; i < 3; i++) {
    model.strut('roundWood', [1.49 + i * .051, 1.31, -.2], [1.49 + i * .039, 1.34, .10], .021, '#a68d61')
    model.strut('roundWood', [1.49 + i * .039, 1.34, .10], [1.49 + i * .039, 1.325, .20], .024, '#423b33')
  }
  for (let i = 0; i < 5; i++) model.part('paper', [-1.91 + rand() * .07, 1.312 + .018 * i, -.30 + rand() * .05], [.51, .017, .38], '#d2bb91', [0, .07 * i, 0])
  // A rolling ladder has through-rungs and small bronze wheels at its feet.
  for (const x of [-3.96, -3.29]) {
    model.strut('timber', [x, .12, -4.97], [x, 4.85, -5.93], .105, '#b38c5e')
    model.part('roundMetal', [x, .13, -4.96], [.24, .115, .24], '#624e3d', [0, 0, Math.PI / 2])
  }
  for (let i = 1; i < 11; i++) model.part('roundWood', [-3.625, i * .42, -4.94 - i * .086], [.077, .77, .077], '#b8996c', [0, 0, Math.PI / 2])
  return model
}

function MoonWindow() {
  const garden = usePrint(gardenPrint)
  const opening = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-6.8, -.5); shape.lineTo(6.8, -.5); shape.lineTo(6.8, 7.2); shape.lineTo(-6.8, 7.2); shape.closePath()
    const hole = new THREE.Path()
    hole.absarc(0, 3.74, 2.21, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    return new THREE.ExtrudeGeometry(shape, { depth: .20, bevelEnabled: false, curveSegments: 40 })
  }, [])
  useEffect(() => () => opening.dispose(), [opening])
  return <>
    <mesh geometry={opening} position-z={-6.85}><meshStandardMaterial color="#c5b99b" roughness={.91} /></mesh>
    <PrintSurface texture={garden} width={6.51} height={6.51} position={[0, 3.73, -7.92]} lit />
    {[2.21, 2.35].map((r, i) => <mesh key={r} position={[0, 3.74, -6.61 + i * .012]}>
      <torusGeometry args={[r, i ? .046 : .122, 8, 72]} /><meshStandardMaterial color={i ? C.gold : '#654b39'} roughness={.60} metalness={i ? .41 : .06} />
    </mesh>)}
    {[-1, 1].map(s => <group key={s}>
      <mesh position={[s * 1.69, 3.74, -6.69]}><boxGeometry args={[.065, 2.74, .09]} /><meshStandardMaterial color="#745b46" /></mesh>
      <mesh position={[s * 1.89, 3.74, -6.69]}><boxGeometry args={[.045, 2.13, .09]} /><meshStandardMaterial color="#745b46" /></mesh>
    </group>)}
  </>
}

function ReadingScroll({ activated, reducedMotion, onActivate }: FortressStationProps) {
  const chart = usePrint(registryPrint), sheet = useRef<THREE.Group>(null)
  const lining = usePrint(deskLiningPrint)
  const left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null)
  useMechanism(activated, reducedMotion, p => {
    const fraction = .155 + .845 * p
    if (sheet.current) sheet.current.scale.x = fraction
    chart.offset.x = (1 - fraction) * .5
    chart.repeat.x = fraction
    if (left.current) left.current.position.x = -fraction * 1.63
    if (right.current) right.current.position.x = fraction * 1.63
  })
  return <StationHit name="Desenrolar o registro das casas" at={[0, 1.93, -.69]} span={[3.72, 1.65, 1.03]} active={activated} onActivate={onActivate}>
    <group position={[0, 1.95, -.73]} rotation-x={-.52}>
      <mesh position-z={-.13}><boxGeometry args={[3.62, 1.46, .14]} /><meshStandardMaterial color="#70513c" roughness={.57} /></mesh>
      <PrintSurface texture={lining} width={3.49} height={1.34} position={[0, 0, -.057]} />
      <mesh position={[0, -.65, -.004]}><boxGeometry args={[3.75, .077, .22]} /><meshStandardMaterial color="#a17e51" /></mesh>
      <group ref={sheet} scale-x={activated ? 1 : .155}>
        <PrintSurface texture={chart} position={[0, 0, .036]} width={3.26} height={1.29} />
      </group>
      {([-1, 1] as const).map(side => <group key={side} ref={side < 0 ? left : right} position={[side * (activated ? 1.63 : .253), 0, .122]}>
        <mesh><cylinderGeometry args={[.112, .116, 1.30, 22]} /><meshStandardMaterial color="#d1b68b" roughness={.80} /></mesh>
        <mesh><cylinderGeometry args={[.062, .062, 1.60, 14]} /><meshStandardMaterial color="#614b3a" /></mesh>
        {[-1, 1].map(s => <mesh key={s} position-y={s * .68}>
          <cylinderGeometry args={[.093, .093, .07, 14]} /><meshStandardMaterial color={C.gold} metalness={.60} roughness={.4} />
        </mesh>)}
      </group>)}
    </group>
  </StationHit>
}

export function ArchiveGallery(props: FortressStationProps) {
  const room = useMemo(() => makeGallery(props.compact), [props.compact])
  return <group name="Galeria dos registros de família">
    <Workshop model={room} /><MoonWindow /><Lanterns fixtures={lamps} /><ScribeObjects compact={props.compact} />
    <FloorShade at={[0, .082, -.47]} extent={[5.7, 3.15]} opacity={.56} />
    <ReadingScroll {...props} />
  </group>
}
