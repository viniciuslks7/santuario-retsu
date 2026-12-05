import * as THREE from 'three'
import { LYANA_FRAGMENTS } from '../../../data/lyana'

/** The grain and stamped constellations stay identical across visits. */
export function chamberRandom(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function drawTexture(size: number, draw: (context: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (context) draw(context, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function makeMasonryTexture() {
  const texture = drawTexture(256, (context, width) => {
    const random = chamberRandom(213)
    const pixels = context.createImageData(width, width)
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / width * Math.PI * 2
        const v = y / width * Math.PI * 2
        const vein = Math.sin(u * 3 + Math.sin(v * 2) * 2) * 7
        const strata = Math.sin(v * 11 + Math.sin(u * 4) * 1.6) * 5
        const grain = 192 + vein + strata + (random() - .5) * 30
        const index = (y * width + x) * 4
        pixels.data.set([grain + 7, grain + 4, grain, 255], index)
      }
    }
    context.putImageData(pixels, 0, 0)
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2)
  return texture
}

export function makeTimberTexture() {
  return drawTexture(256, (context, width) => {
    const random = chamberRandom(1710)
    const pixels = context.createImageData(width, width)
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
      const u = x / width
      const v = y / width
      const longGrain = Math.sin(v * 102 + Math.sin(u * 4 + v * 11) * 2)
      const fineGrain = Math.sin(v * 267 + Math.sin(u * 9 + v * 30) * .8)
      const knot = Math.sin(68 * Math.hypot((u - .64) * .35, v - .68))
      const value = 142 + longGrain * 10 + fineGrain * 8 + knot * 5 + (random() - .5) * 16
      const pixel = (y * width + x) * 4
      pixels.data[pixel] = value + 25
      pixels.data[pixel + 1] = value - 9
      pixels.data[pixel + 2] = value - 31
      pixels.data[pixel + 3] = 255
    }
    context.putImageData(pixels, 0, 0)
  })
}

function speckle(context: CanvasRenderingContext2D, size: number, count: number, seed: number, dust: string, light: string) {
  const random = chamberRandom(seed)
  for (let n = 0; n < count; n++) {
    context.fillStyle = n % 3 === 0 ? light : dust
    context.fillRect(random() * size, random() * size, .5 + random() * 2.2, .5 + random() * 1.4)
  }
}

export function makeMosaicTexture() {
  return drawTexture(1024, (context, size) => {
    const middle = size / 2
    const random = chamberRandom(771)
    const ink = ['#313c3b', '#404a41', '#455148', '#3a4745', '#364740', '#4a544a', '#3b4741']
    const grout = '#222a29'
    context.fillStyle = grout
    context.fillRect(0, 0, size, size)
    context.translate(middle, middle)

    // Tesserae follow the compass rose around the plinth. The radial joints line up with its brass meridians.
    for (let row = 0; row < 19; row++) {
      const inner = 21 + row * 26
      const outer = inner + 24
      const pieces = 9 * Math.max(2, row + 1)
      const step = Math.PI * 2 / pieces
      for (let index = 0; index < pieces; index++) {
        const angle = index * step + (row % 2) * step / 2
        context.beginPath()
        context.arc(0, 0, outer, angle, angle + step * .92)
        context.arc(0, 0, inner, angle + step * .92, angle, true)
        context.closePath()
        context.fillStyle = ink[Math.floor(random() * ink.length)]
        context.fill()
        context.strokeStyle = '#86907722'
        context.stroke()
      }
    }

    const rings = [82, 104, 197, 221, 328, 395, 404, 477, 487]
    for (const radius of rings) {
      context.beginPath()
      context.arc(0, 0, radius, 0, Math.PI * 2)
      context.strokeStyle = radius === 395 || radius === 477 ? '#c49d69' : '#97825c'
      context.lineWidth = radius === 395 ? 3 : 1.6
      context.stroke()
    }
    for (let index = 0; index < 72; index++) {
      const angle = index * Math.PI / 36
      const long = index % 8 === 0
      context.save()
      context.rotate(angle)
      context.strokeStyle = long ? '#ddbe87' : '#9d885f'
      context.lineWidth = long ? 4 : 1.5
      context.beginPath()
      context.moveTo(0, 471)
      context.lineTo(0, long ? 438 : 457)
      context.stroke()
      if (long) {
        context.fillStyle = '#b08e58'
        context.beginPath()
        context.moveTo(0, 421)
        context.lineTo(-18, 381)
        context.lineTo(0, 324)
        context.lineTo(18, 381)
        context.closePath()
        context.fill()
        context.fillStyle = '#566355'
        context.beginPath()
        context.moveTo(0, 411)
        context.lineTo(11, 379)
        context.lineTo(0, 345)
        context.closePath()
        context.fill()
      }
      context.restore()
    }
    context.translate(-middle, -middle)
    speckle(context, size, 16200, 19, '#15181b32', '#edcf9d29')
  })
}

export function makeOriginalMapTexture() {
  return drawTexture(768, (context, size) => {
    const paper = context.createRadialGradient(342, 235, 70, 384, 350, 520)
    paper.addColorStop(0, '#d9c292')
    paper.addColorStop(.72, '#c6aa75')
    paper.addColorStop(1, '#745b3d')
    context.fillStyle = paper
    context.fillRect(0, 0, size, size)
    speckle(context, size, 11200, 526, '#61442922', '#f8ecc432')
    context.strokeStyle = '#6d573a'
    context.lineWidth = 3
    context.strokeRect(30, 31, 708, 706)
    context.strokeStyle = '#74614882'
    context.lineWidth = 1
    context.strokeRect(39, 41, 690, 686)
    context.beginPath()
    for (let x = 83; x < 716; x += 38) { context.moveTo(x, 143); context.lineTo(x, 684) }
    for (let y = 143; y < 684; y += 38) { context.moveTo(67, y); context.lineTo(707, y) }
    context.strokeStyle = '#68533d28'
    context.stroke()

    context.strokeStyle = '#765f42a5'
    for (let line = 0; line < 17; line++) {
      context.beginPath()
      const radius = 16 + line * 16
      for (let step = 0; step <= 80; step++) {
        const angle = step / 80 * Math.PI * 2
        const warped = radius * (1 + Math.sin(angle * 3 + line * .18) * .15 + Math.sin(angle * 7) * .045)
        const x = 374 + Math.cos(angle) * warped * 1.1
        const y = 414 + Math.sin(angle) * warped * .85
        if (step === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.stroke()
    }
    context.save()
    context.lineWidth = 5
    context.setLineDash([10, 7])
    context.strokeStyle = '#80412e'
    context.beginPath()
    context.moveTo(375, 624)
    context.bezierCurveTo(327, 574, 278, 580, 208, 507)
    context.bezierCurveTo(124, 418, 186, 325, 246, 337)
    context.bezierCurveTo(352, 354, 362, 413, 466, 352)
    context.bezierCurveTo(556, 299, 581, 358, 553, 224)
    context.stroke()
    context.restore()

    const pins = [[375, 624], [208, 507], [246, 337], [466, 352], [553, 224]]
    for (const [x, y] of pins) {
      context.fillStyle = '#70452f'
      context.beginPath()
      context.arc(x, y, 10, 0, Math.PI * 2)
      context.fill()
      context.strokeStyle = '#ead3a2'
      context.lineWidth = 2
      context.stroke()
    }

    context.translate(385, 106)
    context.scale(.95, .62)
    for (const { stars } of LYANA_FRAGMENTS) {
      context.beginPath()
      for (const [index, [, x, y]] of stars.entries()) {
        if (index === 0) context.moveTo(x - 218, y - 64)
        else context.lineTo(x - 218, y - 64)
      }
      context.lineWidth = 2
      context.strokeStyle = '#5e482f'
      context.stroke()
      for (const [, x, y] of stars) {
        context.fillStyle = '#634b31'
        context.beginPath()
        context.arc(x - 218, y - 64, 3.6, 0, Math.PI * 2)
        context.fill()
      }
    }
  })
}
