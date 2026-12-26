import type { EncounterId } from '../../../data/expedition'
import type { Choices } from '../../../store/usePathChoices'
import { Relic } from './relic'

const paper = '#ffdea2'
const brass = '#e7ad53'
const rust = '#aa4536'
const ink = '#462d38'
const pearl = '#fff1c4'

function letter(p: Relic, choices: Choices) {
  if (choices.letter === 0) {
    // The guard recognises the crack in the child's drawing of his window.
    p.block('#c88d54',[.084,.031,-.005],[.239,.221,.009])
    p.surface(paper,6,1,false,(u,v)=>[u*.24-.036,v*.222-.079+.003*Math.sin(18*u),.002+.005*Math.abs(u-.5)],
      u=>1-.24*Math.max(0,1-6*Math.abs(u-.5)))
    p.block(ink,[.084,.04,.007],[.121,.122,.005])
    for (const x of [.056,.112]) for (const y of [.012,.067]) {
      p.block(y>.02 ? '#ffb53e' : '#ffcf70',[x,y,.011],[.045,.044,.003])
    }
    p.stroke(ink,.014,.006,[.105,.092],[.123,.072],[.113,.062],[.123,.046])
    p.stroke(rust,.009,.008,[-.007,.078],[.083,.126],[.181,.077])
    p.stroke(ink,.01,.008,[-.009,-.022],[.058,-.027],[.183,-.024])
    for (let j=0;j<3;j++) {
      const x=.022+j*.058
      p.stroke('#be7250',.01,.006,[x,-.029],[x,-.048],[x+.046,-.048])
    }
  } else if (choices.letter === 1) {
    for (const [x,y,z,w] of [[.064,.044,0,.203],[.076,-.014,.019,.146]]) {
      p.block('#c78a50',[x,y,z],[w,w*.62,.014])
      p.block(z ? pearl : paper,[x,y+.005,z+.006],[w,w*.612,.01])
      p.stroke(rust,z+.014,.006,[x-w*.5,y+w*.32],[x,y-.009],[x+w*.5,y+w*.32])
      for (const s of [-1,1]) p.stroke('#ce965e',z+.014,.004,
        [x+s*w*.49,y-w*.27],[x+s*w*.14,y])
    }
  }
  if (choices.doorbell !== undefined) {
    const y=choices.doorbell ? -.182 : -.112
    p.limb(rust,[0,.035,-.01],[.02,y,-.01],.007,.007)
    p.block(brass,[.02,y,-.008],[.055,.063,.013],[0,0,.19])
    for (const x of [0,.014,.029]) p.stroke(ink,.001,.005,[x,y-.011],[x+.006,y+(x ? .004:.019)])
  }
}

function lamp(p: Relic, choices: Choices) {
  const high = choices.pennant === 0
  p.limb(brass,[0,.053,0],[0,-.074,0],.009,.007)
  if (choices.pennant !== undefined) {
    const s = high ? 1 : -1
    p.sweep('#e68944',[0,-.054,.012],[s*.077,-.032,.024],[s*.118,high ? .003 : -.097,.035],.018,.005,.62)
    p.limb(rust,[0,-.06,0],[0,-.043,0],.017,.017)
  }
  const valley = choices.nightlamp === 1
  p.turn(valley ? '#ffe398' : '#ffb44d',12,[[-.236,.064],[-.163,.079],[-.096,.064]],.13)
  for (let i=0;i<6;i++) {
    const a = (i+.5)*Math.PI/3
    p.surface(ink,1,2,false,(u,t)=>{
      const angle=a+(u-.5)*.116, r=.068+.014*Math.sin(t*Math.PI)
      return [r*Math.sin(angle),-.236+.14*t,r*Math.cos(angle)]
    })
  }
  p.turn(ink,12,[[-.267,.004],[-.241,.081],[-.226,.076]])
  p.turn(brass,12,[[-.244,.081],[-.238,.082]])
  p.turn(ink,12,[[-.106,.089],[-.093,.083],[-.079,.04],[-.063,.015]])
  p.turn(brass,12,[[-.101,.09],[-.095,.086]])
  if (valley) {
    p.stroke(ink,.084,.028,[-.039,-.169],[.039,-.169])
    for (const x of [-.025,0,.025]) p.dot(pearl,x,-.168,.085,.009,7)
  } else {
    p.stroke('#853827',.083,.009,[-.038,-.193],[-.017,-.193],[-.017,-.17],[.004,-.17],[.004,-.147],[.031,-.147])
  }
}

