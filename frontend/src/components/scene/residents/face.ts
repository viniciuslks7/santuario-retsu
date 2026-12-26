import { CanvasTexture, SphereGeometry, SRGBColorSpace } from 'three'
import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'

// The fringe and ears keep a common anchor. Below the temples each character has
// their own jaw line, chin height and nose profile. Ink is drawn in 256 × 256 space.
interface Features {
  jaw: number
  chin: number
  nose: number
  iris: string
  radius: number
  brow: string
  lid: string
  lower: string
}

const features: Record<EncounterId, Features> = {
  iwao: {
    jaw: .23, chin: 1.04, nose: .031, iris: '#b16b37', radius: 11,
    brow: 'M12 118Q26 99 58 96L54 93L87 102L69 102L82 107Q56 101 20 125Z',
    lid: 'M21 134Q46 118 77 126', lower: 'Q57 151 21 134Z',
  },
  setsuna: {
    jaw: -.14, chin: 1.08, nose: .027, iris: '#687995', radius: 11,
    brow: 'M15 112Q50 90 88 101Q51 97 17 119Z',
    lid: 'M19 134Q47 118 81 120', lower: 'Q63 145 19 134Z',
  },
  lara: {
    jaw: -.26, chin: 1, nose: .022, iris: '#925337', radius: 12,
    brow: 'M18 106Q56 85 87 107Q62 95 20 111Z',
    lid: 'M20 132Q45 117 80 124', lower: 'Q59 144 20 132Z',
  },
  tsumugi: {
    jaw: -.17, chin: .97, nose: .018, iris: '#a95053', radius: 14,
    brow: 'M14 111Q50 98 82 98Q58 100 14 120Z',
    lid: 'M18 135Q45 115 78 120', lower: 'Q65 163 18 135Z',
  },
  raizo: {
    jaw: -.03, chin: 1.09, nose: .033, iris: '#996526', radius: 9.5,
    brow: 'M10 114L40 104L33 103L75 95L70 97L90 94L77 102L85 101L56 109L17 124Z',
    lid: 'M19 135L53 124L78 122', lower: 'Q59 145 19 135Z',
  },
  kyoya: {
    jaw: -.11, chin: 1.045, nose: .03, iris: '#79506b', radius: 11,
    brow: 'M15 107Q55 93 88 103L70 102L79 106Q55 101 16 114Z',
    lid: 'M19 133Q47 116 80 121', lower: 'Q53 149 19 133Z',
  },
  mizuki: {
    jaw: -.23, chin: 1.035, nose: .021, iris: '#327875', radius: 14.5,
    brow: 'M18 106Q52 85 83 107Q54 94 18 112Z',
    lid: 'M18 134Q42 110 77 125', lower: 'Q58 158 18 134Z',
  },
  haruki: {
    jaw: -.08, chin: .954, nose: .016, iris: '#a65e27', radius: 14,
    brow: 'M18 104Q49 78 81 98Q47 88 21 111Z',
    lid: 'M19 136C28 106 69 107 78 130', lower: 'C74 149 42 156 19 136Z',
  },
  ranmaru: {
    jaw: .27, chin: 1.055, nose: .031, iris: '#ad6234', radius: 9.5,
    brow: 'M12 110L60 97L54 94L91 100L74 105L84 108L56 106L18 122Z',
    lid: 'M17 135Q46 119 79 120', lower: 'Q52 150 17 135Z',
  },
  chosen: {
    jaw: -.15, chin: .99, nose: .023, iris: '#b67638', radius: 13,
    brow: 'M12 113L62 94L86 99L61 100L15 121Z',
    lid: 'M17 135Q46 111 80 119', lower: 'Q62 162 17 135Z',
  },
}

// Trace the shadow of the part, curls or asymmetric sweep across the forehead.
// The two endpoints sit just inside the temple locks in hairstyle.ts.
const fringe: Record<EncounterId, string> = {
  iwao: 'Q208 66 135 43 Q83 64 24 121',
  setsuna: 'Q194 78 116 47 Q168 64 188 116 L111 54 Q91 86 90 136 L82 74 Q51 82 24 121',
  lara: 'Q193 56 147 40 Q89 53 24 121',
  tsumugi: 'L214 96 L210 108 L180 82 L176 105 L143 79 L133 110 L120 88 L100 116 L96 97 L69 111 L69 92 L24 121',
  raizo: 'Q201 79 159 62 Q212 112 187 139 L151 62 L133 47 L77 139 L91 68 Q50 96 24 121',
  kyoya: 'L198 85 L213 105 L165 61 Q142 95 98 111 L110 91 Q66 110 52 157 L61 105 L24 121',
  mizuki: 'Q216 69 133 49 Q184 76 187 108 L141 65 Q118 84 113 129 L111 61 Q72 69 24 121',
  haruki: 'L224 94 L215 110 L192 91 L171 114 L164 90 L149 107 L135 89 L121 115 L100 88 L86 117 L66 88 L50 111 L24 121',
  ranmaru: 'L221 101 L209 116 L199 88 L180 105 L181 86 L153 111 L157 88 L139 103 L132 89 L106 104 L111 85 L82 107 L82 91 L52 116 L53 94 L24 121',
  chosen: 'L208 84 L214 102 L166 59 Q134 94 90 111 L102 94 Q64 100 24 121',
}

