import { CanvasTexture, SRGBColorSpace } from 'three'
import { seeded } from '../investigation/roomGeometry'

type Brush = CanvasRenderingContext2D
type XY = [number, number]

function print(width: number, height: number, paint: (c: Brush) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  paint(context)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

function path(c: Brush, points: XY[], close = true) {
  c.beginPath()
  points.forEach(([x, y], i) => i === 0 ? c.moveTo(x, y) : c.lineTo(x, y))
  if (close) c.closePath()
}

function disk(c: Brush, x: number, y: number, radius: number, fill: string) {
  c.beginPath()
  c.arc(x, y, radius, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}

function fiber(c: Brush, w: number, h: number, density: number, seed: number) {
  const rand = seeded(seed)
  for (let i = 0; i < density; i++) {
    const x = rand() * w, y = rand() * h
    c.fillStyle = i % 3 ? 'rgba(38,26,27,.10)' : 'rgba(252,232,182,.23)'
    c.fillRect(x, y, .5 + rand() * 4.1, .5 + rand() * 1.7)
  }
}

function clanMark(c: Brush, x: number, y: number, radius: number, tint: string) {
  c.save()
  c.translate(x, y)
  c.scale(radius / 100, radius / 100)
  c.strokeStyle = c.fillStyle = tint
  c.lineWidth = 3.2
  for (const r of [80, 95]) {
    c.beginPath()
    c.arc(0, 0, r, 0, 2 * Math.PI)
    c.stroke()
  }
  for (let i = 0; i < 3; i++) {
    c.rotate(2 * Math.PI / 3)
    c.beginPath()
    c.moveTo(0, -68)
    c.quadraticCurveTo(44, -41, 24, -12)
    c.quadraticCurveTo(8, 4, -7, 4)
    c.quadraticCurveTo(12, -13, 0, -43)
    c.quadraticCurveTo(-3, -10, -24, -7)
    c.quadraticCurveTo(-37, -37, 0, -68)
    c.fill()
  }
  c.restore()
}

// Curves have a tapered inked end, as on a hand-pulled woodblock.
function sandLayers(c: Brush, w: number, h: number, shades: string[], seed: number) {
  const random = seeded(seed)
  shades.forEach((shade, level) => {
    const phase = random() * 7
    const ridge = Array.from({ length: 85 }, (_, i): XY => {
      const u = i / 84
      const slope = Math.sin(u * 6.9 + phase) * .062 + Math.sin(u * 14.2 + phase) * .032 + Math.sin(u * 38.3 + phase) * .009
      return [u * w, h * (.42 + level * .113 + slope)]
    })
    c.save()
    path(c, [...ridge, [w, h], [0, h]])
    c.fillStyle = shade
    c.fill()
    c.clip()
    c.strokeStyle = level % 2 === 0 ? '#ebcf9344' : '#34292b37'
    c.lineWidth = 1.1
    for (let j = 0; j < 190; j++) {
      const x = random() * w, y = h * (.4 + level * .113 + random() * .25)
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 20, y - 4, x + 38, y - 3, x + random() * 81 + 8, y - 9)
      c.stroke()
    }
    c.restore()
  })
}

function pine(c: Brush, x: number, y: number, size: number, seed: number, tint: string) {
  const rand = seeded(seed)
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.strokeStyle = c.fillStyle = tint
  c.lineCap = 'round'
  function bough(px: number, py: number, span: number, angle: number, depth: number) {
    const ex = px + Math.cos(angle) * span, ey = py + Math.sin(angle) * span
    c.lineWidth = Math.max(1, depth * depth * 1.05)
    c.beginPath()
    c.moveTo(px, py)
    c.quadraticCurveTo(px + (ex - px) * .77, py + (ey - py) * .2, ex, ey)
    c.stroke()
    if (depth > 1) {
      bough(ex, ey, span * (.63 + rand() * .12), angle - .65 + rand() * .4, depth - 1)
      bough(ex, ey, span * (.54 + rand() * .26), angle + .31 + rand() * .39, depth - 1)
    } else {
      for (let i = 0; i < 29; i++) {
        const a = rand() * Math.PI * 2, radius = rand() ** .55
        const sx = ex + Math.cos(a) * radius * 26, sy = ey + Math.sin(a) * radius * 7
        c.lineWidth = 1 + rand()
        c.beginPath()
        c.moveTo(sx, sy + 1)
        c.lineTo(sx + (rand() - .5) * 5, sy - rand() * 4.5 - 2)
        c.stroke()
      }
    }
  }
  bough(0, 0, 69, -1.28, 5)
  c.restore()
}

function bird(c: Brush, x: number, y: number, span: number, angle: number, fill: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(span, span)
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(-1, -.09)
  c.quadraticCurveTo(-.56, -.34, -.05, .02)
  c.quadraticCurveTo(.26, -.42, .86, -.47)
  c.quadraticCurveTo(.35, -.26, .08, .15)
  c.lineTo(.37, .17)
  c.lineTo(-.08, .23)
  c.quadraticCurveTo(-.52, -.08, -1, -.09)
  c.fill()
  c.restore()
}

function windsweptPine(c: Brush, x: number, y: number, scale: number, mirror: number, seed: number) {
  const rand = seeded(seed)
  c.save()
  c.translate(x, y)
  c.scale(scale * mirror, scale)
  c.fillStyle = '#383f34'
  c.beginPath()
  c.moveTo(-48, 20)
  c.bezierCurveTo(47, -39, 78, -94, 135, -104)
  c.bezierCurveTo(178, -113, 183, -164, 222, -176)
  c.bezierCurveTo(265, -187, 272, -178, 314, -208)
  c.bezierCurveTo(278, -167, 255, -175, 230, -158)
  c.bezierCurveTo(196, -135, 190, -89, 145, -85)
  c.bezierCurveTo(74, -78, 69, -6, -31, 57)
  c.fill()
  const sprays: [number, number, number, number, number][] = [
    [202, -146, 267, -233, 67], [264, -188, 354, -217, 53],
    [112, -97, 164, -188, 56], [75, -61, 111, -146, 49],
    [155, -103, 267, -121, 48], [283, -192, 369, -250, 36],
    [71, -57, 38, -122, 39], [135, -94, 205, -72, 38],
  ]
  for (const [sx, sy, ex, ey, w] of sprays) {
    c.strokeStyle = '#3b4033'
    c.lineCap = 'round'
    c.lineWidth = Math.max(3.3, w * .083)
    c.beginPath(); c.moveTo(sx, sy)
    c.bezierCurveTo(sx + (ex - sx) * .35, sy + 16, ex - 15, ey + 10, ex, ey); c.stroke()
    for (let i = 0; i < 7; i++) {
      const bx = ex + (rand() - .5) * w * 1.2, by = ey - rand() * 10
      c.lineWidth = 1.6
      c.beginPath(); c.moveTo(ex, ey + 2); c.lineTo(bx, by - 2); c.stroke()
    }
    for (let i = 0; i < 360; i++) {
      const u = (rand() - .5) * 2
      const spread = Math.max(0, 1 - u * u)
      const xx = ex + u * w, yy = ey - spread * (4 + rand() * 15) + Math.sin(u * 11) * 2.4
      c.strokeStyle = ['#3f493a', '#444b39', '#555940', '#667050'][i % 4]
      c.lineWidth = 1.1 + rand() * 1.6
      c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + (rand() - .5) * 7, yy - 1 - rand() * 5.5); c.stroke()
    }
  }
  c.restore()
}

