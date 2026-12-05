import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { FloorShade, Shaft } from '../investigation/RoomPrimitives'
import { seeded, type Point } from '../investigation/roomGeometry'
import { bannerPrint, gatePrint, horizonPrint } from './fortressArt'
import { Carpentry, colors as C, facadeGrille } from './fortressJoinery'
import { useMechanism, usePrint } from './useFortressCraft'
import { Lanterns, PrintSurface, StationHit, Workshop } from './FortressCraft'
import type { FortressStationProps } from './fortressViews'
import { ThresholdCord } from './ThresholdCord'

const gateZ = -5.08
const lamps = [
  { at: [-4.04, 4.08, -.82] as Point, scale: .91 }, { at: [4.04, 4.08, -.82] as Point, scale: .91 },
  { at: [-3.42, 3.48, -5.10] as Point, scale: .71 }, { at: [3.42, 3.48, -5.10] as Point, scale: .71 },
]
const floorPalette = ['#67675f', '#76776b', '#78786b', '#666d66', '#8b8978', '#72776c']
const beamColors = ['#5b3c32', '#744635', '#96553d']

function brackets(frame: Carpentry, x: number, z: number, level: number) {
  for (let tier = 0; tier < 3; tier++) {
    const y = level + tier * .24
    frame.part('timber', [x, y, z], [1.08 + tier * .52, .16, .6 + tier * .43], beamColors[tier])
    for (const side of [-1, 1]) {
      frame.part('timber', [x + side * (.30 + tier * .25), y + .12, z], [.31, .15, .52], '#a27b52')
      frame.part('metal', [x + side * (.45 + tier * .25), y, z + .303 + tier * .215], [.12, .10, .055], C.gold)
    }
  }
}

