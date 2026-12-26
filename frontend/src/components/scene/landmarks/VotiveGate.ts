import { TubeGeometry, CatmullRomCurve3, Vector3 } from 'three'
import type { Parts, Point } from '../paintedParts'
import { chochin, gold, ink, inlay, red, seal, sides, toro, wood } from './joinery'

// Each course follows the same upturn. Using world x keeps all four joints
// closed even where the uppermost capping projects beyond the lower beam.
const rise = (x: number) => .015 * x * x + .24 * (x / 6) ** 8
function lintel(frame: Parts, color: string, y: number, h: number, half: number, depth: number) {
  for (const sign of sides) {
    frame.surface(color, 24, 1, false, (u, v) => {
      const x = (2 * u - 1) * half * sign
      return [x, y + h * v + rise(x), sign * depth]
    }, (_, v) => 1.18 - v * .36)
    frame.surface(color, 24, 1, false, (u, v) => {
      const x = (2 * u - 1) * half
      return [x, y + (sign + 1) * h / 2 + rise(x), (1 - 2 * v) * sign * depth]
    })
    frame.block('#bd8342', [half * sign, y + h / 2 + rise(half), 0], [.064, h + .026, depth * 2 + .036])
  }
}

function post(frame: Parts, sign: number, compact: boolean) {
  const axis = (y: number): Point => [sign * (3.7 - .035 * y), y, 0]
  frame.limb('#4e4c44', axis(-.15), axis(.22), .93, .89)
  frame.limb(ink, axis(.22), axis(.7), .82, .68)
  frame.limb('#887459', axis(.7), axis(.79), .72, .72)
  frame.surface('#c04a2c', compact ? 18 : 36, 5, true, (u, v) => {
    const r = .49 - .12 * v
    const [x, y] = axis(.78 + 7.31 * v)
    return [x + r * Math.sin(u * Math.PI * 2), y, r * Math.cos(u * Math.PI * 2)]
  }, (u, v) => .93 + .14 * Math.cos(50 * u + v * 2) + .06 * Math.sin(113 * u - v))
  for (const [y, height, radius] of [[1.1, .66, .53], [6.49, .48, .49], [7.73, .36, .49]]) {
    frame.limb(ink, axis(y - height / 2), axis(y + height / 2), radius, radius)
    for (const side of sides) {
      const band = y + side * (height / 2 - .048)
      frame.limb(gold, axis(band - .022), axis(band + .022), radius + .012, radius + .012)
    }
    const [x] = axis(y)
    for (const side of sides) inlay(frame, gold, [x, y, side * (radius + .004)], .146, .146, Math.PI / 4)
  }
  const x = axis(7.6)[0]
  frame.block(wood, [x, 7.68, 0], [1.28, .2, .91])
  frame.block(red, [x, 7.82, 0], [1.72, .13, 1.04])
  frame.block(gold, [x, 7.565, 0], [1.15, .039, .84])
  for (const offset of sides) {
    frame.block(red, [x + offset * .6, 7.42, 0], [.9, .16, .4], [0, 0, offset * .7])
    frame.block('#9e532c', [sign * 4.48, 6.54, offset * .28], [.26, .4, .06])
    inlay(frame, gold, [sign * 4.48, 6.54, offset * .32], .14, .14, Math.PI / 4)
  }
}

// Keep the bottom of the braid on the eye of the playable bell in EchoRelics.
const sag = (x: number) => 5.65 + .65 * (x / 3.52) ** 2
function shimenawa(frame: Parts, compact: boolean) {
  for (const side of sides) {
    frame.limb('#9f6233', [side * 3.52, 6.3, .32], [side * 3.52, 6.3, .59], .15, .13)
    frame.limb(gold, [side * 3.52, 6.3, .59], [side * 3.52, 6.3, .65], .087, .069)
    const points = Array.from({ length: 113 }, (_, i) => {
      const x = 3.52 * (i / 56 - 1), a = i * Math.PI / 3.5
      return new Vector3(x, sag(x) + side * Math.sin(a) * .041, .55 + side * Math.cos(a) * .041)
    })
    frame.add(new TubeGeometry(new CatmullRomCurve3(points), compact ? 80 : 128, .061, 5),
      side < 0 ? '#c18845' : '#ffe3a0')
    for (const distance of [.92, 1.93, 2.98]) {
      const x = side * distance
      const y = sag(x)
      const length = distance === 1.93 ? .98 : .74
      const fold = [0, -.07, .1, -.06, .11, .03]
      frame.surface('#fff0c3', 1, 5, false, (u, v) => {
        const i = Math.round(v * 5)
        return [x + side * fold[i] + (.5 - u) * .19, y - v * length, .61 + (i % 2) * .09]
      }, (_, v) => Math.round(v * 5) % 2 ? 1.32 : .78)
      frame.block('#ab2e22', [x, y, .55], [.15, .225, .21])
      inlay(frame, gold, [x, y, .663], .084, .084, Math.PI / 4)
    }
  }
}

export function buildVotiveGate(frame: Parts, paper: Parts, compact: boolean) {
  lintel(frame, red, 7.71, .31, 5.38, .36)
  lintel(frame, gold, 8.02, .07, 5.67, .44)
  lintel(frame, ink, 8.09, .38, 5.86, .56)
  lintel(frame, '#54807b', 8.47, .12, 6.03, .62)
  frame.block('#a03b20', [0, 6.54, 0], [9.38, .4, .52])
  frame.block(wood, [0, 6.76, 0], [9.56, .11, .6])
  frame.block('#e8ad59', [0, 6.37, 0], [9.36, .05, .555])
  frame.block(ink, [0, 7.21, 0], [1.04, 1.52, .78])
  for (const sign of sides) {
    toro(frame, paper, sign * 5.45, 1, 1.1)
    post(frame, sign, compact)
    frame.block(gold, [0, 7.21 + .717 * sign, 0], [1.2, .095, .88])
    frame.block('#c68b47', [.474 * sign, 7.21, 0], [.054, 1.46, .81])
    seal(frame, [0, 7.21, .407 * sign], .345)
    for (const side of sides) inlay(frame, gold, [0, 7.21 + .53 * side, .409 * sign], .116, .116, Math.PI / 4)
    chochin(frame, paper, [4.69 * sign, 5.5, 0], 6.46, true)
  }
  shimenawa(frame, compact)
}