export function horizonPrint() {
  return print(1024, 640, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 640)
    sky.addColorStop(0, '#64717a')
    sky.addColorStop(.49, '#d3ad78')
    sky.addColorStop(.82, '#efd097')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 640)
    disk(c, 626, 225, 80, '#ffdf9a')
    const rand = seeded(2032)
    c.lineWidth = 1.5
    for (let i = 0; i < 110; i++) {
      const x = rand() * 1024, y = 53 + rand() * 243
      c.strokeStyle = '#eee0ad32'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 36, y - 4, x + 68 + rand() * 133, y - 3 + rand() * 7)
      c.stroke()
    }
    sandLayers(c, 1024, 640, ['#a9947f', '#948777', '#677372', '#405b60', '#344449'], 111)
    for (let i = 0; i < 6; i++) bird(c, 265 + i * 23, 199 - i * 8 + Math.sin(i) * 8, 8 - i * .6, -.12, '#484748')
    fiber(c, 1024, 640, 27000, 622)
  })
}

// Both gate leaves share one continuous ink painting. Their UV ranges meet at the lock.
export function gatePrint() {
  return print(1024, 768, (c) => {
    const base = c.createLinearGradient(0, 0, 880, 768)
    base.addColorStop(0, '#a58b57')
    base.addColorStop(.33, '#d6b673')
    base.addColorStop(.74, '#bb995c')
    base.addColorStop(1, '#8d733f')
    c.fillStyle = base
    c.fillRect(0, 0, 1024, 768)
    const rand = seeded(171)
    for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) {
      c.fillStyle = rand() > .5 ? '#fff0a20c' : '#684c4411'
      c.fillRect(128 * x, 128 * y, 127, 127)
    }
    disk(c, 711, 177, 85, '#b4563e')
    sandLayers(c, 1024, 768, ['#b09563', '#8c805d', '#726d50', '#525845'], 352)
    windsweptPine(c, -38, 633, 1.34, 1, 801)
    pine(c, 1011, 723, .86, 39, '#414739')
    bird(c, 699, 228, 43, -.16, '#363e35')
    bird(c, 779, 192, 31, .08, '#363e35')
    bird(c, 808, 250, 13, -.22, '#414b43')
    c.strokeStyle = '#5c4b39'
    c.lineWidth = 5
    c.strokeRect(13, 13, 998, 742)
    fiber(c, 1024, 768, 42000, 39)
  })
}

