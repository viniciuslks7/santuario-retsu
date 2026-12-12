import { ARTIFACT_SEEDS, pedestalPosition } from './artifacts'
import { duneHeight } from './dunes'
import { FORTRESS_ENTRY } from './fortressPosition'
import { MAP_POSITIONS } from './mapPosition'

type Position = readonly [number, number]
type Circle = readonly [x: number, z: number, radius: number]
type Box = readonly [x: number, z: number, halfWidth: number, halfDepth: number]

const BODY_RADIUS = .36
const MAX_STEP = .18
const MAX_CLIMB = .5
const [GATE_X, GATE_Z] = MAP_POSITIONS.gate
const [ARCHIVE_X, ARCHIVE_Z] = MAP_POSITIONS.archive
const [OASIS_X, OASIS_Z] = MAP_POSITIONS.oasis
const [ENTRY_X, ENTRY_Z] = FORTRESS_ENTRY
const ARCHIVE_COS = Math.cos(.28)
const ARCHIVE_SIN = Math.sin(.28)

function atArchive(x: number, z: number): Position {
  return [
    ARCHIVE_X + ARCHIVE_COS * x + ARCHIVE_SIN * z,
    ARCHIVE_Z - ARCHIVE_SIN * x + ARCHIVE_COS * z,
  ]
}

const CIRCLES: readonly Circle[] = [
  [0, 0, 2.03],
  [...MAP_POSITIONS.observatory, 3.85],
  ...ARTIFACT_SEEDS.map(({ order }): Circle => {
    const [x, , z] = pedestalPosition(order)
    return [x, z, 1.15]
  }),
  ...[-1, 1].flatMap((side): Circle[] => [
    [GATE_X + side * 3.7, GATE_Z, .90],
    [GATE_X + side * 5.45, GATE_Z + 1, .62],
    [...atArchive(side * 4.7, 2.1), .57],
  ]),
  ...[-3.6, 0, 3.6].flatMap((x): Circle[] => [
    [...atArchive(x, -2.5), .18],
    [...atArchive(x, 2.5), .18],
  ]),
  ...Array.from({ length: 9 }, (_, index): Circle => {
    const angle = (index + .5) / 9 * Math.PI * 2
    return [Math.sin(angle) * 12, Math.cos(angle) * 12, .52]
  }),
  [OASIS_X + 5.8, OASIS_Z + 1.2, .57],
  [ENTRY_X - 1.37, ENTRY_Z, .5],
  [ENTRY_X + 1.37, ENTRY_Z, .5],
  [ENTRY_X - 2.52, ENTRY_Z + 2.35, .42],
  [ENTRY_X + 2.52, ENTRY_Z + 2.35, .42],
]

// Archive walls and furniture are in the pavilion's rotated coordinate frame.
// The entry steps remain open, with space to pass on both sides of the table.
const ARCHIVE_BOXES: readonly Box[] = [
  [0, .9, 1.80, .80],
  [0, -1.95, 3.35, .45],
  [0, -2.49, 3.55, .07],
]

function crossesBox(x: number, z: number, [cx, cz, halfWidth, halfDepth]: Box) {
  const dx = Math.max(0, Math.abs(x - cx) - halfWidth)
  const dz = Math.max(0, Math.abs(z - cz) - halfDepth)
  return dx ** 2 + dz ** 2 < BODY_RADIUS ** 2
}

const FORTRESS_WALL: Box = [ENTRY_X, ENTRY_Z - .52, 3.45, .45]

function blocked(x: number, z: number): boolean {
  for (const [cx, cz, radius] of CIRCLES) {
    if ((x - cx) ** 2 + (z - cz) ** 2 < (radius + BODY_RADIUS) ** 2) return true
  }
  // The basin encloses the water and its stone bank.
  if (((x - OASIS_X) / (5.65 + BODY_RADIUS)) ** 2 + ((z - OASIS_Z) / (4.05 + BODY_RADIUS)) ** 2 < 1) return true
  if (crossesBox(x, z, FORTRESS_WALL)) return true

  const deltaX = x - ARCHIVE_X
  const deltaZ = z - ARCHIVE_Z
  const localX = ARCHIVE_COS * deltaX - ARCHIVE_SIN * deltaZ
  const localZ = ARCHIVE_SIN * deltaX + ARCHIVE_COS * deltaZ
  return ARCHIVE_BOXES.some((box) => crossesBox(localX, localZ, box))
}

function canAdvance(x: number, z: number, nextX: number, nextZ: number) {
  if (blocked(nextX, nextZ)) return false
  const rise = duneHeight(nextX, nextZ) - duneHeight(x, z)
  return rise <= Math.hypot(nextX - x, nextZ - z) * MAX_CLIMB
}

const clampX = (x: number) => Math.min(56 - BODY_RADIUS, Math.max(-56 + BODY_RADIUS, x))
const clampZ = (z: number) => Math.min(47 - BODY_RADIUS, Math.max(-52 + BODY_RADIUS, z))

export function validFooting(x: number, z: number) {
  return Number.isFinite(x) && Number.isFinite(z) && clampX(x) === x && clampZ(z) === z && !blocked(x,z)
}

export function canCrossSand(x: number, z: number, endX: number, endZ: number) {
  if (!validFooting(endX, endZ)) return false
  const dx = endX - x, dz = endZ - z
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / MAX_STEP))
  let px = x, pz = z
  for (let i = 1; i <= count; i++) {
    const nx = x + dx * i / count, nz = z + dz * i / count
    if (!canAdvance(px, pz, nx, nz)) return false
    px = nx
    pz = nz
  }
  return true
}

export function walkOnSand(x: number, z: number, dx: number, dz: number): Position {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [0, 30]
  x = clampX(x)
  z = clampZ(z)
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return [x, z]

  const targetX = clampX(x + dx)
  const targetZ = clampZ(z + dz)
  const steps = Math.max(1, Math.ceil(Math.hypot(targetX - x, targetZ - z) / MAX_STEP))
  const stepX = (targetX - x) / steps
  const stepZ = (targetZ - z) / steps

  // Subdivide even a long frame so it cannot jump across a thin post.
  for (let step = 0; step < steps; step++) {
    const nextX = clampX(x + stepX)
    const nextZ = clampZ(z + stepZ)
    if (canAdvance(x, z, nextX, nextZ)) {
      x = nextX
      z = nextZ
    } else {
      if (nextX !== x && canAdvance(x, z, nextX, z)) x = nextX
      if (nextZ !== z && canAdvance(x, z, x, nextZ)) z = nextZ
    }
  }
  return [x, z]
}
