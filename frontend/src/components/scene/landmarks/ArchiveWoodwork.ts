import type { Parts } from '../paintedParts'
import { chochin, gold, ink, inlay, red, seal, sides, toro, wood } from './joinery'

const binding = ['#46877a', '#b6503b', '#916345', '#37546c', '#e6b366', '#8a3840', '#b09569']
const paper = '#e7d4a2'

function shelves(frame: Parts, compact: boolean) {
  frame.block(wood, [0, .71, -1.95], [6.7, .52, .87])
  for (const y of [1, 2, 3, 4]) {
    frame.block('#844a30', [0, y, -1.95], [6.8, .12, .9])
    inlay(frame, '#f8b058', [0, y + .03, -1.496], 6.76, .022)
  }
  for (const x of [-3.35, 0, 3.35]) {
    frame.block(wood, [x, 2.39, -1.95], [.12, 3.88, .94])
    frame.block('#b8804c', [x, 4.23, -1.95], [.21, .08, .99])
  }
  // Six asymmetric rows of stitched books, with bundles of loose pages
  // stacked flat between them. The placement is deterministic at both LODs.
  for (let row = 0; row < 6; row++) {
    const start = -3.27 + row % 2 * 3.35, y = 1.06 + Math.floor(row / 2)
    const pile = row % 3
    let x = start
    for (let j = 0; j < 10; j++) {
      if (j === pile * 4) {
        for (let k = 0; k < 3 + row % 2; k++) {
          const offset = x + .36 + .048 * Math.sin(k * 3 + row)
          frame.block(binding[(row + k) % binding.length], [offset, y + k * .145 + .072, -1.88], [.64, .145, .59])
          inlay(frame, '#dcc58e', [offset, y + k * .145 + .072, -1.58], .59, .083)
        }
        x += .78
      }
      const n = row * 17 + j * 3
      const w = .17 + (n % 4) * .034, h = .55 + n % 5 * .065
      const z = -1.54 - (n % 3) * .033
      const center = x + w / 2
      frame.block(binding[n % binding.length], [center, y + h / 2, z - .265], [w, h, .53])
      if (n % 7 < 3) {
        inlay(frame, gold, [center, y + h - .12, z + .005], w * .84, .027)
        inlay(frame, paper, [center, y + h - .23, z + .005], w * .38, w * .38, Math.PI / 4)
      } else if (n % 4 !== 0) {
        inlay(frame, paper, [center, y + h - .19, z + .005], w * .51, .24)
        if (!compact) {
          inlay(frame, ink, [center, y + h - .155, z + .009], w * .29, .025)
          inlay(frame, red, [center, y + h - .235, z + .009], .05, .05, Math.PI / 4)
        }
      }
      inlay(frame, gold, [center, y + .105, z + .005], w * .95, .032)
      x += w + .009
    }
  }
}

