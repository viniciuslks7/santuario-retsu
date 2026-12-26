import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'
import { hairstyle } from './hairstyle'
export { sleeve } from './sleeves'

const gold = '#dda757'
const ink = '#282332'
const ivory = '#ead9b9'
const sides = [-1, 1]
const tau = Math.PI*2
const mantles: Partial<Record<EncounterId,string>> = {
  iwao: '#d69436', kyoya: '#774563', chosen: '#e8dcca', haruki: '#969754',
  ranmaru: '#c95229', tsumugi: '#933451',
}

type Cloth = (a: number,t: number,pad?: number) => Point

function footwear(id: EncounterId, legs: Parts, s: number, long: boolean) {
  const worn = id==='haruki' || id==='ranmaru'
  const x = s*(long ? .124 : .145)
  const turn = s*(long ? .12 : s<0 ? .32 : .17)
  const offset = long ? 0 : -s*.038
  const place = (a:number,w:number,y:number,d:number,z:number):Point => {
    const across = w*Math.sin(a), along = z+d*Math.cos(a)
    return [x + across*Math.cos(turn)+along*Math.sin(turn),y,
      offset+along*Math.cos(turn)-across*Math.sin(turn)]
  }
  // A broad toe box narrows towards the instep. The sole, upper and
  // binding share a footprint, including the planted angle of each foot.
  const toe = (a:number,t:number,pad=0):Point => {
    const h = t*t
    return place(a,.083-.022*h+pad,.037+.082*t+.033*h*(1-Math.cos(a)),
      .16-.092*h+pad,.046-.04*h)
  }
  legs.surface('#4d332b',12,2,true,(u,t)=>place(tau*u,.076+.008*t,.002+.035*t,.148+.014*t,.046),
    (_,t)=>t===.5 ? .4:1)
  legs.surface(ink,12,4,true,(u,t)=>toe(tau*u,t))
  const binding = id==='chosen' ? '#9e7450' : worn ? '#b18d58' : residents[id].lining
  for (const s of sides) {
    legs.surface(binding,4,1,false,(u,t)=>toe(s*1.43*(s>0 ? u : 1-u),
      .52-.36*Math.abs(u-.5)+.12*t,.006))
  }
  const gaiter = worn ? '#ceb17e' : id==='chosen' ? '#61515b' : '#644739'
  legs.surface(gaiter,12,4,true,(u,t)=>place(tau*u,.063+.024*t,.105+.243*t,.068+.022*t,0))
  if (long) return
  for (const j of [0,1,2]) {
    legs.surface(j===2?binding:'#493235',12,1,true,(u,v)=>{
      const a=u*tau, y=.155+.06*j+.039*Math.sin(a)*(j===0 ? 1:j===1 ? -1:0)
      return place(a,.072+.007*j,y+.019*v,.078+.008*j,0)
    })
  }
  const profile = [[.266,.087],[.31,.108],[.33,.101],[.372,worn ? .142:.125],
    [.473,worn ? .157:.132],[.616,.136],[.84,.128],[.937,.108]]
  const trousers = id==='ranmaru' ? '#933c29' : id==='chosen' ? '#3a323b' : residents[id].coat
  legs.surface(trousers,16,profile.length-1,true,(u,t)=>{
    const [y,r] = profile[Math.round(t*(profile.length-1))]
    const a=u*tau, f=r*(1+.071*Math.sin(5*a+4*t))
    return [x*(1-.39*t*t)+Math.sin(a)*f,y+.016*Math.sin(2*a+4*t),
      Math.cos(a)*f*1.1 + offset*(1-t)]
  }, (u,t)=>.86+.21*Math.sin(tau*u*5+4*t))
  if (worn && s===-1) {
    const patch = (u:number,v:number):Point=>{
      const a = (u-.5)*.94, r=.175+.003*Math.sin(a*5+1.86)
      return [-.124+r*Math.sin(a),.425+.12*v-.019*u,r*Math.cos(a)*1.11+offset*.5]
    }
    legs.surface(id==='haruki'?'#ac884a':'#71352b',6,2,false,patch)
    for (let i=0;i<4;i++) legs.surface(ivory,1,1,false,
      (u,v)=>patch(i*.246+.088+.038*u+.024*v,.93+.16*v))
  }
}