function spool(p: Relic, choices: Choices) {
  for (const y of [-.09,.066]) {
    p.turn(ink,10,[[y,.006],[y,.06],[y+.021,.063],[y+.021,.009]])
    p.turn(brass,10,[[y+.004,.064],[y+.011,.064]])
  }
  p.turn(choices.bookmark===1 ? rust : '#c9517b',12,[[-.072,.053],[.07,.053]])
  // A spiral links the wound silk to the free thread in the moving hand.
  p.surface('#fda5a3',60,1,false,(u,v)=>{
    const a=10*Math.PI*u
    return [.054*Math.sin(a),-.064+.123*u+.007*v,.054*Math.cos(a)]
  })
  if (choices.bookmark !== undefined) {
    if (choices.bookmark===1) for (const s of [-1,1]) {
      p.sweep('#b32637',[0,-.08,.017],[s*.097,-.113,.036],[s*.009,-.111,.031],.022,.009)
    }
    p.sweep(rust,[.01,-.078,.028],[.052,-.124,.043],[.01,-.167,.057],.014,.005,.81)
  }
  if (choices.herbarium === undefined) return
  const copied=choices.herbarium===1
  const colour=copied ? '#804438' : '#e3da72'
  p.limb(brass,[.021,.055,0],[.087,.127,0],.006,.004)
  p.surface(copied ? paper : '#7e9b4d',6,2,false,(u,v)=>{
    const w=(v-.5)*(copied ? .098 : .006+.07*Math.sin(Math.PI*u))
    return [.043+.12*u-w*.8,.081+.148*u+w*.6,.007+.011*Math.sin(Math.PI*v)]
  },(_,v)=>1.11-.45*v)
  p.stroke(colour,.02,.006,[.044,.082],[.158,.224])
  for (const s of [-1,1]) for (let j=0;j<3;j++) {
    const x=.073+.023*j, y=.118+.028*j
    p.stroke(colour,.021,.004,[x,y],[x+.011-s*.019,y+.018+s*.016])
  }
  if (copied) p.dot(ink,.105,.18,.022,.007)
}

function bell(p: Relic, id: EncounterId, tied: boolean) {
  p.limb(rust,[0,.056,0],[0,-.106,0],.009,.008)
  if (id==='setsuna') {
    // Cracked bell above the tower, or the quiet watchman's knot.
    p.turn('#bd7b3d',12,[[-.192,.063],[-.184,.059],[-.144,.047],[-.113,.045],[-.096,.018],[-.094,.006]],.08)
    p.turn(brass,12,[[-.198,.068],[-.181,.068]])
    p.turn(brass,12,[[-.127,.046],[-.121,.046]])
    p.ball(ink,[0,-.203,0],[.016,.023,.016])
    p.stroke(ink,.069,.005,[.012,-.198],[-.001,-.177],[.009,-.166],[.003,-.15])
    if (tied) for (const s of [-1,1]) {
      p.surface(rust,9,1,true,(u,v)=>{
        const a=Math.PI*2*u*s, x=.035+(.034-.011*v)*Math.sin(a)
        return [s*x,-.092+.4*x+(.023-.011*v)*Math.cos(a),.014+.009*Math.sin(a)]
      })
      p.sweep('#d6573e',[0,-.087,0],[s*.092,-.118,.027],[s*.077,-.148,.022],.012,.007,.61)
    }
  } else {
    // The well bell is a round animal bell with a slit and two cut-outs.
    p.turn(brass,12,[[-.198,.008],[-.188,.036],[-.168,.051],[-.145,.056],[-.115,.044],[-.1,.022],[-.093,.005]],.06)
    p.turn('#855032',12,[[-.15,.058],[-.14,.058]])
    p.stroke(ink,.055,.007,[-.027,-.163],[.027,-.163])
    for (const s of [-1,1]) p.dot(ink,s*.027,-.163,.056,.009,8)
    if (tied) {
      p.sweep('#acb553',[0,-.088,0],[.089,-.102,.014],[.125,-.054,.012],.022,.006)
      p.sweep('#708650',[0,-.088,0],[-.081,-.052,.018],[-.098,-.081,.012],.018,.006)
    } else p.limb('#376c79',[0,-.089,0],[0,-.068,0],.02,.019)
  }
}

