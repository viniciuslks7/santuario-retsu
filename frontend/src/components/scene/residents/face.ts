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
  pupilY: number
  brow: string
  lid: string
  lower: string
  blink: string
}

const features: Record<EncounterId, Features> = {
  iwao: {
    jaw: .24, chin: 1.03, nose: .034, iris: '#904329', radius: 10, pupilY: 130,
    brow: 'M10 120Q37 89 60 91L56 87L91 97L71 97L85 102Q51 94 20 125Z',
    lid: 'M17 135Q48 111 80 124', lower: 'Q61 146 17 135Z',
    blink: 'M17 135Q50 146 80 125',
  },
  setsuna: {
    jaw: -.075, chin: 1.105, nose: .029, iris: '#617087', radius: 10, pupilY: 129,
    brow: 'M10 116L12 113Q59 87 92 99Q55 96 15 121Z',
    lid: 'M15 134Q46 118 84 121', lower: 'L71 133L51 137L15 134Z',
    blink: 'M15 134Q47 141 84 123',
  },
  lara: {
    jaw: -.25, chin: 1.03, nose: .023, iris: '#893b29', radius: 11.5, pupilY: 129,
    brow: 'M19 106Q54 79 87 107Q59 95 20 112Z',
    lid: 'M17 134Q44 118 81 124', lower: 'Q60 142 17 134Z',
    blink: 'M17 134Q53 143 80 123',
  },
  tsumugi: {
    jaw: -.19, chin: .96, nose: .018, iris: '#903b45', radius: 12.8, pupilY: 130,
    brow: 'M10 118Q52 105 87 90Q62 108 15 125Z',
    lid: 'M17 136Q44 117 78 115', lower: 'Q64 161 17 136Z',
    blink: 'M17 136Q50 152 80 123',
  },
  raizo: {
    jaw: -.055, chin: 1.1, nose: .035, iris: '#9d5923', radius: 9, pupilY: 130,
    brow: 'M8 119L44 102L35 102L76 92L69 96L93 91L78 101L85 101L56 108L15 126Z',
    lid: 'M15 137L55 124L81 120', lower: 'L64 134L48 137L15 137Z',
    blink: 'M15 137Q52 140 81 121',
  },
  kyoya: {
    jaw: -.1, chin: 1.105, nose: .031, iris: '#72536c', radius: 10, pupilY: 128,
    brow: 'M10 112Q41 84 85 103L70 102L83 107Q48 98 15 118Z',
    lid: 'M16 135Q46 114 83 121', lower: 'Q60 145 16 135Z',
    blink: 'M16 135Q47 144 83 122',
  },
  mizuki: {
    jaw: -.2, chin: 1.07, nose: .023, iris: '#267972', radius: 13.5, pupilY: 129,
    brow: 'M16 111Q57 82 86 108Q54 92 19 117Z',
    lid: 'M16 135Q43 109 81 121', lower: 'Q57 156 16 135Z',
    blink: 'M16 135Q49 149 80 123',
  },
  haruki: {
    jaw: -.04, chin: .954, nose: .017, iris: '#a55b22', radius: 12, pupilY: 132,
    brow: 'M17 100Q47 71 81 99Q48 83 21 110Z',
    lid: 'M17 137C24 103 71 104 80 130', lower: 'C73 154 38 157 17 137Z',
    blink: 'M17 137Q45 122 80 133',
  },
  ranmaru: {
    jaw: .275, chin: 1.035, nose: .032, iris: '#a75724', radius: 9.5, pupilY: 129,
    brow: 'M8 117L34 104L30 102L61 93L56 89L96 100L73 103L87 108L56 105L14 126Z',
    lid: 'M14 136Q47 118 84 118', lower: 'L69 134L49 137L14 136Z',
    blink: 'M14 136Q55 142 84 119',
  },
  chosen: {
    jaw: -.13, chin: .99, nose: .023, iris: '#a55b30', radius: 12.5, pupilY: 128,
    brow: 'M11 117L55 94L66 96L88 96L63 101L15 123Z',
    lid: 'M16 136Q45 112 81 117', lower: 'Q62 160 16 136Z',
    blink: 'M16 136Q52 147 80 123',
  },
}