export function gardenPrint() {
  return print(768, 768, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 768)
    sky.addColorStop(0, '#b7b7a2')
    sky.addColorStop(.46, '#f1d6a7')
    sky.addColorStop(1, '#829588')
    c.fillStyle = sky
    c.fillRect(0, 0, 768, 768)
    disk(c, 297, 255, 79, '#f6e6bb')
    sandLayers(c, 768, 768, ['#a0aa94', '#93a08a', '#728c84', '#516e66'], 808)
    windsweptPine(c, 807, 609, 1.15, -1, 280)
    pine(c, 681, 767, .85, 1171, '#526a55')
    for (let i = 0; i < 4; i++) bird(c, 181 + 29 * i, 291 - i * 10, 8.6 - i * .8, -.21, '#52675d')
    fiber(c, 768, 768, 16000, 77)
  })
}

export function bannerPrint() {
  return print(256, 640, (c) => {
    const dye = c.createLinearGradient(0, 0, 210, 620)
    dye.addColorStop(0, '#6f2827')
    dye.addColorStop(.52, '#a14330')
    dye.addColorStop(1, '#612c2a')
    c.fillStyle = dye
    c.fillRect(0, 0, 256, 640)
    fiber(c, 256, 640, 10500, 626)
    c.lineWidth = 2
    c.strokeStyle = '#c49d64'
    for (const x of [13, 19, 237, 243]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 639); c.stroke() }
    for (const y of [39, 47, 547, 556]) { c.beginPath(); c.moveTo(16, y); c.lineTo(239, y); c.stroke() }
    clanMark(c, 128, 201, 79, '#dfc384')
    c.strokeStyle = '#d4ac706f'
    c.lineWidth = 1.4
    for (let row = 0; row < 9; row++) for (let col = 0; col < 5; col++) {
      const x = col * 60 + (row % 2) * 30 - 25, y = 420 + row * 13
      for (const r of [8, 12, 16, 20, 24]) {
        c.beginPath(); c.arc(x, y, r, Math.PI, 2 * Math.PI); c.stroke()
      }
    }
    c.fillStyle = '#d4b784'
    for (let i = 0; i < 3; i++) {
      path(c, [[128, 315 + i * 15], [133, 320 + i * 15], [128, 325 + i * 15], [123, 320 + i * 15]])
      c.fill()
    }
  })
}

