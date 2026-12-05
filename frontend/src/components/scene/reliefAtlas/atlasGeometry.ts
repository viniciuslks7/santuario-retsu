import * as THREE from 'three'
import { duneHeight } from '../../../lib/dunes'
import { MAP_POSITIONS } from '../../../lib/mapPosition'

export type AtlasSiteId = keyof typeof MAP_POSITIONS
export const ATLAS_SITE_IDS: readonly AtlasSiteId[] = ['gate', 'archive', 'observatory', 'dune', 'oasis']

export const SITE_LABELS: Record<AtlasSiteId, string> = {
  gate: 'Portões',
  archive: 'Arquivo',
  observatory: 'Observatório',
  dune: 'Duna',
  oasis: 'Jardins',
  fortress: 'Biblioteca do Fim',
}

const SCALE_Y = 1.62
const LEVEL_Y = 5.45
export const TRAY_EDGE = 52
export const TRAY_DEPTH = 38
export const TRAY_SURFACE = -.83

export function atlasHeight(x: number, z: number) {
  return duneHeight(x, z) * SCALE_Y + LEVEL_Y
}

export function atlasZoom(width: number, height: number) {
  return Math.max(.5, Math.min(width / 141, height / 108))
}

export function siteSupport(x: number, z: number) {
  let highest = atlasHeight(x, z)
  let lowest = highest
  for (let side = 0; side < 8; side++) {
    const angle = side * Math.PI / 4
    const altitude = atlasHeight(x + Math.cos(angle) * 4.7, z + Math.sin(angle) * 4.7)
    highest = Math.max(highest, altitude)
    lowest = Math.min(lowest, altitude)
  }
  return { altitude: highest + .14, support: Math.max(1.3, highest - lowest + .50) }
}

export function makeRelief() {
  const cols = 81
  const rows = 61
  const positions = new Float32Array(cols * rows * 3)
  const colors = new Float32Array(positions.length)
  const indices: number[] = []
  const clay = new THREE.Color('#7d866f')
  const valleys = new THREE.Color('#405d52')
  const crown = new THREE.Color('#b5a17c')
  const shade = new THREE.Color()
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const index = row * cols + col
    const x = -TRAY_EDGE + col / (cols - 1) * TRAY_EDGE * 2
    const z = -TRAY_DEPTH + row / (rows - 1) * TRAY_DEPTH * 2
    const y = atlasHeight(x, z)
    positions.set([x, y, z], index * 3)
    const slab = (y - LEVEL_Y) / (SCALE_Y * 3.9)
    shade.copy(clay).lerp(slab >= 0 ? crown : valleys, Math.min(1, Math.abs(slab)))
    const fleck = .948 + Math.sin(row * 29.823 + col * 62.7) * .044 + Math.sin((x + z) * .31) * .065
    shade.multiplyScalar(fleck)
    shade.toArray(colors, index * 3)
    if (row + 1 < rows && col + 1 < cols) {
      indices.push(index, index + cols, index + 1, index + 1, index + cols, index + cols + 1)
    }
  }
  const top = new THREE.BufferGeometry()
  top.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  top.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  top.setIndex(indices)
  top.computeVertexNormals()

  const edgeVertices: number[] = []
  const edgeColors: number[] = []
  const edgeIndices: number[] = []
  const sideDark = new THREE.Color('#293d36')
  const sidePale = new THREE.Color('#7a7555')
  const edges: [number, number, number, number][] = [
    [-TRAY_EDGE, -TRAY_DEPTH, TRAY_EDGE, -TRAY_DEPTH],
    [TRAY_EDGE, -TRAY_DEPTH, TRAY_EDGE, TRAY_DEPTH],
    [TRAY_EDGE, TRAY_DEPTH, -TRAY_EDGE, TRAY_DEPTH],
    [-TRAY_EDGE, TRAY_DEPTH, -TRAY_EDGE, -TRAY_DEPTH],
  ]
  for (const [x0, z0, x1, z1] of edges) {
    for (let i = 0; i <= 80; i++) {
      const x = THREE.MathUtils.lerp(x0, x1, i / 80)
      const z = THREE.MathUtils.lerp(z0, z1, i / 80)
      const offset = edgeVertices.length / 3
      edgeVertices.push(x, TRAY_SURFACE, z, x, atlasHeight(x, z), z)
      sideDark.toArray(edgeColors, edgeColors.length)
      sidePale.toArray(edgeColors, edgeColors.length)
      if (i > 0) edgeIndices.push(offset - 2, offset, offset - 1, offset - 1, offset, offset + 1)
    }
  }
  const sides = new THREE.BufferGeometry()
  sides.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3))
  sides.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3))
  sides.setIndex(edgeIndices)
  sides.computeVertexNormals()
  return { top, sides }
}

/** Engraved contour strips use the same scalar field as the flat map. */
export function makeContourLines() {
  const positions: number[] = []
  for (const level of [-2.75, -2.2, -1.65, -1.1, -.55, -.18, .18, .55, 1.1, 1.65, 2.2, 2.75]) {
    for (let z = -TRAY_DEPTH; z < TRAY_DEPTH; z += 2) for (let x = -TRAY_EDGE; x < TRAY_EDGE; x += 2) {
      const corners = [[x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2]]
      const samples = corners.map(([u, v]) => duneHeight(u, v))
      const crossings: [number, number][] = []
      for (let side = 0; side < 4; side++) {
        const next = (side + 1) % 4
        if ((samples[side] <= level) === (samples[next] <= level)) continue
        const ratio = (level - samples[side]) / (samples[next] - samples[side])
        crossings.push([
          THREE.MathUtils.lerp(corners[side][0], corners[next][0], ratio),
          THREE.MathUtils.lerp(corners[side][1], corners[next][1], ratio),
        ])
      }
      for (const [u, v] of crossings) positions.push(u, atlasHeight(u, v) + .13, v)
    }
  }
  return new Float32Array(positions)
}

export const ATLAS_ROUTES: ReadonlyArray<{ from: AtlasSiteId; to: AtlasSiteId; via: readonly [number, number] }> = [
  { from: 'gate', to: 'archive', via: [-28, 20] },
  { from: 'archive', to: 'observatory', via: [-16, -31] },
  { from: 'observatory', to: 'dune', via: [21, -32] },
  { from: 'dune', to: 'oasis', via: [39, -7] },
  { from: 'oasis', to: 'gate', via: [13, 29] },
]

export function makeRoute(from: AtlasSiteId, to: AtlasSiteId, via: readonly [number, number]) {
  const curve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(...MAP_POSITIONS[from]),
    new THREE.Vector2(...via),
    new THREE.Vector2(...MAP_POSITIONS[to]),
  )
  const positions: number[] = []
  const indices: number[] = []
  // Raise the copper track just above the dunes; alternating spans leave visible dashes.
  const spanCount = Math.round(curve.getLength() / 1.50)
  for (let span = 0; span < spanCount; span++) {
    const index = positions.length / 3
    for (const point of [span / spanCount, (span + .71) / spanCount]) {
      const center = curve.getPointAt(point)
      const tangent = curve.getTangentAt(point)
      for (const width of [-.34, .34]) {
        const x = center.x - width * tangent.y
        const z = center.y + width * tangent.x
        positions.push(x, atlasHeight(x, z) + .25, z)
      }
    }
    indices.push(index, index + 1, index + 2, index + 1, index + 3, index + 2)
  }
  return { positions: new Float32Array(positions), indices: new Uint16Array(indices) }
}
