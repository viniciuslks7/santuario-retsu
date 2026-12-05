import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ControlIndex, TrialValues } from '../../../data/investigations'

export type Point = [number, number, number]
export type { ControlIndex } from '../../../data/investigations'

export const STATIONS: ReadonlyArray<{ index: ControlIndex; x: number }> = [
  { index: 0, x: -1.4 },
  { index: 1, x: 0 },
  { index: 2, x: 1.4 },
]

export interface RoomProps {
  values: TrialValues
  solved: boolean
  onControl: (index: ControlIndex) => void
  reducedMotion: boolean
}

export interface Block {
  at: Point
  size: Point
  tint?: string
  angle?: number
}

interface ColoredPiece {
  geometry: THREE.BufferGeometry
  color: string
  at?: Point
  rotation?: Point
  scale?: Point
}

/** Merge small parts that share roughness and metalness while keeping their tints. */
export function assembleParts(pieces: readonly ColoredPiece[]) {
  const transform = new THREE.Object3D()
  const tint = new THREE.Color()
  const geometry = pieces.map(({ geometry, color, at, rotation, scale }) => {
    transform.position.set(...(at ?? [0, 0, 0]))
    transform.rotation.set(...(rotation ?? [0, 0, 0]))
    transform.scale.set(...(scale ?? [1, 1, 1]))
    transform.updateMatrix()
    geometry.applyMatrix4(transform.matrix)
    const count = geometry.attributes.position.count
    const colors = new Float32Array(count * 3)
    tint.set(color)
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i))
    return geometry
  })
  const result = mergeGeometries(geometry)
  for (const part of geometry) part.dispose()
  return result
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

/** Colored voussoirs as one geometry. Gaps and chamfers catch the raking light. */
export function buildArch(radius: number, width: number, depth: number) {
  const stones: THREE.BufferGeometry[] = []
  const divisions = 17
  const brush = new THREE.Color()
  for (let index = 0; index < divisions; index++) {
    const start = index * Math.PI / divisions + .008
    const end = (index + 1) * Math.PI / divisions - .008
    const outer = radius + width * (index === 8 ? 1.12 : 1)
    const path = new THREE.Shape()
    path.moveTo(radius * Math.cos(start), radius * Math.sin(start))
    path.lineTo(outer * Math.cos(start), outer * Math.sin(start))
    path.absarc(0, 0, outer, start, end, false)
    path.lineTo(radius * Math.cos(end), radius * Math.sin(end))
    path.absarc(0, 0, radius, end, start, true)
    path.closePath()
    const stone = new THREE.ExtrudeGeometry(path, {
      depth,
      bevelEnabled: true,
      bevelSize: .035,
      bevelThickness: .025,
      bevelSegments: 1,
      curveSegments: 3,
    })
    stone.translate(0, 0, -depth * .5)
    const shade = .64 + (index * 11 % 13) * .024
    brush.setRGB(shade, shade * .94, shade * .86)
    const colors = new Float32Array(stone.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) brush.toArray(colors, i)
    stone.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    stones.push(stone)
  }
  const arch = mergeGeometries(stones)
  for (const stone of stones) stone.dispose()
  return arch
}

export function makeGrain(seed: number) {
  const random = seeded(seed)
  const size = 128
  const rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const stratification = Math.sin(y * .24 + Math.cos(x * .07) * .55) * 6
      const speckle = random() < .016 ? -27 : 0
      const grain = 181 + stratification + random() * 35 + speckle
      const pixel = (y * size + x) * 4
      rgba[pixel] = rgba[pixel + 1] = rgba[pixel + 2] = grain
      rgba[pixel + 3] = 255
    }
  }
  const texture = new THREE.DataTexture(rgba, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function floorBlocks(width: number, rows: number, palette: readonly string[], exclusions?: (x: number, z: number) => boolean) {
  const random = seeded(548)
  const pieces: Block[] = []
  const columns = Math.floor(width / 1.12)
  for (let row = 0; row < rows; row++) {
    const z = 8 - row * .98
    for (let col = 0; col < columns; col++) {
      const x = (col - (columns - 1) * .5) * 1.12 + (row % 2 ? .55 : 0)
      if (exclusions?.(x, z)) continue
      pieces.push({
        at: [x, -.07 + random() * .056, z],
        size: [1.08 - .042 * random(), .17, .938 - .035 * random()],
        tint: palette[Math.floor(random() * palette.length)],
        angle: (random() - .5) * .015,
      })
    }
  }
  return pieces
}

export function wallBands(side: number, colX: number, z: number, base: string, trim: string): Block[] {
  return [
    { at: [side * colX, .14, z], size: [1.42, .28, 1.28], tint: trim },
    { at: [side * colX, .39, z], size: [1.17, .22, 1.03], tint: base },
    { at: [side * colX, 1.94, z], size: [.90, 2.94, .87], tint: base },
    { at: [side * colX, 3.38, z], size: [1.06, .18, 1.03], tint: trim },
    { at: [side * colX, 3.55, z], size: [1.26, .19, 1.17], tint: base },
  ]
}