function lens(p: Relic, id: EncounterId, second: boolean) {
  const mirror = id==='lara'
  const mid = .185
  p.limb('#884534',[0,-.064,0],[0,.101,0],.014,.017)
  p.turn(brass,8,[[-.073,.008],[-.062,.022],[-.046,.016]])
  p.turn(brass,8,[[.054,.018],[.092,.031]])
  p.limb('#b66e3c',[0,mid,-.014],[0,mid,.01],.107,.106)
  p.dot(mirror ? second?'#456586' : '#83d2c7':'#553348',0,mid,.013,.1,24)
  p.ring(brass,0,mid,.014,.107,.012)
  p.ring(ink,0,mid,.015,.095,.005)
  if (mirror) {
    if (second) {
      p.dot(pearl,.012,.192,.018,.052,18)
      p.dot('#456586',-.009,.21,.019,.044,18)
      p.dot(pearl,-.048,.168,.02,.007,6)
    } else {
      p.stroke('#dcfff7',.018,.021,[-.065,.143],[.021,.259])
      p.stroke('#ddfff7',.018,.009,[-.032,.127],[.045,.233])
    }
    for (const s of [-1,1]) p.stroke('#843b34',.02,.01,
      [s*.104,.204],[s*.118,.17],[s*.072,.107],[s*.019,.095])
  } else {
    for (let i=0;i<12;i++) {
      const a=Math.PI*i/6
      const x=Math.sin(a),y=Math.cos(a)
      p.stroke(brass,.019,.007,[x*.073,mid+y*.073],[x*.09,mid+y*.09])
    }
    if (second) {
      p.stroke(pearl,.02,.009,[-.043,.203],[0,mid],[.037,.245])
      p.dot(brass,0,mid,.021,.012)
    } else {
      p.ring('#ee7756',-.016,.173,.021,.043,.007)
      p.stroke(brass,.022,.012,[-.016,.173],[.048,.237])
      p.dot(pearl,-.016,.173,.023,.018)
      p.dot('#addef4',.04,.155,.02,.009,7)
    }
  }
}

function book(p: Relic, id: EncounterId, choices: Choices) {
  const atlas=id==='ranmaru'
  const cover=atlas ? '#9a3427' : '#553656'
  const trim=atlas ? '#572634' : '#271c32'
  for (const z of [-.031,.031]) p.block(cover,[.069,.04,z],[.178,.25,.011])
  p.block(paper,[.075,.04,0],[.159,.235,.051])
  p.limb(trim,[-.013,-.086,0],[-.013,.166,0],.034,.034,.76)
  for (const y of [-.052,.124]) p.limb(brass,[-.013,y,0],[-.013,y+.011,0],.035,.035,.78)
  p.stroke(brass,.039,.005,[.024,.143],[.139,.143],[.139,-.065],[.024,-.065],[.024,.143])
  if (atlas) {
    p.stroke(ink,.041,.025,[.026,.053],[.064,.08],[.084,.067],[.104,.077],[.136,.049])
    p.dot(brass,.081,.104,.041,.017)
    const folded=choices.receipt===1
    p.block(paper,[.081,folded ? -.01 : -.041,.044],[.084,folded ? .066 : .131,.004],[0,0,-.094])
    for (const y of [.009,-.002]) p.stroke('#885637',.048,.005,[.052,y],[.103,y-.006])
    if (folded) {
      p.dot(rust,.1,-.024,.049,.014)
      p.stroke('#b57549',.049,.006,[.056,-.04],[.042,-.023],[.068,-.019])
    } else p.dot('#739e98',.079,-.032,.049,.015)
  } else {
    p.block(ink,[.079,.076,.039],[.084,.084,.004],[0,0,.785])
    if (choices.prism===1) {
      const tips: [number,number][]=[]
      for(let i=0;i<=10;i++) {
        const a=i*Math.PI/5,r=i%2 ? .018:.043
        tips.push([.079+r*Math.sin(a),.075+r*Math.cos(a)])
      }
      p.stroke('#9ae5fe',.046,.009,...tips)
    } else p.block(brass,[.079,.076,.042],[.044,.044,.004],[0,0,.785])
    if (choices.prism===0) p.stroke('#54bde3',.048,.026,[.011,.021],[.153,.092])
    if (choices.rubbing!==undefined) {
      const copy=choices.rubbing===0
      p.block(copy ? ink : paper,[.083,-.026,.042],[.087,.051,.006])
      if(copy) for(const x of [.055,.076,.097]) p.stroke(paper,.048,.006,[x,-.011],[x+.008,-.021],[x,-.04])
      else p.stroke('#b57549',.048,.007,[.092,-.05],[.125,-.022])
    }
  }
}

// Palm-local origins are shared by the moving sleeve, lantern glow and silk thread.
export function keepsake(id: EncounterId, choices: Choices) {
  const p = new Relic()
  if (id==='iwao' && (choices.letter!==undefined || choices.doorbell!==undefined)) letter(p,choices)
  else if (id==='chosen' && choices.nightlamp!==undefined) lamp(p,choices)
  else if (id==='tsumugi') spool(p,choices)
  else if (id==='setsuna' && choices.watchbell!==undefined) bell(p,id,choices.watchbell===1)
  else if (id==='haruki' && choices.wind!==undefined) bell(p,id,choices.wind===1)
  else if (id==='lara' && choices.reflection!==undefined) lens(p,id,choices.reflection===1)
  else if (id==='raizo' && choices.correction!==undefined) lens(p,id,choices.correction===1)
  else if (id==='ranmaru' && choices.receipt!==undefined) book(p,id,choices)
  else if (id==='kyoya' && (choices.rubbing!==undefined || choices.prism!==undefined)) book(p,id,choices)
  else return null
  return p.merge()
}