function lowerRobe(id: EncounterId, legs: Parts) {
  const { coat, lining, sash } = residents[id]
  const long = ['mizuki','tsumugi','lara','setsuna','raizo','kyoya'].includes(id)
  const worn = id === 'haruki' || id === 'ranmaru'
  const silk = id === 'lara' || id === 'mizuki' || id === 'tsumugi'
  const hem = silk ? .134 : long ? .245 : worn ? .712 : .519
  for (const s of sides) footwear(id,legs,s,long)
  // Pull the outer wrap up on the advancing leg, then fan its folds out
  // at the ankle. All the hem embroidery follows this same drape.
  const folds = id==='setsuna' ? 10 : 8
  const drape: Cloth = (a,t,pad=0) => {
    const flare = (1-t)**1.46
    const wave = Math.cos(folds*a+.5*t-1.1)
    const fold = 1 + (.016 + flare*(silk ? .048:.066))*wave
    const tilt = (.015*Math.sin(a*3)+.006*Math.sin(a*8) - Math.sin(a)*(id==='chosen' ? .08:.03))*flare
    const w=(.193+.084*(1-t)+(worn ? .041:long ? .055:.074)*flare)*fold+pad
    const d=(.146+.052*(1-t)+.049*flare)*fold+pad
    return [Math.sin(a)*w,hem+(.932-hem)*t+tilt,Math.cos(a)*d]
  }
  const wave = (u:number,t:number) => .86+.22*Math.cos(folds*tau*u+.5*t-1.1)
  legs.surface(coat,32,6,true,(u,t)=>drape(tau*u,t),wave)
  const edge = id==='raizo' ? '#936438' : id==='chosen' ? '#302839' : lining
  legs.surface(edge,32,1,true,(u,t)=>drape(tau*u,-.015+.063*t,.004),wave)
  if (silk || id==='setsuna' || id==='kyoya' || id==='raizo') {
    const thread = id==='setsuna' ? '#bfd3e9' : id==='kyoya' ? '#b47c90' : gold
    legs.surface(thread,32,1,true,(u,t)=>drape(u*tau,.058+.011*t,.004))
    for (let i=-3;i<=3;i++) {
      const a = i*.418
      if (id==='lara') {
        for (let j=0;j<3;j++) legs.surface(j===2?gold:lining,6,1,false,
          (u,v)=>drape(a+(u-.5)*.424,.074+(.104-j*.026)*Math.sin(u*Math.PI)+.011*v,.01))
      } else if (silk) {
        const height = .066+.025*Math.cos(i*1.73)
        for (let j=-1;j<=1;j++) legs.surface(id==='mizuki'?lining:'#f4c0af',1,4,false,
          (u,v)=>drape(a+j*.114*v+.092*(u-.5)*Math.sin(v*Math.PI),.09+v*(height-.02*Math.abs(j)),.01))
        legs.surface(gold,1,2,false,(u,v)=>drape(a+.051*(u-.5)*Math.sin(v*Math.PI),.078+v*.025,.011))
      } else {
        const height = id==='raizo' ? .139 : .054+.054*(i%2===0 ? 1:0)
        legs.surface(thread,6,1,false,(u,v)=>drape(a+(u-.5)*.417,.084+height*(1-2*Math.abs(u-.5))+.015*v,.014))
        if (id==='kyoya') legs.surface(thread,1,3,false,(u,v)=>drape(a+.076*(u-.5)*Math.sin(v*Math.PI),.074+v*.056,.012))
      }
    }
  }
  if (id === 'iwao') {
    for (let i=-2;i<=2;i++) for (let j=0;j<3;j++) {
      const plate = (u:number,v:number,extra=0)=>drape(i*.622+(u-.5)*.594,.166+j*.212+.201*v,.023+extra)
      legs.surface('#655055',6,2,false,plate,(_,t)=>.77+.45*t)
      for (const p of [.22,.78]) legs.surface(sash,2,2,false,
        (u,v)=>plate(p+(u-.5)*.087,.09+.88*v,.007),u=>.72+.56*Math.sin(u*Math.PI))
    }
  } else {
    const seam=(u:number,t:number,pad=0)=>drape(.47-1.02*t+.15*u,t,.009+pad)
    legs.surface(ink,1,9,false,(u,t)=>seam(.54+.46*u,t))
    legs.surface(edge,2,9,false,(u,t)=>seam(.64*u,t,.002))
  }
  const cord = id==='lara' ? '#bf3022' : id==='chosen' ? '#372c38' : sash
  for (const s of sides) {
    const short = id==='ranmaru' || id==='haruki'
    const y=short ? .797 : .704+s*.025
    const offset=id==='raizo' ? .081:0
    const x=offset+s*.072
    legs.sweep(cord,[offset,.97,.181],[offset+.121*s,.901,.211],[x,y,.231],
      silk ? .012:.023,.012,.7)
    if (silk || id==='raizo') {
      legs.limb(gold,[x,y+.014,.232],[x,y-.006,.232],.016,.015)
      legs.limb(cord,[x,y,.232],[x+.012*s,y-.09,.243],.013,.024)
    }
  }
}

