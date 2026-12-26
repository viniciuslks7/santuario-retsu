import { CylinderGeometry, PlaneGeometry, TorusGeometry } from 'three'
import type { Parts, Point } from '../paintedParts'

export const ink = '#203338', red = '#a44029', wood = '#633224', gold = '#ffcb70'
export const sides = [-1, 1]
const turn = Math.PI * 2

// Paint fine inlays as quads. All solid joinery shares a batch, the paper light
// uses a second one so it stays legible at dusk without extra point lights.
export function inlay(frame: Parts, color: string, at: Point, w: number, h: number, angle = 0) {
  frame.add(new PlaneGeometry(w, h), color, at, [0, 0, angle])
}

export function seal(frame: Parts, [x, y, z]: Point, radius: number) {
  frame.add(new TorusGeometry(radius, radius * .09, 4, 20), gold, [x, y, z])
  for (let i = 0; i < 4; i++) {
    const a = turn * i / 4
    inlay(frame, gold, [x + Math.cos(a) * radius * .56, y + Math.sin(a) * radius * .56, z],
      radius * .34, radius * .34, Math.PI / 4)
  }
  inlay(frame, '#fff1be', [x, y, z], radius * .38, radius * .38, Math.PI / 4)
}

// Ribbing, red ends and the wash of light on washi are baked into the vertices.
export function chochin(frame: Parts, light: Parts, [x, y, z]: Point, ceiling: number, wide: boolean) {
  const height = wide ? .48 : .55
  const radius = wide ? .38 : .27
  const edge = radius * .69
  frame.limb(ink, [x, y + height, z], [x, ceiling, z], .026, .026)
  for (const sign of sides) {
    const end = y + height * sign
    frame.limb(ink, [x, end - .065, z], [x, end + .065, z], edge, edge)
    frame.limb(gold, [x, end - .012, z], [x, end + .012, z], edge + .008, edge + .008)
  }
  frame.limb(gold, [x, y - height, z], [x, y - height - .15, z], .055, .035)
  frame.limb(red, [x, y - height - .15, z], [x, y - height - .46, z], .036, .085)
  light.surface(wide ? '#ffad58' : '#ffe5a0', 12, 20, true, (u, v) => {
    const r = radius * (.61 + .39 * Math.sin(Math.PI * v) ** .62)
    return [x + Math.sin(u * turn) * r, y + height * (2 * v - 1), z + Math.cos(u * turn) * r]
  }, (u, v) => (.38 + .95 * Math.sin(Math.PI * v)) * (Math.round(v * 20) % 2 ? .77 : 1)
    * (Math.round(u * 12) % 3 ? 1 : .83))
}

// A stone tōrō is part of the same two batches as the building. Keep the
// footprint and height of the walkable-terrain lantern, including its scale.
export function toro(frame: Parts, light: Parts, x: number, z: number, s = 1) {
  const stone = '#736555'
  const course = (y: number, bottom: number, top: number, h: number, color: string, facets = 8) =>
    frame.add(new CylinderGeometry(top*s, bottom*s, h*s, facets), color, [x, y*s, z], [0, Math.PI/facets, 0])
  frame.block(stone, [x, .1*s, z], [.88*s, .2*s, .88*s])
  course(.27, .48, .38, .15, ink)
  course(.66, .28, .185, .68, stone)
  course(.98, .225, .23, .07, gold)
  course(1.1, .25, .49, .18, ink, 4)
  course(1.22, .515, .515, .09, stone, 4)
  light.block('#ffcf70', [x, 1.49*s, z], [.47*s, .46*s, .47*s])
  for (const a of sides) {
    for (const b of sides) frame.block(ink, [x + a*.24*s, 1.5*s, z + b*.24*s], [.072*s, .54*s, .072*s])
    frame.block(wood, [x, 1.51*s, z + a*.246*s], [.51*s, .032*s, .02*s])
    frame.block(wood, [x + a*.246*s, 1.51*s, z], [.02*s, .032*s, .51*s])
  }
  course(1.73, .49, .52, .075, stone, 4)
  course(1.8, .64, .56, .07, ink, 4)
  course(1.88, .57, .34, .11, '#3a5350', 4)
  course(2, .35, .155, .15, ink, 4)
  course(2.12, .125, .155, .1, gold)
  course(2.22, .156, .015, .145, '#c18848')
}