function makeHall(compact: boolean) {
  const hall = new Carpentry(), rand = seeded(1841)
  hall.part('stone', [0, -.28, 0], [14.7, .38, 24], '#353935')
  for (let row = 0; row < 20; row++) for (let col = 0; col < 9; col++) {
    const x = (col - 4) * 1.56 + (row % 2) * .52, z = 10 - row * 1.09
    hall.part('stone', [x, -.05, z], [1.535, .11, 1.063], floorPalette[Math.floor(rand() * floorPalette.length)])
  }
  for (const side of [-1, 1]) {
    hall.part('metal', [side * 1.83, .021, 1.27], [.047, .03, 15.6], C.gold)
    hall.part('stone', [side * 1.91, .016, 1.27], [.073, .03, 15.6], '#3c4a49')
    for (let i = 0; i < 14; i++) {
      const z = 8.5 - i * .84
      hall.part('metal', [side * 1.7, .036, z], [.12, .02, .12], '#ab8857', [0, Math.PI / 4, 0])
    }
    // Deep window reveals are capped by interior knee walls and timber mullions.
    hall.part('stone', [side * 6.48, .78, .4], [.42, 1.6, 20.7], '#77786c')
    hall.part('timber', [side * 6.41, 1.67, .4], [.57, .22, 20.7], '#694432')
    hall.part('timber', [side * 6.41, 4.85, .4], [.57, .30, 20.7], '#734d38')
    for (let i = 0; i < 41; i++) {
      const z = 10.2 - i * .5
      hall.part('timber', [side * 6.48, 3.2, z], [.18, 3.0, i % 6 ? .043 : .16], i % 6 ? '#68604c' : '#8d6949')
    }
    for (let i = 0; i < 3; i++) hall.part('timber', [side * 6.39, 2.17 + i * .90, .4], [.12, .057, 20.8], '#6d503b')
    for (const z of [-6.17, -2.94, 1.08, 5.10, 9.12]) {
      const x = side * 5.27
      hall.part('stone', [x, .15, z], [1.13, .30, 1.13], '#898677')
      hall.part('stone', [x, .39, z], [.91, .18, .91], '#545b55')
      hall.part('roundWood', [x, 3.01, z], [.68, 5.12, .68], C.red)
      hall.part('roundMetal', [x, .71, z], [.736, .46, .736], '#68604d')
      for (const y of [.52, .90, 4.67, 4.83, 5.30]) hall.part('roundMetal', [x, y, z], [.746, .054, .746], C.gold)
      brackets(hall, x, z, 5.42)
    }
    hall.part('timber', [side * 5.3, 6.22, 1], [.55, .43, 21.3], '#693f34')
    hall.part('metal', [side * 5.3, 6.12, 1], [.58, .043, 21.35], C.bronze)
  }
  for (const z of [-6.17, -2.94, 1.08, 5.10, 9.12]) {
    hall.part('timber', [0, 6.19, z], [12.2, .40, .54], '#8a513c')
    hall.part('metal', [0, 6.045, z + .286], [10.42, .046, .05], '#a37d4d')
    for (let x = -4.5; x < 5; x += .75) {
      hall.part('timber', [x, 6.56, z], [.16, .34, .56], C.red)
      hall.part('metal', [x, 6.21, z + .302], [.14, .11, .044], C.gold, [0, 0, Math.PI / 4])
    }
  }
  for (let x = -6; x <= 6; x++) hall.part('timber', [x, 6.74, .6], [.138, .29, 22], '#614a3b')
  hall.part('timber', [0, 6.99, .6], [14.0, .24, 22], '#796451')
  // A second gate is visible through the first. It also gives the opened doors a destination.
  for (const side of [-1, 1]) {
    hall.part('stone', [side * 5.03, 2.95, gateZ - .2], [3.88, 5.9, .73], '#555e5c')
    hall.part('timber', [side * 3.05, 3.0, gateZ], [.38, 5.65, .71], '#7c4534')
    for (const y of [.52, 1.18, 4.55, 5.24]) hall.part('metal', [side * 3.05, y, gateZ], [.402, .093, .746], C.gold)
    facadeGrille(hall, side * 4.8, 3.65, gateZ + .23, 2.71, 2.62, '#7a6144')
    hall.part('paper', [side * 4.8, 3.65, gateZ + .185], [2.7, 2.64, .03], '#989985')
    hall.part('timber', [side * 2.61, 2.66, -10.0], [.37, 5.2, .52], '#8d5542')
    hall.part('stone', [side * 2.61, .42, -10.0], [.7, .80, .71], '#7c8174')
  }
  hall.part('timber', [0, 4.94, -10.0], [6.57, .36, .59], '#96553d')
  hall.part('timber', [0, 5.42, -10.0], [7.09, .18, .68], '#5c4640')
  // Beyond the doors a covered bridge reaches the archive, with the horizon on either side.
  hall.part('timber', [0, .29, -11.49], [4.74, .34, 3.7], '#7f664c')
  for (const side of [-1, 1]) {
    hall.part('timber', [side * 2.33, 1.28, -11.52], [.14, .13, 3.71], '#88583e')
    for (let i = 0; i < 5; i++) hall.part('timber', [side * 2.33, .84, -10.06 - i * .72], [.116, .82, .116], '#775341')
    hall.part('paper', [side * 2.07, 2.39, -13.29], [1.68, 3.62, .19], '#cfbc92')
    facadeGrille(hall, side * 2.07, 2.49, -13.16, 1.68, 3.22, '#735944')
    hall.part('timber', [side * 1.13, 2.59, -13.20], [.21, 4.23, .31], C.wood)
  }
  hall.part('timber', [0, 4.53, -13.23], [6.65, .29, .94], '#896344')
  hall.part('timber', [0, 4.83, -13.25], [7.04, .18, 1.09], '#4d5044')
  for (let k = -8; k <= 8; k++) hall.part('timber', [k * .375, 4.68, -13.11], [.093, .071, 1.11], '#9f8055')
  hall.part('timber', [0, 5.7, gateZ], [6.55, .45, 1.03], '#904d36')
  hall.part('metal', [0, 5.77, gateZ + .529], [6.4, .064, .045], C.gold)
  for (let tier = 0; tier < 3; tier++) {
    hall.part('stone', [0, .07 + tier * .098, gateZ + 1.50 - tier * .48], [7.27 - tier * .19, .14 + tier * .195, .68], ['#8d8c7a', '#777d71', '#9c9883'][tier])
  }
  hall.part('stone', [0, .15, -7.30], [6.2, .33, 5.26], '#858671')

  // Objects Iwao's visitors leave beside the entrance.
  for (const [i, x] of [-4.49, -3.68, 4.59].entries()) {
    const z = i === 2 ? -2.6 : -2.13 + i * .26, h = .48 + i * .07
    hall.part('timber', [x, h / 2 + .04, z], [.69, h, .71], '#73543d')
    hall.part('timber', [x, h + .09, z], [.75, .11, .75], '#956d4c')
    for (const s of [-1, 1]) {
      hall.part('metal', [x + s * .22, h / 2 + .07, z], [.055, h + .12, .73], '#514e41')
      hall.part('metal', [x + s * .22, h + .155, z], [.059, .024, .74], C.bronze)
    }
    hall.part('metal', [x, h * .67, z + .372], [.16, .19, .046], '#b08b56')
    hall.part('metal', [x, h * .67, z + .403], [.043, .066, .017], '#3d4039')
    if (i === 0) {
      hall.part('paper', [x, h + .21, z], [.54, .12, .46], '#526d62', [0, -.13, 0])
      hall.part('paper', [x, h + .277, z], [.48, .034, .39], '#708071', [0, -.13, 0])
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 3.85, z = -3.05
    hall.part('roundMetal', [x, 2.95, z], [.07, 5.9, .07], '#846744')
    hall.part('roundMetal', [x, 4.73, z + .22], [.07, 1.25, .07], '#c19b5e', [0, 0, Math.PI / 2])
    if (!compact) for (let i = 0; i < 8; i++) hall.part('roundWood', [x - .49 + i * .14, 1.99, z + .22], [.022, .14, .022], '#b48f54')
  }
  return hall
}

function gateStiles(side: number) {
  const g = new Carpentry()
  g.part('timber', [0, 2.91, 0], [2.87, 4.99, .32], '#6f4233')
  for (const x of [-1.33, 1.33]) {
    g.part('timber', [x, 2.91, .186], [.165, 4.83, .18], '#783d2d')
    g.part('metal', [x, 2.91, .281], [.032, 4.71, .025], C.gold)
  }
  for (const y of [.58, 1.05, 4.73, 5.21]) {
    g.part('timber', [0, y, .19], [2.77, .15, .18], C.red)
    g.part('metal', [0, y, .289], [2.63, .028, .024], C.gold)
  }
  for (let i = 0; i < 12; i++) {
    const x = -1.21 + i * .221
    g.part('timber', [x, .807, .19], [.042, .36, .084], '#b38c58')
    g.part('timber', [x, 4.971, .19], [.042, .35, .084], '#b38c58')
  }
  for (const x of [-1.12, 1.12]) for (const y of [1.31, 4.47]) {
    g.part('metal', [x, y, .232], [.21, .21, .05], C.gold, [0, 0, Math.PI / 4])
    g.part('roundMetal', [x, y, .27], [.071, .044, .071], '#665846', [Math.PI / 2, 0, 0])
  }
  g.part('metal', [-side * 1.19, 2.31, .25], [.27, .40, .10], '#514c3e')
  return g
}

function Gate({ activated, onActivate, reducedMotion }: FortressStationProps) {
  const ink = usePrint(gatePrint), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null)
  const leaves = useMemo(() => [gateStiles(-1), gateStiles(1)], [])
  useMechanism(activated, reducedMotion, progress => {
    if (left.current) left.current.position.x = -1.436 - 2.58 * progress
    if (right.current) right.current.position.x = 1.436 + 2.58 * progress
  })
  return <StationHit name="Abrir as folhas do limiar" at={[0, 2.84, gateZ + .24]} span={[5.79, 5.09, .62]} active={activated} onActivate={onActivate}>
    {([-1, 1] as const).map((side, i) => <group key={side} ref={side < 0 ? left : right} position={[side * (1.436 + 2.58 * Number(activated)), 0, gateZ]}>
      <Workshop model={leaves[i]} />
      <PrintSurface texture={ink} half={side} width={2.53} height={3.52} position={[0, 2.89, .178]} />
      <mesh position={[-side * 1.19, 2.24, .37]} rotation-x={-.28}>
        <torusGeometry args={[.156, .039, 8, 26]} /><meshStandardMaterial color="#e3b672" metalness={.64} roughness={.34} />
      </mesh>
    </group>)}
  </StationHit>
}

export function ThresholdHall(props: FortressStationProps) {
  const hall = useMemo(() => makeHall(props.compact), [props.compact]), banner = usePrint(bannerPrint), dunes = usePrint(horizonPrint)
  return <group name="Vestíbulo das folhas pintadas">
    <Workshop model={hall} />
    <PrintSurface texture={dunes} width={30} height={11.25} position={[0, 3.5, -14.35]} lit />
    {([-1, 1] as const).map(side => <group key={side}>
      <PrintSurface texture={dunes} width={26} height={7.8} position={[side * 8.9, 4.40, .7]} rotation={[0, -side * Math.PI / 2, 0]} lit />
      <PrintSurface texture={banner} width={1.07} height={2.61} position={[side * 3.85, 3.35, -2.83]} fabric />
    </group>)}
    <Gate {...props} />
    <ThresholdCord compact={props.compact} z={gateZ + .59} />
    <Lanterns fixtures={lamps} />
    <FloorShade at={[0, .034, -3.32]} extent={[8.6, 2.56]} opacity={.31} />
    {!props.compact && <Shaft source={[-6.32, 4.63, -.8]} end={[1.6, .04, 1.1]} width={1.40} color="#e7bc78" opacity={.115} />}
  </group>
}