function sashAndBow(id: EncounterId, body: Parts) {
  const sash = id==='chosen' ? '#483543' : residents[id].sash
  const leather = id==='kyoya'||id==='haruki'||id==='ranmaru'
  const silk = id==='lara'||id==='mizuki'||id==='tsumugi'
  const belt: Cloth = (a,t,pad=0) => {
    const tension=.007*Math.sin(12*t+2*a)
    const width=.213-.015*t+tension+pad
    const depth=.168-.006*t+tension+pad
    return [width*Math.sin(a),-.042+.159*t+.015*Math.sin(2*a+.8*t),depth*Math.cos(a)]
  }
  body.surface(sash,24,6,true,(u,v)=>belt(tau*u,v),(u,v)=>.89+.23*Math.sin(12*v+2*tau*u))
  const edge = silk ? gold : id==='setsuna' ? '#7283a3' : '#4d3033'
  for(const row of [.08,.88]) body.surface(edge,24,1,true,(u,v)=>belt(tau*u,row+v*.056,.004))
  for(const s of sides) {
    const cross = id==='lara' || id==='raizo' || id==='setsuna' || leather
    body.surface(s===1 && silk ? '#eed3a0' : ink,24,1,true,(u,v)=>{
      const a=tau*u
      return belt(a,.45+s*(cross ? .233*Math.sin(a-.21):.12)+.076*v,.009)
    })
  }
  const tie = id==='lara' ? '#bf3022' : sash
  const dx=id==='raizo' ? .081:0
  for (const s of sides) {
    body.sweep(tie,[dx,.037,.19],[dx+s*.172,.146,.18],[dx+s*.075,.028,.174],.022,.022,.77)
    body.sweep(tie,[dx+s*.075,.028,.174],[dx+s*.042,.022,.189],[dx,.048,.19],.017,.012,.79)
  }
  body.ball(tie,[dx,.042,.193],[.043,.046,.029])
  body.surface(leather ? '#b77d42' : gold,10,1,true,(u,v)=>[dx+.045*Math.sin(tau*u),.035+.014*v,.193+.031*Math.cos(tau*u)])
}

// Scarf gathers are sewn into a single drape. The front cowl descends
// over the jacket as the loose end turns over the shoulder at the back.
function mantle(id: EncounterId, scarf: string, body: Parts) {
  const wide = id==='chosen'||id==='kyoya'||id==='ranmaru'
  const high = id==='iwao'||id==='chosen'||id==='haruki'
  const reverse = id==='ranmaru'||id==='tsumugi'
  const side = reverse ? -1 : 1
  const depthAtFront = id==='chosen' ? .247 : id==='ranmaru' ? .269
    : id==='kyoya' ? .195 : id==='tsumugi' ? .211 : id==='haruki' ? .18 : .147
  const cloth: Cloth = (a,t,pad=0) => {
    const fold = .011*Math.sin(13*t+side*2*a)
    const spread = (1-t)**1.32
    const front = Math.max(0,Math.cos(a))
    const width = .094 + spread*(wide ? .243:.221) + .046*Math.sin(Math.PI*t)+fold+pad
    const rise = Math.sin(a)**2
    const sag = depthAtFront*front**1.6 + .119*Math.max(0,-Math.cos(a))
    const depth=.102 + .126*spread + .056*Math.sin(Math.PI*t)+fold+pad
    const y=.615 - (high ? .004:.012) - (1-t)*sag + .157*side*Math.sin(a)*spread*front
    const shoulder = rise * (.018*Math.sin(t*Math.PI) - .035*spread)
    // Turn over the shoulder with a flatter front so the sleeve can flex beneath it.
    const clearance=.085*rise*front*(1-t)
    return [Math.sin(a)*width, y+shoulder+.009*Math.sin(3*a+t*2)+clearance,Math.cos(a)*depth+.014+clearance]
  }
  body.surface(scarf,24,7,true,(u,t)=>cloth(tau*u,t),
    (u,t)=>.87+.27*Math.sin(13*t+side*2*tau*u))
  // Tuck the underside of the cowl against the tunic, visible in profile.
  body.surface(scarf,24,2,true,(u,t)=>{
    const [x,y,z]=cloth(tau*u,0)
    return [x*(.58+.42*t),y-.063*(1-t),z*(.54+.46*t)]
  },(_,t)=>.39+.32*t)
  for (const h of [.016,.41]) {
    body.surface(scarf,24,2,true,(u,t)=>cloth(tau*u,h+.135*t,.009+.01*Math.sin(t*Math.PI)),
      (_,t)=>.61+.59*t)
  }
  body.surface(id==='chosen' ? '#948580' : id==='tsumugi' ? '#dc8c97' : scarf,24,1,true,
    (u,t)=>cloth(tau*u,.028+.03*t,.016),()=>.69)
  if (id==='tsumugi') {
    for(let j=-9;j<=9;j++) body.surface(ivory,1,1,false,
      (u,t)=>cloth(j*.143+.08*u,.088+.016*t,.025))
  }
  if (id==='chosen') {
    // A wind-torn edge, with tufts following the same band as the fold.
    for (let i=-10;i<=10;i++) {
      const size = .052+.091*(.5+.5*Math.sin(i*2.71))
      body.surface(scarf,2,2,false,(u,v)=>cloth(i*.161+(u-.5)*v*.157,.055*v-size*(1-v),.002))
    }
    body.ball('#6d534a',cloth(.63,.15,.02),[.035,.04,.02])
    body.ball(gold,cloth(.63,.15,.035),[.02,.02,.013])
  }
}

