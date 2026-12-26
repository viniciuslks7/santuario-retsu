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
  iwao: '#d69436', kyoya: '#835071', chosen: '#e8dcca', haruki: '#929350',
  ranmaru: '#c95229', tsumugi: '#933451',
}

function lowerRobe(id: EncounterId, legs: Parts) {
  const { coat, lining, sash } = residents[id]
  const long = ['mizuki','tsumugi','lara','setsuna','raizo','kyoya'].includes(id)
  const worn = id === 'haruki' || id === 'ranmaru'
  const silk = id === 'lara' || id === 'mizuki' || id === 'tsumugi'
  const hem = silk ? .134 : long ? .245 : worn ? .712 : .519
  const trousers = id === 'ranmaru' ? '#933c29' : id === 'chosen' ? '#3a323b' : coat
  for (const s of sides) {
    const x = s*.142
    legs.ball(ink,[x,.075,.043],[.082,.068,.156],[0,s*.11,0])
    legs.ball('#3b2b2b',[x,.029,.052],[.086,.021,.156],[0,s*.11,0])
    legs.limb('#4c3734',[x,.079,0],[x,.331,0],.069,.087)
    for (let j=0;j<4;j++) {
      const y=.116+j*.041, r=.076+j*.004
      legs.limb(worn?'#c0a477':'#795641',[x,y,0],[x,y+.042,0],r,r+.006)
    }
    if (long) continue
    legs.surface(worn?'#795543':'#bd8f60',14,1,true,(u,v)=>{
      const a = u*tau
      return [x+.089*Math.sin(a),.178+.038*Math.sin(2*a)+.021*v,.089*Math.cos(a)]
    })
    // Loose, tucked trousers flare at the knee, more pronounced on travellers.
    const profile = [[.26,.09],[.301,.111],[.33,.108],[.372,worn ? .146:.121],
      [.473,worn ? .159:.129],[.618,.139],[.84,.133],[.927,.108]]
    legs.surface(trousers,18,profile.length-1,true,(u,t)=>{
      const [y,r] = profile[Math.round(t*(profile.length-1))]
      const a=u*tau, f=r*(1+.053*Math.sin(6*a+3*t))
      return [x*(1-.39*t*t)+Math.sin(a)*f,y+.012*Math.sin(2*a+4*t),Math.cos(a)*f*1.1]
    }, (u,t)=>.88+.16*Math.sin(tau*u*6+3*t))
    if (worn && s===-1) {
      const patch = (u:number,v:number):Point=>{
        const a = (u-.5)*.968
        const r = .171 + .008*Math.sin(a*6+1.86)
        return [-.116 + r*Math.sin(a),.425+.12*v-.019*u,r*Math.cos(a)*1.11]
      }
      legs.surface(id==='haruki'?'#a48149':'#6d352b',8,2,false,patch)
      for (let i=0;i<4;i++) legs.limb(ivory,patch(i*.26+.05,.921),patch(i*.26+.08,1.074),.003,.003)
    }
  }
  // The overlap opens a little at the ankle. All decorative bands sample
  // exactly the same folds as the underlying garment.
  const folds = id==='setsuna' ? 12 : 8
  const drape = (a: number,t: number,pad=0): Point => {
    const flare = (1-t)**1.42
    const wave = Math.cos(folds*a+.55*t)
    const fold = 1 + (.014 + flare*(silk ? .043:.066))*wave
    const tilt = (.013*Math.sin(a*3)+.006*Math.sin(a*8) - Math.sin(a)*(id==='chosen' ? .071:.023))*flare
    const w=(.194+.078*(1-t)+(worn ? .031:.073)*flare)*fold+pad
    const d=(.146+.052*(1-t)+.049*flare)*fold+pad
    return [Math.sin(a)*w,hem+(.932-hem)*t+tilt,Math.cos(a)*d]
  }
  const wave = (u:number,t:number) => .86+.17*Math.cos(folds*tau*u+.55*t)
  legs.surface(coat,32,6,true,(u,t)=>drape(tau*u,t),wave)
  const edge = (id==='raizo'||id==='kyoya'||id==='chosen') ? '#3e323d' : lining
  legs.surface(edge,32,1,true,(u,t)=>drape(tau*u,-.015+.063*t,.003),wave)
  if (silk) {
    legs.surface(gold,32,1,true,(u,t)=>drape(u*tau,.058+.009*t,.003))
    for (let i=-3;i<=3;i++) {
      const a = i*.418
      if (id==='lara') {
        // Three nested arcs recall the gold wave brocade on her sleeves.
        for (let j=0;j<3;j++) legs.surface(j===2?gold:lining,6,1,false,
          (u,v)=>drape(a+(u-.5)*.424,.074+(.104-j*.026)*Math.sin(u*Math.PI)+.011*v,.008))
      } else {
        for (let j=-1;j<=1;j++) legs.surface(id==='mizuki'?lining:'#f4c0af',4,4,false,
          (u,v)=>drape(a+j*.095*v+.081*(u-.5)*Math.sin(v*Math.PI),.091+v*(.08-.026*Math.abs(j)),.008))
      }
    }
  }
  if (id === 'iwao') {
    for (let i=-2;i<=2;i++) for (let j=0;j<3;j++) {
      const plate = (u:number,v:number,extra=0)=>drape(i*.622+(u-.5)*.594,.166+j*.212+.201*v,.023+extra)
      legs.surface('#5f5158',6,2,false,plate)
      for (const p of [.22,.78]) legs.limb(sash,plate(p,.09,.003),plate(p,.97,.003),.006,.006)
    }
  } else {
    // Diagonal wrap seam from ankle to waist.
    legs.surface(ink,1,9,false,(u,t)=>drape(.36-.91*t+.051*u,t,.006))
    legs.surface(edge,2,9,false,(u,t)=>drape(.29-.91*t+.077*u,t,.006))
  }
  const cord = id === 'lara' ? '#bf3022' : sash
  for (const s of sides) {
    legs.sweep(cord,[0,.971,.183],[.119*s,.924,.211],[.074*s,.701,.231],
      silk ? .013:.026,.013,.63)
    if (silk || id==='raizo') {
      legs.limb(gold,[s*.074,.713,.232],[s*.074,.693,.232],.016,.015)
      legs.limb(cord,[s*.074,.698,.232],[s*.075,.609,.243],.013,.024)
    }
  }
}

