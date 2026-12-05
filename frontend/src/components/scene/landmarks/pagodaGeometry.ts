import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A intensidade HDR mantém as janelas acesas visíveis na neblina e ativa o bloom.
export const WINDOW_GLOW = new THREE.Color(2.1, 1.2, 0.45)

export function mergeLandmarkParts(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts)!
  for (const part of parts) part.dispose()
  return geometry
}

/** Four curved slopes, each with swept eaves and an upturned corner. */
export function makeRoofSlope(width: number, height: number, divisions = 12) {
  const vertices: number[] = [], uv: number[] = [], indices: number[] = []
  for (let face = 0; face < 4; face++) {
    const angle = face * Math.PI / 2
    const cos = Math.cos(angle), sin = Math.sin(angle)
    for (let row = 0; row <= divisions; row++) {
      const t = row / divisions
      const half = width * (.1 + .57 * t)
      const y = height * (1 - Math.pow(t, .55)) + Math.pow(t, 10) * height * .18
      for (let col = 0; col <= divisions; col++) {
        const u = col / divisions * 2 - 1
        const x = u * half, z = half
        vertices.push(x * cos + z * sin, y + Math.pow(Math.abs(u), 7) * t * height * .14, z * cos - x * sin)
        uv.push(col / divisions * 4, t * 3)
        if (row < divisions && col < divisions) {
          const a = face * (divisions + 1) ** 2 + row * (divisions + 1) + col
          indices.push(a, a + divisions + 1, a + 1, a + 1, a + divisions + 1, a + divisions + 2)
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
