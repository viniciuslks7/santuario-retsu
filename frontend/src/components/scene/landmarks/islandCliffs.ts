import { DodecahedronGeometry, OctahedronGeometry } from 'three'
import { Parts, type Point } from '../paintedParts'

const basalt = ['#655449', '#3c4548', '#745c4c', '#485453', '#52403e', '#54555a']

// Three staggered shelves of fractured basalt. The tips remain inside the
// original depth of the island, above the passage to the library.
function escarpment(stone: Parts, lights: Parts) {
  const layers = [
    [27, 14.7, 11.8, -.65, 7.9, 2.2],
    [21, 11.1, 8.6, -6.2, 6.3, 1.95],
    [16, 6.8, 5.2, -11.5, 4.9, 1.65],
  ]
  layers.forEach(([count, rx, rz, y, drop, width], layer) => {
    for (let i = 0; i < count; i++) {
      const a = (i + layer * .53) * Math.PI * 2 / count
      const seed = i * 17.02 + layer * 3.97
      const depth = drop * (.87 + .32 * Math.sin(seed))
      const radius = width * (.95 + .21 * Math.sin(seed * 3))
      const x = Math.cos(a) * rx, z = Math.sin(a) * rz
      const lean = .13 + .12 * Math.cos(seed)
      const silhouette = [.01, .58, .78, 1, .87]
      const height = [1, .8, .72, .16, -.10]
      const seam = (u: number, v: number): Point => {
        const j = Math.round(v * 4)
        const angle = u * 2 * Math.PI + seed + j * .055
        const r = radius * silhouette[j]
        const scale = 1 - lean * height[j]
        return [
          x * scale + Math.cos(angle) * r,
          y - depth * height[j] + .36 * Math.sin(angle * 2 + seed),
          z * scale + Math.sin(angle) * r,
        ]
      }
      stone.surface(basalt[(i * 5 + layer) % basalt.length], 6, 4, true, seam,
        (u, v) => .6 + .37 * v + .21 * Math.cos(u * 2 * Math.PI + seed))
      if ((i + layer * 3) % 5 === 0) {
        const [tx, ty, tz] = seam(0, 0)
        lights.add(new OctahedronGeometry(.29).scale(1, 3.4, 1), '#8bbeb2', [tx, ty + .2, tz])
      }
    }
  })
  // Loose stones follow the island's existing slow drift.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = 11.4 + (i % 4) * 2.65
    const size = .24 + (i % 3) * .27
    stone.add(new DodecahedronGeometry(size).scale(1, 1.32, .92), basalt[i % basalt.length],
      [Math.cos(a) * r, -7.6 - 5.2 * Math.sin(i * 16), Math.sin(a) * r], [0, a, .37])
  }
}

export function islandCliffs() {
  const stone = new Parts(), lights = new Parts()
  escarpment(stone, lights)
  stone.block('#51483d', [0, 1, 0], [30, 4, 24])
  for (const z of [-12, 12]) {
    for (let i = -6; i <= 6; i++) {
      const x = i * 2.27
      stone.block(i % 2 ? '#404445' : '#524c47', [x, 1.13, z], [2.19, 2.91, .54])
      if (i % 3 !== 0) continue
      stone.block('#283439', [x, .63, z * 1.025], [1.16, 4.1, .64])
      const face = z * 1.055
      lights.block('#e4af61', [x, 1, face], [.66, .66, .09], [0, 0, Math.PI / 4])
      stone.block('#1b3034', [x, 1, face * 1.005], [.49, .49, .1], [0, 0, Math.PI / 4])
      lights.block('#93ded0', [x, 1, face * 1.011], [.23, .23, .09], [0, 0, Math.PI / 4])
    }
  }
  for (const [y, w, h, tint] of [[2.66, .1, .45, '#242f31'], [-.44, .36, .56, '#263635'],
    [-.87, .19, .22, '#a67a46']] as const) {
    stone.block(tint, [0, y, 0], [30.8 + w, h, 24.8 + w])
  }
  return { foundation: stone.merge(), inlays: lights.merge() }
}
