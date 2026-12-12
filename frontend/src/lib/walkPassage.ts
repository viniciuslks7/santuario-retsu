import { canCrossSand } from './walkableTerrain'
import { MAP_POSITIONS, type MapSite } from './mapPosition'
import { TRAIL_MARKS, trailRoute, type TrailPoint } from '../data/trails'

export const GARDEN_DISH: TrailPoint = [24.3, 14.8]
// End on walkable ground, facing the interaction rather than its solid centre.
const approaches: Record<MapSite, TrailPoint> = {
  gate: MAP_POSITIONS.gate, oasis: TRAIL_MARKS.oasis.position, archive: [-27.5, -14.5],
  dune: [25, -14], observatory: [-3, -15.9], fortress: [36, -33.9],
}
export const GARDEN_BEND = trailRoute('gate', 'oasis')[1]
const distance = (a: TrailPoint, b: TrailPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const clear = (a: TrailPoint, b: TrailPoint) => canCrossSand(a[0], a[1], b[0], b[1])
const directions = [[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2]]

interface Step { at: TrailPoint; travel: number; estimate: number; previous?: Step }

// Search only on a blocked sightline. Every edge and shortcut uses the walking collision rules.
function detour(start: TrailPoint, end: TrailPoint): TrailPoint[] {
  if (clear(start, end)) return [end]
  const queue: Step[] = [{ at: start, travel: 0, estimate: distance(start, end) }]
  const best = new Map<string, number>([[start.join(','), 0]])
  while (queue.length) {
    queue.sort((a,b) => b.estimate - a.estimate)
    const step = queue.pop()!
    if (step.travel > best.get(step.at.join(','))!) continue
    if (clear(step.at, end)) {
      const path: TrailPoint[] = [end]
      for (let s: Step | undefined = step; s?.previous; s = s.previous) path.unshift(s.at)
      const turns: TrailPoint[] = []
      let previous = start
      for (let i = 0; i < path.length; i++) {
        while (i + 1 < path.length && clear(previous, path[i + 1])) i++
        previous = path[i]
        turns.push(previous)
      }
      return turns
    }
    for (const [dx,dz] of directions) {
      // Offset the lattice from the start, including when the walker stands beside a wall.
      const at: TrailPoint = [start[0] + Math.round(step.at[0] - start[0]) + dx, start[1] + Math.round(step.at[1] - start[1]) + dz]
      const travel = step.travel + Math.hypot(dx,dz)
      const key = at.join(',')
      if (travel >= (best.get(key) ?? Infinity) || !clear(step.at, at)) continue
      best.set(key, travel)
      queue.push({ at, travel, estimate: travel + distance(at,end), previous: step })
    }
  }
  return []
}

export function walkPassage(start: TrailPoint, site: MapSite) {
  const points: TrailPoint[] = []
  if (site === 'oasis' && start[0] < GARDEN_BEND[0] - 1 && distance(start, MAP_POSITIONS.gate) < 12) points.push(GARDEN_BEND)
  points.push(approaches[site])
  const turns: TrailPoint[] = []
  let last = start
  for (const next of points) {
    const part = detour(last,next)
    if (!part.length) return []
    turns.push(...part)
    last = next
  }
  return turns
}

export function passageGuide() {
  let turns: TrailPoint[] = []
  let lastSite: string | null = null
  let checked: TrailPoint = [Infinity,Infinity]
  return (x: number, z: number, site: MapSite) => {
    const at: TrailPoint = [x,z]
    while (turns.length > 1 && distance(at,turns[0]) < 1.15 && clear(at,turns[1])) turns.shift()
    if (site !== lastSite || distance(at, checked) > .75) {
      if (site !== lastSite || !turns.length || !clear(at,turns[0]) || distance(at,checked) > 5) turns = walkPassage(at,site)
      lastSite = site
      checked = at
    }
    if (!turns.length) return null
    let meters = distance(at,turns[0])
    for (let i=1;i<turns.length;i++) meters += distance(turns[i-1],turns[i])
    const aim = turns.length === 1 && meters < 1 ? (site === 'oasis' ? GARDEN_DISH : MAP_POSITIONS[site]) : turns[0]
    return { aim, meters }
  }
}