// Continue the sweep of the existing roof mesh. Match its samples exactly
// so a lower quality tier cannot open a crack along the curved perimeter.
function roof(frame: Parts, compact: boolean) {
  const divisions = compact ? 6 : 12
  const edgeY = (t: number) => 5.05 + 2.15 * (.18 + .14 * Math.abs(t) ** 7)
  frame.block('#45281f', [0, 5.16, 0], [8.5, .21, 8.5])
  for (let face = 0; face < 4; face++) {
    const a = Math.PI * face / 2
    // From ground level the underside is visible up to the curved outer lip.
    frame.surface(wood, divisions, 2, false, (u, v) => {
      const t = 2 * u - 1, z = 4.24 + v * (7.7 * .67 - 4.24), x = t * z
      const y = 5.09 + v * v * (edgeY(t) - .17 - 5.09)
      return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]
    }, (_, v) => .58 + .42 * v)
    for (const [depth, height, color] of [[.17, .145, ink], [.057, .065, '#f7b960']] as const) {
      frame.surface(color, divisions, 1, false, (u, v) => {
        const t = 2 * u - 1
        const z = 7.7 * .67 + (color === ink ? 0 : .012), x = t * z
        const y = edgeY(t)
        return [x * Math.cos(a) + z * Math.sin(a), y - depth + v * height, z * Math.cos(a) - x * Math.sin(a)]
      })
    }
  }
  for (const z of [-2.5, 2.5]) {
    for (const x of [-3.6, 0, 3.6]) {
      frame.block('#91452c', [x, 2.78, z], [.29, 4.72, .29])
      frame.block(ink, [x, .72, z], [.37, .54, .37])
      frame.block(gold, [x, .93, z], [.39, .06, .39])
      frame.block(ink, [x, 4.42, z], [.37, .32, .37])
      frame.block(gold, [x, 4.31, z], [.39, .045, .39])
      frame.block(wood, [x, 4.86, z], [.9, .38, 1.58])
      frame.block(red, [x, 5.01, z], [1.2, .16, 2.24])
      for (const sign of sides) {
        frame.block('#a85633', [x + sign * .37, 4.54, z], [.88, .16, .23], [0, 0, sign * .65])
      }
      if (z > 0) {
        inlay(frame, ink, [x, 4.81, z + .798], .68, .23)
        inlay(frame, gold, [x, 4.81, z + .81], .13, .13, Math.PI / 4)
      }
    }
    frame.block(red, [0, 4.8, z], [8.45, .34, .42])
    frame.block('#d09b57', [0, 4.69, z], [8.48, .046, .435])
  }
  for (let i = -7; i <= 7; i++) {
    frame.block(wood, [i * .5, 5.074, 0], [.15, .14, 8.5])
    inlay(frame, '#dab374', [i * .5, 5.074, 4.26], .13, .12)
  }
}

function desk(frame: Parts) {
  // A reading mat, open ledger, seal and brush cup around the original scroll.
  frame.block('#355654', [0, .459, .94], [4.2, .015, 2.23])
  for (const sign of sides) {
    frame.block(gold, [sign * 1.99, .47, .94], [.034, .01, 2.23])
    frame.block(gold, [sign * 1.16, 1.32, 1.46], [.14, .14, .04])
    inlay(frame, gold, [sign * 1.64, 1.15, 1.709], .14, .14, Math.PI / 4)
  }
  for (let i = 0; i < 13; i++) {
    const length = .38 + .36 * Math.abs(Math.cos(i * 4))
    frame.block(ink, [.94 - i * .14, 1.27, .53 + length / 2], [.024, .006, length])
  }
  frame.block('#ad241a', [-.92, 1.27, 1.2], [.145, .006, .145])
  frame.limb('#398175', [1.48, 1.24, .49], [1.48, 1.58, .49], .13, .16)
  frame.limb(gold, [1.48, 1.53, .49], [1.48, 1.56, .49], .166, .166)
  for (const i of [-1, 0, 1]) {
    const x = 1.48 + i * .19, y = 1.97 - i * .075
    frame.limb('#d4a265', [1.48, 1.31, .49], [x, y, .49], .018, .021)
    frame.limb(ink, [x, y, .49], [x + i * .03, y + .12, .49], .032, .004)
  }
}

export function buildArchive(frame: Parts, lamps: Parts, compact: boolean) {
  roof(frame, compact)
  shelves(frame, compact)
  if (!compact) desk(frame)
  for (const sign of sides) {
    toro(frame, lamps, sign * 4.7, 2.1)
    const x = sign * 3.58
    // Stitched banners frame the entrance without masking the interactive book.
    frame.block(ink, [x, 3.45, 2.78], [.66, 2.32, .074])
    frame.block('#dfb268', [x, 4.5, 2.78], [.83, .064, .12])
    for (const edge of sides) inlay(frame, '#c8954c', [x + edge * .268, 3.45, 2.825], .021, 2.25)
    seal(frame, [x, 3.89, 2.83], .19)
    for (const y of [2.57, 2.78, 2.99]) inlay(frame, gold, [x, y, 2.83], .097, .097, Math.PI / 4)
    inlay(frame, gold, [x, 2.39, 2.83], .56, .04)
    chochin(frame, lamps, [sign * 2.49, 3.76, 2.56], 4.8, false)
  }
}
