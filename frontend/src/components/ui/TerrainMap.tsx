import { useId } from 'react'
import { duneHeight } from '../../lib/dunes'

function contour(level: number) {
  const segments: string[] = []
  for (let z = -38; z < 38; z += 2) {
    for (let x = -52; x < 52; x += 2) {
      const corners = [[x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2]]
      const heights = corners.map(([px, pz]) => duneHeight(px, pz))
      const crossings: string[] = []
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4
        if ((heights[i] < level) === (heights[next] < level)) continue
        const t = (level - heights[i]) / (heights[next] - heights[i])
        crossings.push(corners[i].map((v, axis) => (v + (corners[next][axis] - v) * t).toFixed(2)).join(' '))
      }
      for (let i = 1; i < crossings.length; i += 2) segments.push('M' + crossings[i - 1] + 'L' + crossings[i])
    }
  }
  return segments.join('')
}

const contours = [-2.8, -2.2, -1.6, -1, -.55, -.18, .18, .55, 1, 1.6, 2.2, 2.8].map(contour)

export function TerrainMap({ journey = false }: { journey?: boolean }) {
  const grid = useId()
  return <svg viewBox="-52 -38 104 76" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id={grid} width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#8fa59d" strokeWidth=".09" opacity=".35" /></pattern></defs>
    <rect x="-52" y="-38" width="104" height="76" fill={'url(#' + grid + ')'} />
    <g fill="none" stroke="#a5ba94" strokeWidth=".17" opacity=".57">{contours.map((d, i) => <path key={i} d={d} />)}</g>
    <g fill="none" stroke="#dfc28a"><circle r="12.7" strokeWidth=".17" /><circle r="11.7" strokeWidth=".3" strokeDasharray=".18 1.2" /><circle r="2.5" strokeWidth=".3" /></g>
    <path d={journey ? 'M0 22Q-28 20 -29 -19Q-16 -31 -3 -21Q21 -32 26 -17Q39 -7 30 9Q13 29 0 22' : 'M0 22 Q-17 19 -19 6 T-29 -19 Q-8 -27 13 -9 T30 9'} fill="none" stroke="#f7daa7" strokeWidth=".4" strokeDasharray="1.3 1.1" />
  </svg>
}
