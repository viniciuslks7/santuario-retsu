import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'

const brass = '#e9b85f', silver = '#decebe'
const hairTone: Record<EncounterId,string> = {
  iwao: '#30242a', setsuna: '#22283a', lara: '#342029', tsumugi: '#3a2334',
  raizo: '#2b1f24', kyoya: '#332331', mizuki: '#192836', haruki: '#3c2824',
  ranmaru: '#271f23', chosen: '#483740',
}

// Follow the full 3D tangent, so a lock sweeping behind the ear has the
// same thickness at the temple and the nape. The narrow band of ink and
// broken gleam are vertex colours on the curl itself, also visible in profile.
function strand(parts: Parts, dye: string, a: Point, b: Point, c: Point,
  width: number, depth: number, gleam: number) {
  const large = width > .038
  const slices = large ? 8 : width < .018 ? 4 : 6
  const rings = large ? 5 : 4
  const shine = dye === silver ? .46 : gleam
  const side = a[0] < 0 ? 1 : -1
  const rows = Array.from({ length: rings+1 }, (_,i) => {
    const t = i/rings, h = 1-t
    const dx = h*(b[0]-a[0]) + t*(c[0]-b[0])
    const dy = h*(b[1]-a[1]) + t*(c[1]-b[1])
    const dz = h*(b[2]-a[2]) + t*(c[2]-b[2])
    const xy = Math.hypot(dx,dy) || 1e-5, len = Math.hypot(xy,dz)
    const x = dx/xy, y = dy/xy
    const taper = .32*h*h + 3.53*h*t + .012*t*t
    return {
      px:a[0]*h*h + 2*b[0]*h*t + c[0]*t*t,
      py:a[1]*h*h + 2*b[1]*h*t + c[1]*t*t,
      pz:a[2]*h*h + 2*b[2]*h*t + c[2]*t*t,
      x, y, slope:dz/len, lift:xy/len, taper,
    }
  })
  parts.surface(dye,slices,rings,true,(u,t) => {
    const r = rows[Math.round(t*rings)]
    const w = width*r.taper*Math.cos(2*Math.PI*u)
    const d = depth*r.taper*Math.sin(2*Math.PI*u)
    return [r.px-r.y*w-r.x*r.slope*d, r.py+r.x*w-r.y*r.slope*d, r.pz+r.lift*d]
  }, (u,t) => {
    const angle = (u-.025*side)*2*Math.PI
    const crest = Math.abs(Math.sin(angle))
    const band = Math.max(0,1-6*Math.abs(t-.464-.084*side*Math.cos(angle)))
    return .43 + .58*crest + band*shine*crest**3
  })
}

function templeFlower(head: Parts, x: number, y: number, z: number, color: string) {
  for (let i=0;i<5;i++) {
    const a = i*Math.PI*.4
    head.ball(color,[x+.024*Math.sin(a),y+.024*Math.cos(a),z],[.015,.022,.011],[0,0,-a])
  }
  head.ball(brass,[x,y,z+.009],[.012,.012,.01])
}