function jacket(id: EncounterId, body: Parts) {
  const { coat,skin,lining,sash } = residents[id]
  const broad = ['iwao','ranmaru','raizo'].includes(id)
  const silk = id==='lara'||id==='mizuki'||id==='tsumugi'
  const scarf = mantles[id]
  const shoulder = broad ? .253 : .213
  // Sample the fitted shell at a specific height, including the lapels, so
  // the underlayer, edge piping and top fold follow one continuous surface.
  const shell = (a:number,t:number,pad=0):Point => {
    const h = Math.min(1,Math.max(t,0))
    const rib = Math.sin(Math.PI*h)
    const shape = Math.exp(-(((h-.62)*5)**2))
    const width = .183+(.5-.5*Math.cos(h*Math.PI))*(shoulder-.183)-.041*h**13
      - (silk ? .032:.012)*rib*rim(h)
    const depth = .138 + shape*(id==='lara' ? .077:silk ? .038:.031) - .041*h**9
    const fold = 1 + .024*rim(h)*Math.sin(8*a+6*h)
    return [(width*fold+pad)*Math.sin(a),.562*t,
      (depth*fold+pad)*Math.cos(a)+(id==='lara' ? .028:.002)*shape]
  }
  function rim(h:number){ return Math.max(0,1-Math.abs(h-.25)*2.3) }
  body.surface(coat,28,10,true,(u,v)=>shell(tau*u,v),
    (u,v)=>.98+.17*Math.sin(8*tau*u+6*v)*rim(v))
  body.limb(skin,[0,.451,0],[0,.698,0],.115,.077)
  if (id!=='iwao') {
    const open = id==='raizo'||id==='ranmaru' ? .47 : .61
    body.surface(skin,8,6,false,(u,v)=>{
      const [x,y,z] = shell((u-.5)*1.16*v,open+(1-open)*v,.006)
      return [x,y+.021*v**6*Math.sin(Math.PI*u),z+.004*v**4]
    },(_,v)=>1-.11*v**4)
    const collar = silk ? '#f2c899' : id==='setsuna' ? '#c2c3c9' : id==='raizo' ? '#93693a' : '#85746e'
    for (const s of sides) {
      const inner = s<0
      const band = (u:number,v:number,pad=0) => {
        const t = (inner?open-.091:.166)+(inner?1.103-open:.846)*v
        const a = s*(.605*(t-open)/(1-open)+u)
        return shell(a,t,(inner ? .012:.022)+pad)
      }
      body.surface(collar,2,9,false,(u,v)=>band(s*u*.113,v))
      body.surface(inner&&id==='raizo'?lining:id==='setsuna'?lining:coat,5,9,false,
        (u,v)=>band(.173+s*(u-.5)*.294,v,.004),(u)=>.63+.49*Math.sin(u*Math.PI))
      body.surface(silk?gold:ink,1,9,false,(u,v)=>band(.309+s*u*.04,v,.006))
    }
    if (id==='raizo') {
      body.surface(lining,7,8,false,(u,v)=>shell(-1.37*v+.41*(u-.5),.216+.732*v,.037),
        (u,v)=>.88+.24*Math.sin(3*Math.PI*u+v))
    }
  } else {
    for(let i=0;i<4;i++){
      const plate=(u:number,v:number,pad=0)=>shell((u-.5)*2.62,.228+i*.155+v*.132,.028+pad)
      body.surface('#68575a',18,3,false,plate)
      body.surface(ink,18,1,false,(u,v)=>plate(u,v*.112,.002))
      for(const p of [.17,.38,.62,.83]){
        body.limb(sash,plate(p,.19,.009),plate(p,.98,.009),.008,.008)
        body.ball(gold,plate(p,.18,.012),[.009,.008,.009])
      }
    }
  }
  const belt=(a:number,t:number,pad=0):Point => [
    (.211-.011*t+pad)*Math.sin(a),
    -.042 + .157*t + .012*Math.sin(2*a+.8*t),
    (.169-.008*t+pad)*Math.cos(a),
  ]
  body.surface(sash,32,5,true,(u,v)=>belt(tau*u,v),(u,v)=>.89+.19*Math.sin(13*v+2*tau*u))
  for(const row of [.12,.39,.89]) {
    body.surface(row===.39?ink:gold,32,1,true,(u,v)=>belt(tau*u,row+v*.045,.004))
  }
  const tie = id==='lara' ? '#bf3022' : sash
  for (const s of sides) {
    body.sweep(tie,[0,.037,.19],[s*.164,.146,.18],[s*.075,.036,.174],.022,.022,.77)
    body.sweep(tie,[s*.075,.036,.174],[s*.042,.024,.189],[0,.048,.19],.017,.012,.79)
  }
  body.ball(tie,[0,.042,.193],[.043,.046,.029])
  body.limb(gold,[0,.033,.192],[0,.047,.192],.042,.043)
  if (scarf) {
    const large = id==='chosen'||id==='kyoya'||id==='tsumugi'
    const cloth = (a:number,t:number,offset=0):Point=>{
      const wave = .021*Math.sin(a*3-t*5)
      const drop = (1-t)**1.73
      const width = .157+drop*(large ? .176:.138)+.046*Math.sin(t*3.3)+offset
      const depth = .139+drop*.074+.053*Math.sin(t*3.1)+offset
      return [Math.sin(a)*width,.423+.172*t+wave+.078*Math.sin(a+.46)*drop,
        Math.cos(a)*depth+.035]
    }
    body.surface(scarf,24,8,true,(u,t)=>cloth(tau*u,t),
      (u,t)=>.9+.18*Math.sin(t*13+tau*u))
    for (const h of [.06,.48]) {
      body.surface(scarf,24,2,true,(u,t)=>cloth(tau*u,h+.111*t,.013+.012*Math.sin(t*Math.PI)),
        (_,t)=>.51+.7*t)
    }
    if (id==='chosen' || id==='ranmaru') {
      body.surface(scarf,4,9,false,(u,v)=>shell(1.396-2.44*v+.31*(u-.5),.587+v*.31+.13*(u-.5),.044),
        (u,v)=>.81+.27*Math.sin(6*u+3*v))
    }
  }
}

export function outfit(id: EncounterId) {
  const { hair } = residents[id]
  const legs = new Parts(), body = new Parts(), head = new Parts(), train = new Parts()
  lowerRobe(id,legs)
  jacket(id,body)
  hairstyle(id,head,train)
  const scarf = mantles[id]
  if (scarf) {
    const reach = id==='chosen'||id==='kyoya' ? .71 : .46
    for (const j of [-1,0,1]) {
      train.sweep(scarf,[j*.096,0,0],[j*.159+.084,-.425,-.119],
        [j*.219+reach*.56,-reach-.104*Math.sin(j*1.6),-.26-.055*j],.097,.027,.105)
    }
  }
  return {
    legs: legs.merge(), body: body.merge(), head: head.merge(),
    train: scarf || hair==='tail' || hair==='long' ? train.merge() : null,
  }
}