// Trace the shadow of the part, curls or asymmetric sweep across the forehead.
// The two endpoints sit just inside the temple locks in hairstyle.ts.
const fringe: Record<EncounterId, string> = {
  iwao: 'Q208 66 135 43 Q83 64 24 121',
  setsuna: 'Q194 78 116 47 Q168 64 188 116 L111 54 Q91 86 90 136 L82 74 Q51 82 24 121',
  lara: 'Q193 56 147 40 Q89 53 24 121',
  tsumugi: 'L214 96 L210 108 L180 82 L176 105 L143 79 L133 110 L120 88 L100 116 L96 97 L69 111 L69 92 L24 121',
  raizo: 'Q201 79 164 63 Q195 103 187 119 L155 65 L130 54 L86 115 L94 73 Q50 96 24 121',
  kyoya: 'L198 85 L213 105 L165 61 Q142 95 98 111 L110 91 Q66 110 52 157 L61 105 L24 121',
  mizuki: 'Q216 69 133 49 Q184 76 187 108 L141 65 Q118 84 113 129 L111 61 Q72 69 24 121',
  haruki: 'L224 94 L215 110 L192 91 L171 114 L164 90 L149 107 L135 89 L121 115 L100 88 L86 117 L66 88 L50 111 L24 121',
  ranmaru: 'L221 94 L208 106 L199 81 L180 95 L181 81 L152 101 L156 82 L139 95 L133 80 L108 94 L111 77 L82 98 L83 82 L55 105 L54 88 L24 121',
  chosen: 'L208 84 L214 102 L166 59 Q134 94 90 111 L102 94 Q64 100 24 121',
}

const bell = (t: number) => Math.exp(-t*t)

