import * as THREE from 'three'
import { assembleParts } from '../investigation/roomGeometry'

type Parts = Parameters<typeof assembleParts>[0][number][]

function wedge(arch: THREE.Curve<THREE.Vector3>, from: number, to: number, span: number, thickness: number, side: THREE.Vector3) {
  const outline = [[-.36, -.50], [.36, -.50], [.5, -.35], [.5, .32], [.35, .5], [-.35, .5], [-.5, .32], [-.5, -.35]]
  const positions: number[] = [], uvs: number[] = []
  const ends = [from, to].map(t => {
    const centre = arch.getPointAt(t), up = arch.getTangentAt(t).cross(side).normalize()
    return outline.map(([x, y]) => centre.clone().addScaledVector(side, x * span).addScaledVector(up, y * thickness))
  })
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    for (const v of [a, b, c]) positions.push(v.x, v.y, v.z)
    uvs.push(0, 0, 1, 0, 1, 1)
  }
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8
    face(ends[0][i], ends[1][i], ends[1][n]); face(ends[0][i], ends[1][n], ends[0][n])
  }
  for (let i = 1; i < 7; i++) {
    face(ends[0][0], ends[0][i], ends[0][i + 1])
    face(ends[1][0], ends[1][i + 1], ends[1][i])
  }
  const block = new THREE.BufferGeometry()
  block.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  block.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  block.computeVertexNormals()
  return block
}

export function vaultRibs(wellZ: number) {
  const ribs: Parts = []
  const point = (angle: number, r: number, y: number) => new THREE.Vector3(Math.sin(angle) * r, y, wellZ + Math.cos(angle) * r)
  const palette = ['#71867f', '#667a74', '#88968b', '#73827c', '#687d75']
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * Math.PI / 4
    const anchors = [[5.95, 2.43], [5.91, 3.6], [5.58, 4.79], [4.65, 5.91], [3.17, 6.70], [1.57, 7.09]]
    const arch = new THREE.CatmullRomCurve3(anchors.map(([r, y]) => point(a, r, y)))
    const side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a))
    const stones = 17
    for (let j = 0; j < stones; j++) {
      const span = .59 - .22 * j / stones
      ribs.push({ geometry: wedge(arch, (j + .017) / stones, (j + .983) / stones, span, span * .68, side), color: palette[(j + i * 3) % 5] })
      if (j % 4 === 1) ribs.push({ geometry: wedge(arch, (j + .14) / stones, (j + .26) / stones, span * 1.018, span * .71, side), color: '#b49d6c' })
    }
    // A secondary rib springs off each pier and terminates against the oculus collar.
    const branch = new THREE.CatmullRomCurve3([
      point(a, 5.87, 3.61), point(a - .12, 5.08, 4.98), point(a - .28, 4.01, 5.97),
      point(a - .39, 3.12, 6.53), point(a - .46, 1.58, 7.09),
    ])
    for (let j = 0; j < 13; j++) ribs.push({
      geometry: wedge(branch, (j + .02) / 13, (j + .98) / 13, .145, .12, side), color: palette[(j + 1) % 5],
    })
  }
  return assembleParts(ribs)
}

export function vaultCeiling(wellZ: number) {
  // Wedge-shaped coffers close the vault between the ribs. A real hole remains at the crown.
  const profiles = [[1.48, 7.14], [1.96, 7.26], [2.84, 7.19], [4.15, 6.99], [5.54, 6.55], [7.16, 6.18]]
  const pos: number[] = [], shades: number[] = []
  const color = new THREE.Color()
  const palette = ['#50675e', '#53675d', '#495e58', '#5c7064', '#52665c']
  const point = (a: number, r: number, y: number) => new THREE.Vector3(Math.sin(a) * r, y, wellZ + Math.cos(a) * r)
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, tint: string) {
    color.set(tint)
    for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); shades.push(color.r, color.g, color.b) }
  }
  for (let course = 0; course < profiles.length - 1; course++) {
    const divisions = 48
    const [ra, ya] = profiles[course], [rb, yb] = profiles[course + 1]
    for (let i = 0; i < divisions; i++) {
      const a = Math.PI * 2 * i / divisions, b = Math.PI * 2 * (i + 1) / divisions
      const pa = point(a, ra, ya), pb = point(b, ra, ya), pc = point(b, rb, yb), pd = point(a, rb, yb)
      const tint = palette[(Math.floor(i / (6 - course)) * 3 + course) % palette.length]
      face(pa, pd, pb, tint); face(pb, pd, pc, tint)
    }
  }
  const dome = new THREE.BufferGeometry()
  dome.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  dome.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
  dome.computeVertexNormals()
  return dome
}