function jacket(id: EncounterId, body: Parts) {
  const { coat,skin,lining,sash } = residents[id]
  const broad = ['iwao','ranmaru','raizo'].includes(id)
  const silk = id==='lara'||id==='mizuki'||id==='tsumugi'
  const scarf = mantles[id]
  const shoulder = broad ? .255 : .213
  // Tension gathers at the obi, wrapping diagonally up to the shoulder.
  // The neckline slopes into the neck instead of ending on an open ring.
  const folds = (a:number,h:number)=>
    Math.sin(7*a+8*h)*(1-h)**2+.37*Math.sin(15*h-3*a)*Math.sin(h*Math.PI)
  const shell: Cloth = (a,t,pad=0) => {
    const h=Math.max(0,Math.min(1,t))
    const chest = Math.exp(-(((h-.572)*4.75)**2))
    const shoulderLine=Math.max(0,(h-.78)/.22)**2
    const width=.188+(shoulder-.188)*(.5-.5*Math.cos(h*Math.PI))
      - (silk ? .036 : .019)*Math.sin(Math.PI*h)**2*(1-h)**1.4
      - (shoulder-.102)*shoulderLine
    const depth=.142+chest*(id==='lara' ? .077 : silk ? .039:.037) - .044*shoulderLine
    const fold=1+.047*folds(a,h)
    const z=(id==='lara' ? .028:.005)*chest
    return [(width*fold+pad)*Math.sin(a),.589*t,(depth*fold+pad)*Math.cos(a)+z]
  }
  body.surface(coat,24,12,true,(u,v)=>shell(tau*u,v),
    (u,v)=>.93+.27*folds(tau*u,v))
  body.limb(skin,[0,.47,0],[0,.692,0],.1,.075)
  if (id!=='iwao') {
    const open = id==='raizo'||id==='ranmaru' ? .505 : .64
    body.surface(skin,8,6,false,(u,v)=>shell((u-.5)*1.65*v,open+(1-open)*v,.005),
      (_,v)=>1-.18*v**3)
    const collar = silk ? '#f2c899' : id==='setsuna' ? '#e4dfd5' : id==='raizo' ? '#ae8148' : '#9c8272'
    for (const s of sides) {
      const inner = s<0
      const start = inner ? open-.088 : .191
      const band = (u:number,v:number,pad=0) => {
        const t=start+(1-start)*v
        const a=s*(.6*(t-open)/(1-open)+.233*t**10+u)
        return shell(a,t,((inner ? .014:.023)+pad)*Math.min(1,14*(t-.184)))
      }
      const cloth = id==='setsuna' ? '#7987a5' : inner&&id==='raizo' ? lining : coat
      const width=id==='setsuna' ? .39:.285
      body.surface(collar,2,10,false,(u,v)=>band((s*u+(inner?1:0))*.12-.047,v))
      body.surface(cloth,4,10,false,(u,v)=>band(.033+(s*u+(inner?1:0))*width,v,.006),
        u=>.62+.62*Math.sin(u*Math.PI))
      body.surface(silk?gold:ink,1,10,false,(u,v)=>band(.04+width+s*u*.037,v,.009))
    }
    // Painterly creases run from the seam into the gathered fabric.
    for (const s of sides) for (const j of [0,1]) {
      body.surface(coat,3,5,false,(u,v)=>{
        const h=.233+.13*j+v*(.167+.068*j)
        const a=s*(.35+1.07*v)+(u-.5)*.151*Math.sin(Math.PI*v)
        return shell(a,h+(u-.5)*.086*Math.sin(Math.PI*v),.01)
      },u=>.42+.69*u)
    }
    if (id==='raizo' || id==='mizuki' || id==='haruki') {
      const leather=id==='haruki'
      const width=leather ? .156 : id==='raizo' ? .63:.526
      const crossing = (u:number,v:number,pad=0)=>{
        const a=(leather ? .457:id==='mizuki' ? .187:-.235)-1.15*v+width*(u-.5)
        return shell(a,.161+.812*v,.006+.049*Math.sin(v*Math.PI)+pad)
      }
      body.surface(leather?'#684327':lining,6,9,false,crossing,
        (u,v)=>.88+.24*Math.sin(3*Math.PI*u+v))
      body.surface(leather?'#d8b273':id==='raizo'?'#ab571e':'#d5deb1',1,9,false,
        (u,v)=>crossing(.877+.087*u,v,.004))
      if (leather) body.block(gold,crossing(.5,.484,.008),[.051,.018,.022],[0,0,.47])
    }
  } else {
    for(let i=0;i<4;i++){
      const plate=(u:number,v:number,pad=0)=>shell((u-.5)*2.62,.211+i*.155+v*.138,.032+pad)
      body.surface('#6e5959',14,3,false,plate,(_,t)=>.76+.42*t)
      body.surface(ink,14,1,false,(u,v)=>plate(u,v*.133,.003))
      for(const p of [.17,.38,.62,.83]){
        body.surface(sash,2,2,false,(u,v)=>plate(p+(u-.5)*.036,.19+.79*v,.008),
          u=>.66+.77*Math.sin(u*Math.PI))
        body.surface(gold,2,2,false,(u,v)=>plate(p+(u-.5)*.038,.12+.21*v,.012))
      }
    }
  }
  sashAndBow(id,body)
  if (scarf) mantle(id,scarf,body)
}