// The brow and side locks turn with the skull. Long tresses share the wind
// pivot behind the shoulders, never the projected facial texture.
export function hairstyle(id: EncounterId, head: Parts, train: Parts) {
  const { hair, skin, lining } = residents[id]
  const base = hairTone[id]
  const lock = (a: Point,b: Point,c: Point,w: number, color = base) =>
    strand(head,color,a,b,c,w,Math.min(.045,w*.68),id === 'chosen' ? 2.6 : 6.8)
  const crop = id === 'ranmaru'
  // One continuous scalp, tucked into the face at the temples. At the rear
  // the same rings taper to the nape. Vary the comb direction at the part.
  head.surface(base,20,7,true,(u,v) => {
    const a = Math.PI*2*u
    const front = Math.max(0,Math.cos(a))
    const hairline = -1.02 + 1.48*front**1.5 + .042*Math.sin(7*a)
    const elevation = hairline+(1.57-hairline)*v
    const radius = Math.cos(elevation)*(1-.09*(1-v)**12)
    const width = (crop ? .181 : .198)*radius
    return [width*Math.sin(a), .034+(crop ? .182 : .213)*Math.sin(elevation), -.045+.2*Math.cos(a)*radius]
  }, (u,v) => .65+.31*Math.cos(u*16*Math.PI+v*5)+1.45*(1-Math.abs(v-.68))**6)
  for (const s of [-1,1]) {
    head.ball(skin,[s*.165,-.023,.001],[.031,.048,.024])
    lock([s*.123,.122,.05],[s*.18,.044,.077],[s*.159,-.063,.057],.037)
    if (['tsumugi','mizuki','lara','chosen'].includes(id)) {
      head.limb(brass,[s*.181,-.045,.024],[s*.181,-.098,.024],.004,.004)
      head.ball(lining,[s*.181,-.103,.024],[.011,.021,.011])
    }
    // Graduated locks wrap the back of the skull rather than stopping
    // at the silhouette visible from the front.
    for (let i=0;i<2;i++) {
      const x = .055+.07*i
      lock([s*x*.63,crop ? .147 : .178,-.13],[s*(x+.068),.057,-.286+.059*i],
        [s*(x+.017),-.154+.031*i,-.137+.027*i],crop ? .029 : .038)
    }
  }

  if (hair !== 'tail' && hair !== 'long') {
    lock([-.04,crop ? .126 : .168,-.138],[.033,.079,-.306],[-.019,-.146,-.173],.036)
  }

  if (id === 'haruki') {
    // Compact curls with off-axis hooks and loose tips.
    for (let i=0;i<13;i++) {
      const a = i*.34-.45, x = .162*Math.cos(a), y = .16*Math.sin(a)
      const turn = i%2 ? 1 : -1
      lock([x*.58,.041+y*.72,.032],[x*1.53+.047*turn,.04+y*1.60,.061],
        [x*1.11-.039*turn,.01+y*1.26,.087],.049)
    }
    for (const s of [-1,1]) {
      lock([s*.106,.132,.031],[s*.237,.22,-.061],[s*.179,.039,-.136],.036)
      lock([s*.134,.054,.038],[s*.27,.101,-.056],[s*.187,-.092,-.083],.038)
      lock([s*.046,.162,.036],[s*.117,.321,-.035],[s*.153,.138,-.051],.037)
    }
    for (let i=-2;i<=2;i++) {
      const x = i*.057, d = 1-Math.abs(x)*2.2
      lock([x+.01,.186*d,.085*d],[x+.093,.164*d,.246*d],
        [x-.021,(.051+.019*Math.sin(i*3.7))*d,.181*d],.047)
    }
    lock([.034,.132,.154],[-.055,.075,.225],[.012,.012,.178],.022)
    lock([-.02,.197,.059],[-.14,.245,.18],[-.16,.064,.129],.028)
  } else if (crop) {
    // Short broken fringe below a swept-back crest.
    for (let i=-4;i<=4;i++) {
      const x=i*.036, y=.116-x*x*1.4
      const z=.136-x*x*2.63
      lock([x,y,z],[x+.03,y+.087,z+.015],
        [x*1.19+.058,y+.112-.028*Math.cos(i*3.2),-.054],.039)
      lock([x,y+.018,z],[x-.009,y-.007,z+.042],
        [x-.022,y-.068+.014*Math.sin(i*3),z+.025],.024)
    }
    for (const s of [-1,1]) {
      for (let j=0;j<4;j++) {
        const y=.047+.038*j
        lock([s*.112,y,.02],[s*.184,y+.017,-.017],
          [s*(.22-.011*j),y+.052,-.106-.026*j],.027)
      }
    }
  } else if (id === 'chosen' || id === 'kyoya') {
    const chosen = id === 'chosen'
    // Chosen's white lock arcs clear of the eye. Kyoya's dark sweep
    // combs back on the right and opens out in the opposite direction.
    for (const s of [-1,1]) {
      const short = s>0 && !chosen
      for (let j=0;j<4;j++) {
        const y=.146-j*.064
        const length = short ? .171 : .242+.037*Math.sin(j*2)
        lock([s*.117,y*.58,-.048],[s*(short ? .203 : .23),y+.086,.008],
          [s*length-.022,y-.015-.03*j,-.074-.025*j],.045)
      }
      lock([s*.159,.132,.068],[s*(short ? .189 : .257),-.022,.122],
        [s*.146,short ? -.045 : chosen ? -.168 : -.126,.103],.031)
      if (!short) lock([s*.124,.166,.062],[s*.22,.034,.173],[s*.153,-.093,.087],.015)
    }
    lock([.08,.157,.077],[.016,.317,.135],[-.197,.11,.122],.048)
    lock([.048,.176,.089],[.146,.291,.094],[.228,.045,.056],.048)
    lock([.055,.183,.092],[.154,.174,.184],[.181,-.016,.09],.038)
    lock([.071,.19,.082],[.048,.107,.22],[.128,.048,.137],.027)
    lock([.061,.191,.079],[-.025,.129,.231],[-.217,.023,.112],.057)
    const streak = chosen ? silver : '#392837'
    lock([.065,.195,.117],[-.033,.139,.293],[-.263,.045,.112],.028,streak)
    lock([.063,.192,.119],[-.012,.132,.24],[-.087,.046,.17],.017,streak)
    if (chosen) {
      lock([-.114,.097,.136],[-.254,.03,.173],[-.285,-.081,.042],.032)
      lock([-.136,-.004,-.083],[-.265,-.095,.012],[-.22,-.214,.021],.044)
      lock([.032,.19,.006],[.134,.334,.064],[.201,.212,.042],.012)
      lock([.032,.16,.032],[-.164,.285,.148],[-.291,.129,.03],.023)
      lock([.146,.091,-.029],[.249,.006,-.049],[.205,-.146,.044],.032)
    } else {
      lock([.041,.153,.129],[-.092,.118,.21],[-.148,-.059,.122],.017)
      lock([-.144,.095,.036],[-.274,-.096,.086],[-.214,-.228,.079],.036)
      lock([-.135,.115,.076],[-.258,.034,.049],[-.314,.051,.003],.028)
      lock([.052,.165,.09],[-.131,.289,.159],[-.266,.109,.098],.026)
    }
  } else {
    const part = id === 'tsumugi' ? .054 : id === 'lara' ? .033 : id === 'setsuna' ? -.032 : .012
    for (const s of [-1,1]) {
      for (let i=0;i<3;i++) {
        const d=i*.023
        lock([part+s*d,.174+d,.083-d],[part+s*(.123+d),.173+d*.59,.203-d],
          [s*(.166+d*.54),.018+d,.058-d],.041)
      }
      if (hair === 'long' || hair === 'tail' || id === 'lara') {
        const length = id === 'lara' ? .19 : hair === 'long' ? .388 : .169
        lock([s*.117,.13,.119],[s*.222,-.025,.092],[s*.144,-length,.158],
          hair === 'long' ? .021 : .01)
      }
    }
    if (hair === 'bob') {
      for (const s of [-1,1]) {
        for (let j=0;j<5;j++) {
          const bias = s < 0 ? .012 : -.021
          lock([s*(.116+j*.006),.112,-.016*j],[s*(.244+bias),.022+j*.012,.143-j*.055],
            [s*(.147+bias+.022*Math.sin(j)),-.142-bias-.021*Math.cos(j*3),.084-j*.055],.042)
        }
      }
      for (let j=-3;j<=2;j++) {
        const x=j*.037
        lock([x+.047,.176,.083],[x+.022,.111,.197],[x-.017,.043+Math.cos(x*70)*.016,.17-x*x*2],.022)
      }
      templeFlower(head,.177,.042,.126,'#cf4360')
      head.sweep('#c5466a',[.174,.037,.116],[.202,-.039,.139],[.204,-.111,.102],.013,.008,.8)
      head.limb(brass,[.193,.021,.134],[.202,-.04,.137],.003,.002)
    }
    if (id === 'setsuna' || id === 'mizuki') {
      const garden = id === 'mizuki'
      lock([part,.174,.116],[part-.046,.09,.201],[part-.013,.034,.165],.011)
      lock([part,.185,.122],[part+.061,.129,.193],[.077,.043,.157],.013)
      for (const s of [-1,1]) {
        const reach = garden && s<0 ? .28 : .215
        lock([part,.19,.069],[s*.148,.271,.139],[s*reach,-.064,.057],.027)
        lock([s*.104,.136,.112],[s*(reach+.046),.05,.152],
          [s*(reach-.025),garden ? -.133 : -.108,.061],.01)
      }
      if (!garden) lock([-.082,.089,.163],[-.199,.019,.156],[-.237,-.079,.071],.014)
    }
    if (hair === 'knot') {
      const lady = id === 'lara', guard = id === 'iwao'
      const x = lady ? -.056 : guard ? -.064 : -.013
      const y = lady ? .243 : guard ? .236 : .273
      const radius = guard ? .083 : .112
      head.surface(base,16,6,true,(u,v) => {
        const angle = 2*Math.PI*u+.82*v, r = Math.sin(.008+v*3.126)
        return [x+radius*r*Math.sin(angle),y-.096*Math.cos(v*Math.PI),-.127+.11*r*Math.cos(angle)]
      },(u,v) => (.91+.48*Math.cos(16*Math.PI*u))*(1+1.07*v))

      head.limb(brass,[x,y-.049,-.112],[x,y-.034,-.114],radius+.009,radius+.007)
      if (lady) {
        lock([x-.085,y-.035,-.116],[x-.121,y+.083,-.044],[x+.089,y+.038,-.063],.025)
        lock([x+.081,y-.025,-.135],[x+.112,y+.082,-.19],[x-.072,y+.051,-.189],.023)
        head.limb(brass,[-.193,.179,-.078],[.179,.315,-.093],.006,.008)
        templeFlower(head,-.166,.169,.04,'#c33526')
        for (let j=0;j<3;j++) {
          const tx=-.168-j*.013
          head.limb(brass,[tx,.163,.044],[tx,.067-j*.023,.034],.003,.003)
          head.ball(j===1 ? '#d34226' : brass,[tx,.067-j*.023,.034],[.009,.012,.009])
        }
        lock([-.01,.187,.079],[-.189,.229,.137],[-.213,-.016,.103],.023)
        lock([.03,.182,.101],[.224,.148,.168],[.18,-.037,.145],.014)
      } else {
        for (let j=-2;j<=2;j++) {
          const bias=j*.032
          if (guard) lock([x,y-.019,-.118],[x-.154,y+.13+bias,-.157+bias],
            [-.218-bias,y-.011+bias,-.132+bias],.025)
          else lock([x+bias*.61,y-.018,-.129],[x+2*bias-.032,y+.171,-.186+bias],
            [x+2.81*bias-.058,y+.041-bias*.48,-.117+bias],.024)
        }
        for (const s of [-1,1]) {
          lock([s*.101,.148,.068],[s*.174,.179,.145],[s*.253,.059,.029],.018)
          lock([s*.121,.066,.047],[s*.223,.088,-.006],[s*.221,-.045,-.134],.019)
          lock([s*.128,.021,-.078],[s*.163,-.07,-.119],[s*.223,-.057,-.149],.024)
          if (!guard) {
            lock([s*.053,.167,.095],[s*.142,.093,.18],[s*.126,-.017,.113],.011)
            lock([x,.24,-.129],[s*.149,.383,-.113],[s*.155,.268,-.105],.016)
          }
        }
      }
    }
  }

  if (hair === 'long' || hair === 'tail') {
    const waterfall = hair === 'long'
    const drop = waterfall ? .89 : .54
    const sweep = id === 'kyoya' ? -.309 : waterfall ? .181 : -.209
    for (let i=-3;i<=3;i++) {
      const x = i*(waterfall ? .05 : .014)
      const end: Point = [x*1.5+sweep,-drop+.087*Math.sin(i*2.45+1),-.204+.026*Math.cos(i)]
      strand(train,base,[x*.71,.315,-.001],[x*1.7,-drop*.57,-.17],
        end,waterfall ? .062 : .047,.046,2.44)
    }
    if (!waterfall) {
      // Ribbon behind the nape, also turning with the tail in the wind.
      const tie = id === 'setsuna' ? '#49557d' : lining
      train.limb(tie,[-.034,.052,-.092],[-.043,.022,-.103],.073,.081)
      for (const s of [-1,1]) train.sweep(tie,[-.069,.039,-.126],[-.23,.014*s,-.178],
        [-.245,-.134+.074*s,-.115],.018,.008,.46)
    }
  }
}