export function registryPrint() {
  return print(1024, 640, (c) => {
    const paper = c.createLinearGradient(0, 0, 1024, 15)
    paper.addColorStop(0, '#a58a58')
    paper.addColorStop(.08, '#e6ce9f')
    paper.addColorStop(.5, '#f5e6ba')
    paper.addColorStop(.94, '#dfc795')
    paper.addColorStop(1, '#a98c61')
    c.fillStyle = paper
    c.fillRect(0, 0, 1024, 640)
    c.strokeStyle = '#9b805244'
    c.lineWidth = 1
    for (let x = 66; x < 980; x += 26) {
      c.beginPath(); c.moveTo(x, 48); c.lineTo(x, 592); c.stroke()
    }
    c.strokeStyle = '#876e50'
    c.strokeRect(40, 38, 944, 562)
    c.strokeRect(46, 44, 932, 550)
    c.save()
    c.translate(87, 118)
    c.strokeStyle = '#374c44'
    c.fillStyle = '#526558'
    const xs = [0, 63, 121, 196, 249, 300, 343, 389]
    xs.forEach((x, i) => {
      const h = 32 + (i * 17 % 54), y = 245 - h, w = 19 + i % 3 * 6
      c.fillRect(x, y, w, h)
      path(c, [[x - 6, y], [x + w / 2, y - 12 - i % 2 * 12], [x + w + 7, y]])
      c.fill()
      c.fillStyle = '#d4c591'
      for (let k = 0; k < 3; k++) c.fillRect(x + 3 + 6 * k, y + 7, 3, 9)
      c.fillStyle = '#526558'
    })
    c.lineWidth = 2
    for (let k = 0; k < 10; k++) {
      c.beginPath(); c.moveTo(-8, 250 + k * 5)
      c.bezierCurveTo(130, 230 + k * 6, 200, 294 + k * 4, 422, 248 + k * 5); c.stroke()
    }
    c.restore()
    c.textBaseline = 'top'
    c.fillStyle = '#3e4338'
    c.font = 'italic 35px Georgia, serif'
    c.fillText('Registro das casas', 550, 112)
    c.font = '20px Georgia, serif'
    for (const [i, line] of ['Nomes que a areia cobriu', 'Cartas ainda guardadas', 'Sementes e colheitas', 'Cadernos das famílias'].entries()) {
      c.fillText(line, 551, 209 + i * 51)
      c.fillStyle = '#8c7659'
      c.fillRect(549, 240 + i * 51, 286 - i * 11, 1.5)
      c.fillStyle = '#3e4338'
    }
    c.fillStyle = '#97503c'
    c.fillRect(860, 470, 62, 65)
    clanMark(c, 891, 502, 27, '#e1c38e')
    fiber(c, 1024, 640, 31000, 2742)
  })
}

export function enamelPrint() {
  return print(384, 768, (c) => {
    const glaze = c.createLinearGradient(0, 0, 312, 768)
    glaze.addColorStop(0, '#304244')
    glaze.addColorStop(.38, '#536762')
    glaze.addColorStop(.62, '#334f50')
    glaze.addColorStop(1, '#253c42')
    c.fillStyle = glaze
    c.fillRect(0, 0, 384, 768)
    c.strokeStyle = '#b29e72'
    c.lineWidth = 3
    c.strokeRect(14, 19, 356, 730)
    c.lineWidth = 1
    c.strokeRect(21, 26, 342, 716)
    for (const y of [0, 768]) for (let i = 0; i < 19; i++) {
      c.strokeStyle = i % 5 === 0 ? '#c1ad75' : '#93a38a'
      c.lineWidth = i % 5 === 0 ? 2.4 : 1
      c.beginPath()
      c.ellipse(192, y, 51 + i * 12.4, 97 + i * 18.2, 0, 0, Math.PI * 2)
      c.stroke()
    }
    clanMark(c, 192, 384, 69, '#bcac7c')
    for (const s of [-1, 1]) {
      c.fillStyle = '#ad9f73'
      path(c, [[192, 384 + s * 82], [203, 384 + s * 107], [192, 384 + s * 141], [181, 384 + s * 107]])
      c.fill()
    }
    fiber(c, 384, 768, 14900, 962)
  })
}

export function deskLiningPrint() {
  return print(768, 320, (c) => {
    const dye = c.createLinearGradient(0, 0, 768, 320)
    dye.addColorStop(0, '#526457')
    dye.addColorStop(.52, '#425c53')
    dye.addColorStop(1, '#345046')
    c.fillStyle = dye
    c.fillRect(0, 0, 768, 320)
    c.lineWidth = 1
    c.strokeStyle = '#b9b38b54'
    for (let row = -1; row < 8; row++) for (let col = -1; col < 17; col++) {
      const x = col * 55 + row % 2 * 27.5, y = row * 47.63
      path(c, [[x, y], [x - 27.5, y + 47.63], [x + 27.5, y + 47.63]])
      c.stroke()
      for (const dx of [-27.5, 0, 27.5]) {
        c.beginPath(); c.moveTo(x, y + 31.75); c.lineTo(x + dx, dx === 0 ? y : y + 47.63); c.stroke()
      }
    }
    fiber(c, 768, 320, 10000, 390)
    c.lineWidth = 4; c.strokeStyle = '#ad9366'; c.strokeRect(5, 5, 758, 310)
    c.lineWidth = 1.5; c.strokeStyle = '#c7b389'; c.strokeRect(14, 14, 740, 292)
  })
}
