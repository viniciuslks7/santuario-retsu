import { CanvasTexture, SphereGeometry, SRGBColorSpace } from 'three'
import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'

// Project the ink onto a tapered jaw. The features rotate with the skull, independently of the bangs.
export function faceMesh() {
  const head = new SphereGeometry(1, 36, 24)
  const { position, uv } = head.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const x = position.getX(i) * (1 + Math.min(0, y + .24) * .36)
    const z = position.getZ(i)
    position.setXYZ(i, x * .173, y * .205, z * .157 + Math.max(0, -y) * .037)
    uv.setXY(i, z < -.01 ? .01 : .5 + x * .5, .5 + y * .5)
  }
  head.computeVertexNormals()
  return head
}

export function faceInk(id: EncounterId, closed: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const c = canvas.getContext('2d')!
  c.scale(1.5, 1.5)
  const skin = residents[id].skin
  const ink = '#251b22'
  const fierce = ['iwao', 'raizo', 'ranmaru', 'kyoya', 'setsuna'].includes(id)
  const delicate = ['lara', 'mizuki', 'chosen', 'tsumugi'].includes(id)
  const warm = ['haruki', 'ranmaru', 'iwao', 'mizuki', 'chosen'].includes(id)
  function fill(path: string, color: string) {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  function line(path: string, color: string, width: number) {
    c.lineWidth = width
    c.lineCap = 'round'
    c.strokeStyle = color
    c.stroke(new Path2D(path))
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = skin
  c.fillRect(0, 0, 256, 256)
  fill('M0 0H256V123L210 83L193 116L172 80L143 105L130 59L86 111L57 94L0 150Z', '#68374733')
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(128, 0)
    c.scale(sign, 1)
    c.translate(0, fierce ? 1 : 5)
    if (id === 'haruki') { c.translate(2, -33); c.scale(1, 1.26) }
    if (id === 'lara') { c.translate(0, 23); c.scale(1,.82) }
    if (delicate) {
      for (let x = 48; x < 82; x += 8) line('M' + x + ' 158l-4 6', '#c2565559', 2)
    }
    fill(fierce ? 'M13 118 Q48 92 92 99 L70 102 L89 106 Q53 102 18 124 Z'
      : 'M16 114 Q51 90 82 107 Q55 99 18 118Z', ink)
    if (closed) line('M19 136 Q45 149 78 129', ink, 3.8)
    else {
      const eye = fierce ? 'M18 133 Q47 119 78 124 Q55 151 18 133Z'
        : 'M18 135 Q40 110 77 125 Q58 162 18 135Z'
      fill(eye, '#fff5df')
      c.save()
      c.clip(new Path2D(eye))
      dot(44, 130, fierce ? 11 : 15, ink)
      dot(44, 131, fierce ? 9 : 12, id === 'mizuki' ? '#306e69' : id === 'setsuna' ? '#637a93' : '#94512b')
      dot(44, 128, fierce ? 6 : 8, '#211820')
      dot(40, 126, 3.1, '#fffdf0')
      dot(49, 136, 1.7, '#f1c699')
      c.restore()
      fill(fierce ? 'M17 134 Q44 113 85 120 L77 126 Q53 122 17 134Z'
        : 'M16 137 Q40 107 76 120 L87 117 L76 128 Q45 113 16 137Z', ink)
      line('M61 143 L69 138', '#562f2a', 1.5)
      if (delicate) line('M71 123 L81 117', ink, 2)
    }
    if (id === 'iwao' || id === 'ranmaru') {
      for (let x = 15; x < 55; x += 7) line('M' + x + ' ' + (218 - x * .27) + 'l-2 6', '#462e2b', 1.7)
    }
    c.restore()
  }
  fill('M128 147L120 166L132 169L124 163Z', '#72363899')
  if (id === 'raizo') {
    fill('M128 174L156 181L169 191L128 181L88 190L98 181Z', ink)
    fill('M99 212L128 220L160 209L139 238L124 248Z', ink)
  }
  if (id === 'iwao') {
    fill('M67 189L98 212L126 218L161 211L191 189L162 234L126 249L91 230Z', ink)
    line('M54 124L72 165', '#97482c', 2.7)
  }
  if (id === 'chosen') line('M77 101L89 156', '#933a35', 2.4)
  if (id === 'lara') dot(192, 156, 2, '#542327')
  if (id === 'ranmaru' || id === 'haruki' || id === 'chosen') fill('M94 185 Q131 196 166 180 Q134 211 94 185Z', '#fff2da')
  line(warm ? 'M97 185 Q131 198 160 183' : 'M108 191 Q130 187 149 189', delicate ? '#873334' : '#4e2824', 2.7)
  line('M122 199h13', '#773f374d', 2)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