export function faceMesh(id: EncounterId = 'mizuki') {
  const { jaw, chin, nose } = features[id]
  const head = new SphereGeometry(1, 48, 36)
  const { position, uv } = head.attributes
  for (let i = 0; i < position.count; i++) {
    // Redirect the existing rings to the bridge, lids and lips. Leave the UV
    // projection in face space, so a blink cannot change a point on the mesh.
    const latitude = (uv.getY(i) - .5) * Math.PI
    const y = Math.sin(latitude - .22 * Math.sin(2 * latitude))
    const ring = Math.sqrt(Math.max(0, 1 - y*y))
    const longitude = Math.atan2(position.getX(i), position.getZ(i))
    const angle = longitude - .48 * Math.sin(longitude)
    const x = ring * Math.sin(angle), z = ring * Math.cos(angle)
    const depth = Math.max(0, -y)
    const taper = Math.max(0, depth - .15)
    const width = 1 + taper * jaw - 2.8 * Math.max(0, depth - .61)**2
    let profile = z * .157 + depth * (.043 + depth*.052)
    if (z > 0) {
      const side = Math.abs(x)
      const bridge = bell(x/.102) * bell((y+.154)/.193)
      const tip = bell(x/.12) * bell((y+.281)/.057)
      const wing = bell((side-.086)/.062) * bell((y+.305)/.046)
      const socket = bell((side-.35)/.245) * bell((y+.015)/.115)
      const cheek = bell((side-.46)/.28) * bell((y+.192)/.157)
      const lips = bell(x/.21) * (bell((y+.438)/.039) + .65*bell((y+.504)/.032))
      const point = bell(x/.40) * bell((y+.751)/.14)
      profile += nose * (.53*bridge + .72*tip + .21*wing)
        + .008*cheek - .009*socket + .008*lips + (.017 + .022*jaw)*point
    }
    position.setXYZ(i, x * .173 * width, .205 * (y - depth * (chin-1)), profile)
    // Keep the temple colour at the back instead of stretching an eye across the seam.
    const u = z < -.001 ? Math.sign(x) * ring : x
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
  const { brow, lid, lower, blink, radius, pupilY, iris } = features[id]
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
  const volume = c.createRadialGradient(99, 124, 25, 127, 128, 132)
  volume.addColorStop(0, '#fff0c949')
  volume.addColorStop(.54, '#ffdbad12')
  volume.addColorStop(.81, '#882b3722')
  volume.addColorStop(1, '#3f212f82')
  c.fillStyle = volume
  c.fillRect(0,0,256,256)
  fill('M0 0H256V208L208 222L229 167L217 163L233 120' + fringe[id] + 'L0 182Z', '#59223c4a')
  fill('M12 98Q6 158 56 219Q7 187 12 98Z', '#ffe3ad80')
  fill('M229 127L203 211L183 231L209 217L251 165V112Z', '#7533383d')
  if (lined || id === 'kyoya') {
    fill('M12 147L26 163L54 172L37 171L56 203L25 190Z','#8032362a')
    fill('M237 142L204 169L220 163L196 206L229 184Z','#78283540')
  }
  const jawShade = c.createRadialGradient(128,128,115,128,128,128)
  jawShade.addColorStop(0, '#4f202f00')
  jawShade.addColorStop(.74, '#4a192e3b')
  jawShade.addColorStop(1, '#261724b2')
  c.fillStyle = jawShade
  c.fillRect(0,0,256,256)

  for (const side of [-1, 1]) {
    c.save()
    c.translate(128, 0)
    c.scale(side, 1)
    if (lashes || id === 'haruki') {
      const flush = c.createRadialGradient(61,158,3,61,158,32)
      flush.addColorStop(0, '#cc454633')
      flush.addColorStop(1, '#cc3d5300')
      c.fillStyle = flush
      c.fillRect(28,126,68,65)
    }
    for (let i=0;i<4;i++) {
      const x = 58+i*7
      if (id === 'haruki') dot(x,155+Math.sin(i*5+side)*4,1.45,'#813f32af')
      else if (!lined || id === 'iwao') line(`M${x} ${155-1.4*i}l-4 6`, '#ac3f4459', 1.4)
    }

    c.save()
    if (side === -1 && ['iwao','kyoya','chosen','lara','ranmaru'].includes(id)) c.translate(0,-6)
    fill(brow, ink)
    c.restore()

    // A single stroke spans a blink from canthus to canthus. Keep the same
    // outer lash and brow placement, even on the narrower profile eyes.
    const stroke = closed ? blink : lid
    if (closed) {
      line(blink, '#863b3d6b', 6)
    } else {
      c.save()
      c.translate(0,-6)
      line(lid, '#70314191', 1.85)
      c.restore()
      const eye = lid + lower
      fill(eye, '#fff9e9')
      c.save()
      c.clip(new Path2D(eye))
      const x = id === 'haruki' ? 43 : 46
      const y = pupilY
      dot(x, y, radius, ink)
      const glaze = c.createLinearGradient(x,y-radius,x,y+radius)
      glaze.addColorStop(0, '#201520')
      glaze.addColorStop(.56, iris)
      glaze.addColorStop(1, id === 'mizuki' ? '#9ceacc' : id === 'setsuna' ? '#c6d4ec' : '#f3ac60')
      c.fillStyle = glaze
      c.beginPath()
      c.arc(x,y,radius*.85,0,Math.PI*2)
      c.fill()
      dot(x, y-.9, radius*.58, '#1d1422')
      line(lid,'#2d183d5e',10)
      dot(x-side*radius*.36, y-radius*.33, radius*.23, '#fffef1')
      dot(x+side*radius*.34, y+radius*.39, radius*.11, '#fff0d2')
      c.restore()
      line(eye,'#5c2b339e',1.65)
      if (id === 'haruki') line('M69 145L62 149',ink,1.5)
    }
    line(stroke, ink, lashes ? 4.6 : 3.75)
    if (lashes) {
      if (closed) {
        fill('M68 129L79 120L90 116L80 125Z',ink)
        line('M74 127L78 118',ink,2)
      } else {
        const lift = id === 'lara' ? 124 : id === 'mizuki' ? 121 : id === 'tsumugi' ? 115 : 117
        fill(`M58 ${lift-1}L77 ${lift-2}L91 ${lift-9}L76 ${lift+5}Z`,ink)
        line(`M72 ${lift}l5-7`,ink,2)
      }
    }
    if (lined) {
      line('M21 144L40 146', '#773123ad', 1.6)
      line('M17 110L10 102', '#622530a1', 1.8)
      line('M77 134L90 132', '#61222c99', 1.85)
    }
    c.restore()
  }

  if (lined || id === 'kyoya' || id === 'setsuna') {
    fill('M129 115L122 150L116 163L132 170L147 164L137 163Z', '#7f3737a6')
    fill('M126 139L119 160L126 157Z', '#fff2c285')
    line('M127 144L117 163L125 167', '#4a222d', 2.1)
    line('M135 166L140 164', '#632837', 1.8)
  } else {
    fill('M129 139L120 164L132 168L127 162Z', '#78303a9e')
    line('M120 164L125 166', '#63263a', 1.85)
    dot(131,156,2.4,'#fff3cfbf')
  }

  switch (id) {
    case 'iwao':
      fill('M16 148L37 188L40 179L61 211L63 202L92 222L90 214L116 226L115 221L127 225L148 216L145 224L170 208L169 215L198 191L195 201L233 147L217 207L176 232L177 225L150 248L144 243L126 259L109 246L109 241L83 241L62 222L67 217L36 204Z', ink)
      fill('M74 177Q122 188 181 171Q156 195 90 187Z',ink)
      fill('M85 181Q125 189 168 178Q135 192 95 185Z','#ffebce')
      line('M74 170L69 181M181 172L186 183','#753338',2.2)
      line('M30 160L74 144M40 144L62 163','#8c3632',3.3)
      line('M39 159L70 147M45 150L61 164','#f2ad7c',1.7)
      for (let i=0;i<10;i++) {
        const x = 82 + 10*i
        line(`M${x} ${229-Math.abs(125-x)*.21}l-2 7`,'#a8796766',1.55)
      }
      break
    case 'setsuna':
      fill('M101 190L121 185L151 188L126 189Z','#562733')
      line('M103 189L125 187L149 189','#351e2a',2.3)
      line('M97 144L72 149M158 144L179 147','#884043ad',1.45)
      break
    case 'lara':
      dot(59, 154, 2.65, '#431728')
      fill('M98 181L119 179L127 182L134 180L157 186L135 193L117 191Z','#9e273bde')
      line('M98 181Q127 187 157 185','#4e162c',2.5)
      line('M121 189L133 190','#ffccae',1.8)
      break
    case 'tsumugi':
      fill('M108 186Q128 181 147 185L138 192L118 192Z','#552330')
      line('M116 187L137 186','#ffead4',2.1)
      line('M116 110L122 116M139 110L134 115','#7c373199',1.8)
      break
    case 'raizo':
      fill('M86 189L94 182L91 182L105 175L127 172L155 176L164 183L163 179L172 191L145 181L149 185L128 179L108 185L112 181Z',ink)
      fill('M89 204L111 219L121 216L118 208L129 209L137 207L135 215L144 217L169 202L152 227L151 220L130 257L113 225L115 232Z',ink)
      line('M101 192L128 188L156 192',ink,3.4)
      line('M118 94L124 115M138 94L133 112','#713538',2)
      break
    case 'kyoya':
      line('M97 191L122 185L156 187','#43202c',3.4)
      line('M186 143L206 157M182 167L217 126','#7e3835',2.4)
      line('M189 143L205 154M191 162L218 131','#edb585',1.45)
      line('M82 146L94 143M161 143L173 146','#72332f8a',1.8)
      break
    case 'mizuki':
      fill('M104 184Q129 190 155 183Q128 197 104 184Z','#a245508c')
      line('M104 184Q129 190 155 183','#63303a',2.85)
      line('M124 191H132','#ffddbeaa',1.9)
      break
    case 'haruki':
      fill('M82 179Q131 194 174 176Q136 222 82 179Z','#562833')
      fill('M92 184Q125 194 165 182Q130 201 92 184Z','#fff8df')
      fill('M114 198Q130 191 145 197Q129 202 114 198Z','#de7665')
      line('M81 175L79 181M174 172L177 177','#813f32af',1.8)
      break
    case 'ranmaru':
      fill('M69 178Q130 193 181 167Q157 209 97 199Z',ink)
      fill('M78 183Q128 194 173 174Q146 202 99 196Z','#fff0d4')
      line('M172 163L181 167L186 178M74 174L67 180','#612736',2.1)
      line('M191 136L221 159M188 158L218 139','#7b3029',2.8)
      line('M196 137L221 157M192 158L215 142','#ffbb85',1.35)
      break
    case 'chosen':
      line('M74 96L79 117M83 145L87 160','#933a35',2.25)
      line('M81 99L84 117','#fbb88d',1.3)
      fill('M86 181Q132 194 169 172Q136 211 86 181Z','#461f2d')
      fill('M95 185Q128 194 159 180Q131 202 95 185Z','#fff5dc')
      break
  }
  if (id === 'ranmaru' || id === 'haruki' || id === 'kyoya') {
    const rough = id === 'ranmaru'
    for (const sign of [-1,1]) {
      for (let d=3; d<(rough ? 84 : 37); d+=5) {
        const start = 228 - d*d*.004 + 2*Math.sin(d*sign)
        line(`M${128+sign*d} ${start}l${-2*sign} ${rough ? 7 : 4}`,
          rough ? '#391c22b0' : '#5322348a', rough ? 1.85 : 1.4)
      }
    }
  }
  if (id !== 'haruki' && id !== 'raizo') {
    const underLip = id === 'ranmaru' ? 209 : 200
    fill(`M115 ${underLip}q11 -5 26 0l-19 2Z`, '#66253675')
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