const bell = (t: number) => Math.exp(-t*t)

export function faceMesh(id: EncounterId = 'mizuki') {
  const { jaw, chin, nose } = features[id]
  const head = new SphereGeometry(1, 48, 36)
  const { position, uv } = head.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const depth = Math.max(0, -y)
    const taper = Math.max(0, depth - .15)
    const width = 1 + taper * jaw - 3 * Math.max(0, depth - .64)**2
    const bridge = bell(x/.12) * bell((y+.12)/.26)
    const tip = bell(x/.15) * bell((y+.296)/.073)
    const socket = bell((Math.abs(x)-.37)/.22) * bell((y+.015)/.12)
    const relief = z > 0 ? nose * (.43*bridge + .74*tip) - .007*socket : 0
    const profile = z * .157 + depth * (.044 + depth*.032) + relief
    position.setXYZ(i, x * .173 * width, .205 * (y - depth * (chin-1)), profile)
    // Keep the temple colour at the back instead of stretching an eye across the seam.
    const u = z < -.001 ? Math.sign(x) * Math.sqrt(Math.max(0, 1-y*y)) : x
    uv.setXY(i, .5 + u*.5, .5 + y*.5)
  }
  head.computeVertexNormals()
  return head
}

export function faceInk(id: EncounterId, closed: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const c = canvas.getContext('2d')!
  c.scale(1.5, 1.5)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const skin = residents[id].skin
  const { brow, lid, lower, radius, iris } = features[id]
  const ink = '#241823'
  const lined = ['iwao', 'raizo', 'ranmaru'].includes(id)
  const lashes = ['lara', 'mizuki', 'chosen', 'tsumugi'].includes(id)
  function fill(path: string, color: string) {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  function line(path: string, color: string, width: number) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(new Path2D(path))
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }

  // Cel planes beneath the hair and along the cheekbones are baked once per expression.
  c.fillStyle = skin
  c.fillRect(0, 0, 256, 256)
  const volume = c.createRadialGradient(101, 122, 29, 128, 128, 130)
  volume.addColorStop(0, '#fff4cc36')
  volume.addColorStop(.56, '#fff1cf08')
  volume.addColorStop(.82, '#87363d21')
  volume.addColorStop(1, '#35233865')
  c.fillStyle = volume
  c.fillRect(0,0,256,256)
  fill('M0 0H256V208L208 222L229 167L217 163L233 120' + fringe[id] + 'L0 182Z', '#652e403f')
  fill('M9 104Q5 163 54 220Q5 184 9 104Z', '#ffdda765')
  const jawShade = c.createRadialGradient(128,128,118,128,128,128)
  jawShade.addColorStop(0, '#4f202f00')
  jawShade.addColorStop(1, '#4f202f4a')
  c.fillStyle = jawShade
  c.fillRect(0,0,256,256)

  for (const side of [-1, 1]) {
    c.save()
    c.translate(128, 0)
    c.scale(side, 1)
    if (lashes || id === 'haruki') {
      const flush = c.createRadialGradient(61,158,3,61,158,32)
      flush.addColorStop(0, '#dd4e4c38')
      flush.addColorStop(1, '#cc3d5300')
      c.fillStyle = flush
      c.fillRect(28,126,68,65)
    }
    for (let i=0;i<4;i++) {
      const x = 58+i*7
      if (id === 'haruki') dot(x,155+Math.sin(i*5)*4,1.45,'#813f32af')
      else line('M'+x+' '+(155-1.4*i)+'l-4 6', lined ? '#8733277a' : '#b3464860', 1.3)
    }

    // Slightly lifted left brow for the wry half-smiles.
    c.save()
    if (side === -1 && ['iwao','kyoya','chosen','lara','ranmaru'].includes(id)) c.translate(0,-7)
    fill(brow, ink)
    c.restore()

    if (closed) {
      fill('M19 135Q49 147 80 128L75 135Q46 151 19 135Z', ink)
      if (lashes) line('M69 136L84 128',ink,2.8)
    } else {
      c.save()
      c.translate(0,-5)
      line(lid, '#7b36456b', 1.7)
      c.restore()
      const eye = lid + lower
      fill(eye, '#fff8e8')
      c.save()
      c.clip(new Path2D(eye))
      const x = 46
      const y = id === 'haruki' ? 129 : 130
      dot(x, y, radius, ink)
      dot(x, y, radius*.83, iris)
      dot(x, y+radius*.35, radius*.53, '#ffe0987a')
      dot(x, y-1, radius*.54, '#211722')
      line(lid,'#3821395e',10)
      dot(x-side*radius*.34, y-radius*.36, radius*.24, '#fffef1')
      dot(x+side*radius*.32, y+radius*.41, radius*.105, '#ffebc1')
      c.restore()
      line(id === 'haruki' ? 'M76 136Q70 148 54 150' : 'M65 136L73 131', '#65323b', 1.45)
      line(lid, ink, lashes ? 4.5 : 3.7)
      if (lashes) {
        const lift = id === 'lara' || id === 'mizuki' ? 124 : 120
        fill('M55 '+(lift-1)+'L76 '+(lift-1)+'L90 '+(lift-7)+'L74 '+(lift+5)+'Z',ink)
        line('M71 '+lift+'l5-6',ink,2)
      }
    }
    if (lined) {
      line('M21 144L40 146', '#773123ad', 1.6)
      line('M17 110L10 102', '#622530a1', 1.8)
      line('M77 134L90 132', '#61222c99', 1.85)
      if (id !== 'raizo') {
        for (let x=12;x<=69;x+=7) line('M'+x+' '+(226-.28*x)+'l-2 6', '#372334a0', 1.85)
      }
    }
    c.restore()
  }

  if (lined || id === 'kyoya' || id === 'setsuna') {
    fill('M130 119L126 151L118 163L136 169L145 165L133 163Z', '#8e403da6')
    line('M125 151L118 163L126 166', '#612c30', 1.95)
    line('M132 138L132 154', '#ffdf9fb3', 2.6)
  } else {
    fill('M129 144L120 164L133 168L127 162Z', '#803a3b99')
    line('M120 164L125 166', '#63263a', 1.65)
    dot(131,156,2.4,'#fff3cfbf')
  }

  switch (id) {
    case 'iwao':
      fill('M49 181L73 212L75 206L91 223L88 214L116 228L115 222L127 226L148 218L145 225L170 210L169 215L203 187L193 213L188 209L183 223L167 232L171 224L147 247L140 243L126 255L111 248L109 241L96 246L90 234L80 236L65 221L70 219Z', ink)
      fill('M73 176Q120 193 181 173Q152 201 88 187Z',ink)
      fill('M86 182Q131 193 169 179Q133 195 95 187Z','#ffebce')
      line('M74 170L69 181M181 173L186 184','#753338',2.2)
      line('M43 109L49 124M56 137L73 165','#8f3a32',3.5)
      line('M59 136L75 163','#f2ad7c',1.6)
      break
    case 'setsuna':
      line('M104 189L124 187L149 189','#562733',3.1)
      line('M98 147L77 150','#9548458c',1.5)
      break
    case 'lara':
      dot(192, 156, 2.2, '#532332')
      fill('M101 184L121 181L128 183L133 181L155 184L135 192L120 191Z','#a9424bc9')
      line('M102 184Q123 187 155 184','#551c32',2.35)
      line('M125 189H133','#ffccae',1.7)
      break
    case 'tsumugi':
      fill('M111 187Q126 181 148 186L138 194L119 194Z','#722f38')
      line('M118 187L139 187','#ffead4',2)
      break
    case 'raizo':
      fill('M88 190L102 176L128 172L155 177L171 192L145 181L149 185L128 179L108 185L112 181Z',ink)
      fill('M87 205L114 217L127 209L143 216L168 203L152 227L150 221L130 255L114 227L115 234Z',ink)
      line('M101 192L128 189L156 192',ink,3.4)
      line('M118 94L124 115M138 94L133 112','#713538',2)
      break
    case 'kyoya':
      line('M96 191L121 186L159 187','#43202c',3.3)
      line('M83 149L93 147','#72332f8a',1.8)
      break
    case 'mizuki':
      fill('M102 184Q129 192 156 184Q126 198 102 184Z','#9f454a88')
      line('M102 184Q129 192 156 184','#76323a',2.9)
      break
    case 'haruki':
      fill('M86 179Q131 194 171 178Q132 221 86 179Z','#693339')
      fill('M97 185Q126 194 159 184Q130 198 97 185Z','#fff8df')
      fill('M115 198Q130 191 142 197Q129 201 115 198Z','#de7665')
      break
    case 'ranmaru':
      fill('M69 178Q130 193 181 167Q157 209 97 199Z',ink)
      fill('M78 183Q128 194 173 174Q146 202 99 196Z','#fff0d4')
      line('M172 163L181 167L186 178','#612736',2.1)
      break
    case 'chosen':
      line('M74 96L79 117M83 145L87 160','#933a35',2.25)
      line('M81 99L84 117','#fbb88d',1.3)
      fill('M88 181Q130 194 168 173Q134 209 88 181Z','#55202d')
      fill('M99 186Q129 194 156 181Q130 200 99 186Z','#fff5dc')
      break
  }
  if (id !== 'haruki' && id !== 'ranmaru') line('M121 201L136 201', '#71313456', 2.8)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