export function outfit(id: EncounterId) {
  const { hair } = residents[id]
  const legs = new Parts(), body = new Parts(), head = new Parts(), train = new Parts()
  lowerRobe(id,legs)
  jacket(id,body)
  hairstyle(id,head,train)
  const scarf = mantles[id]
  if (scarf) {
    const reach = id==='chosen'||id==='kyoya' ? .713 : .455
    const length = id==='chosen' ? .086 : id==='iwao' ? .037 : .014
    const edge = id==='chosen' ? '#92817b' : id==='tsumugi' ? '#d38994' : id==='iwao' ? '#ffbc51' : scarf
    const drift = id==='ranmaru' || id==='haruki' ? -1:1
    const spread = id==='chosen' || id==='iwao' ? .419 : .282
    // Short mantles fold under the leather saddle. Long scarves stream past it.
    const fall = id==='iwao' || id==='haruki' || id==='ranmaru' ? .161 : .275
    const cloth=(u:number,v:number,offset=0):Point=>{
      const span=u-.5, t=1-v
      const fold=Math.sin(5*Math.PI*u+3*t)
      const cut=(length*Math.cos(7*Math.PI*u)+.03*Math.sin(4*Math.PI*u))*t**3
      return [span*(.232*(1-t)+spread*t)+drift*.254*t**1.6,-t*reach+span*.102*t+cut,
        -fall*t**1.09+(.012+.021*t)*fold-.019+offset]
    }
    train.surface(scarf,20,6,false,(u,v)=>cloth(1-u,v),(u,t)=>.85+.24*Math.sin(5*Math.PI*(1-u)+3*(1-t)))
    train.surface(edge,20,1,false,(u,v)=>cloth(1-u,.013+.035*v,-.004))
  }
  return {
    legs: legs.merge(), body: body.merge(), head: head.merge(),
    train: scarf || hair==='tail' || hair==='long' ? train.merge() : null,
  }
}
