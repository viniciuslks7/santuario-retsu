import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'

const gold = '#d6a657'
const linen = '#dfc891'
const tau = Math.PI*2

function hand(arm: Parts, side: number, skin: string, grasp: boolean) {
  const x = side*.015
  // Preserve the prop socket under the palm, at the first crease of the fingers.
  arm.ball(skin,[x,-.558,.135],[.044,.064,.039],[-.31,0,0])
  for (let i=0;i<4;i++) {
    const y = -.566-i*.018, z = .137+.005*i
    const flex = grasp ? .029 : .018
    arm.sweep(skin,[x+side*.026,y+.006,z],[x+side*.035,y-.021,z+.051],
      [x-side*flex,y-.019,z+.037],.012-i*.00065,.013,.64)
  }
  arm.sweep(skin,[x-side*.018,-.539,.141],[x-side*.046,-.565,.171],
    [x-side*.005,-.58,.183],.018,.019,.48)
}

export function sleeve(id: EncounterId, side: number) {
  const { skin, coat, lining } = residents[id]
  const arm = new Parts()
  const elbow: Point = [side*.051,-.316,.031]
  const palm: Point = [side*.015,-.565,.137]
  const billow = ['lara','setsuna','tsumugi','mizuki','raizo'].includes(id)
  const wrapped = ['ranmaru','chosen','kyoya','haruki'].includes(id)
  const rolled = id === 'ranmaru' || id === 'kyoya' || id === 'haruki'
  const bare = id === 'chosen'
  const silk = id === 'lara' || id === 'mizuki'
  const cuff = bare ? -.128 : rolled ? -.248 : billow ? -.394 : -.304
  const width = bare ? .096 : billow ? .148 : .114
  const cloth = id === 'raizo' && side < 0 ? '#503d31' : coat
  const edge = id === 'haruki' || id === 'ranmaru' ? linen : id === 'raizo' ? '#836448' : lining
  const shape = (a: number, t: number, inset = 0): Point => {
    // Narrow the shoulder, fan out the outer fold and let the back of the
    // cuff hang freely. These same coordinates place the trim on the cloth.
    const opening = 1-t
    const ripple = Math.sin(6*a + t*1.3)
    const arch = Math.sin(Math.min(1,opening*4)*Math.PI/2)
    const radius = (.021 + arch*(.084+(width-.105)*opening**2)) *
      (1+.053*ripple+.06*Math.sin(t*13-a)) + inset
    const crest = billow ? -.039 : -.009
    const y = cuff + (.105-cuff)*t + crest*opening**3*(1-Math.cos(a))
    return [side*.051*opening + radius*Math.sin(a),y,
      opening*(.031+(billow ? .032:0)) + radius*Math.cos(a)*(1.13+.1*opening)]
  }
  arm.surface(cloth,18,8,true,(u,t)=>shape(tau*u,t), (u,t)=>.92+.15*Math.sin(6*tau*u+t*1.3))
  // A recessed inner fabric instead of a flat disc over the end of the sleeve.
  arm.surface('#3f2d32',18,1,true,(u,t)=>shape(tau*u,.098*(1-t),-(width-.048)*(1-t)))
  arm.surface(edge,18,2,true,(u,t)=>shape(tau*u,(rolled ? .088:.057)*t,rolled ? .009:.004))
  if (silk || id === 'setsuna') {
    for (const row of [.073,.104]) arm.surface(silk?gold:'#e6dece',18,1,true,(u,t)=>shape(tau*u,row+t*.011,.004))
    if (silk) {
      for (let i=-2;i<=2;i++) {
        const center=i*.61
        arm.surface(lining,6,1,false,(u,t)=>shape(center+(u-.5)*.63,.157+.039*Math.sin(Math.PI*u)+.014*t,.005))
      }
    }
  }
  if (id === 'iwao') {
    for (let j=0;j<3;j++) {
      const height=.074-j*.075
      const plate = (u:number,v:number,raise=0):Point=>{
        const a=side*(u-.125)*Math.PI*1.15
        const r=.126+.013*(1-v)+.009*j+raise
        return [r*Math.sin(a)+side*.012*j,height+(v-1)*.083-.034*Math.sin(Math.PI*u),r*Math.cos(a)]
      }
      arm.surface('#706064',14,3,false,(u,v)=>side>0?plate(u,v):plate(1-u,v))
      arm.surface('#392731',14,1,false,(u,v)=>side>0?plate(u,v*.135,.002):plate(1-u,v*.135,.002))
      for (const u of [.11,.31,.55]) {
        arm.limb('#b4472d',plate(u,.28,.004),plate(u,.98,.004),.007,.007)
        arm.ball(gold,plate(u,.25,.005),[.009,.008,.009])
      }
    }
  }
  if (id === 'raizo' && side < 0) {
    arm.surface(lining,18,4,true,(u,t)=>shape(tau*u,.47+.124*Math.sin(tau*u)+.38*t,.018),
      u=>.87+.18*Math.sin(3*tau*u))
  }
  if (id === 'ranmaru' || id === 'haruki') {
    // A repaired patch with visible hand stitching.
    const patch = (u:number,t:number) => shape((u-.5)*1.27+side*.51,.24+.273*t+.053*(u-.5),.006)
    arm.surface('#bd9153',5,3,false,patch)
    for (let i=0;i<4;i++) {
      const u=i*.25+.03
      arm.limb('#48372b',patch(u,.95),patch(u+.16,1.08),.0028,.0028)
    }
  }
  arm.limb(skin,[side*.027,-.075,0],elbow,.078,.071)
  arm.ball(skin,elbow,[.073,.082,.077])
  arm.limb(skin,elbow,palm,.073,.043)
  if (bare) {
    for (let j=0;j<2;j++) {
      const t=.192+j*.042
      arm.limb('#60474a',[side*(t*.1+.02),-t,t*.119-.01],[side*(t*.1+.023),-t-.03,t*.119-.006],.089,.087)
    }
  }
  const at = (t:number):Point=>[elbow[0]-.036*t*side,elbow[1]-.249*t,elbow[2]+.106*t]
  if (wrapped) {
    const fabric = id==='chosen' ? '#615059' : linen
    for (let i=0;i<6;i++) {
      const t=.25+i*.101, r=.081-.029*t
      arm.limb(fabric,at(t),at(t+.116),r,r-.004)
      arm.limb(id==='chosen'?'#413339':'#b2956b',at(t),at(t+.011),r+.001,r+.001)
    }
  } else if (id==='iwao') {
    arm.limb('#775036',at(.34),at(.864),.081,.065)
    for (const t of [.33,.443,.81]) arm.limb(gold,at(t),at(t+.053),.092-t*.028,.09-t*.028)
    arm.ball(gold,[side*.043,-.463,.157],[.033,.038,.01],[-.29,0,0])
  } else {
    const band = id==='tsumugi' ? '#a34d66' : gold
    arm.limb(band,at(.695),at(.809),.059,.058)
    if (silk) arm.limb(gold,at(.829),at(.857),.057,.056)
  }
  hand(arm,side,skin,side<0 || id==='mizuki')
  return arm.merge()
}
