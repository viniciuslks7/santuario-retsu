import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'
import { hand } from './hands'

const gold = '#d6a657'
const linen = '#dfc891'
const tau = Math.PI*2

// Vertical sections share the anatomical elbow in arm.ts. The slight tilt of
// the rings follows the tendons, so the wrist does not narrow to a tube.
function forearm(arm: Parts, id: EncounterId, side: number) {
  const { skin, lining } = residents[id]
  const profile = [
    [.016,-.561,.137,.034], [.02,-.521,.118,.041], [.025,-.482,.099,.046],
    [.037,-.413,.067,.058], [.045,-.367,.048,.066], [.051,-.316,.031,.07],
    [.048,-.266,.025,.073], [.034,-.16,.013,.079], [.024,-.061,0,.069],
  ]
  arm.surface(skin,10,profile.length-1,true,(u,v) => {
    const [x,y,z,r] = profile[Math.round(v*(profile.length-1))]
    const depth = r*Math.cos(tau*u)
    return [side*x+r*Math.sin(tau*u),y+depth*(1-v)*.38,z+depth]
  },(u,t)=>.81+.17*Math.cos(tau*u)+.15*(1-t))

  const wrapped = id==='ranmaru'||id==='kyoya'||id==='chosen'||id==='haruki'
  const iron = id==='iwao'
  const travel = id==='chosen'
  const silk = id==='lara'||id==='mizuki'
  const at = (a:number,t:number,r:number):Point => {
    const depth=r*Math.cos(a)
    return [side*(.051-.036*t)+r*Math.sin(a),-.316-.249*t+.4*depth,.031+.106*t+depth]
  }
  const band = (color:string,t:number,height:number,r:number,tilt=0) =>
    arm.surface(color,12,1,true,(u,v)=>at(tau*u,t-height*v+tilt*Math.sin(tau*u),r+.026*height*v),
      u=>.86+.15*Math.cos(tau*u))
  if(wrapped){
    const fabric=travel ? '#615059' : id==='kyoya' ? '#c4a678' : linen
    const edge=travel ? '#3d3037' : '#7e603e'
    for(let i=0;i<5;i++){
      const t=.379+i*.124, r=.08-.031*t
      const tilt=(i%2 ? 1:-1)*side*.071
      band(fabric,t+.038,.202,r+.003,tilt)
      band(edge,t+.025,.022,r+.006,tilt)
    }
  }
  if (travel) {
    // Chosen wears a pair of weathered leather bindings, never a jewel.
    for(const j of [0,1]){
      const t=.192+j*.042
      arm.surface('#60474a',12,3,true,(u,v)=>{
        const r=.074+.008*Math.sin(v*Math.PI)
        return [side*.039+r*Math.sin(tau*u),
          -t-.031*(1-v)+side*.012*Math.sin(tau*u),.02+r*Math.cos(tau*u)]
      })
    }
    band('#87635c',.878,.051,.057)
    return
  }
  if(id==='ranmaru' || id==='kyoya'){
    // Matching crossed repairs at the site of the brothers' missing stones.
    for(const sign of [-1,1]) arm.surface(id==='kyoya' ? '#623346':'#913c28',4,1,false,
      (u,v)=>at(.39*side+(u-.5)*1.12,.748+sign*(u-.5)*.19-v*.039,.066))
    return
  }
  if(iron){
    band('#774b32',.88,.531,.059)
    for(const t of [.367,.469,.891])band(gold,t,.058,.094-.036*t)
  } else {
    band(id==='tsumugi' ? '#943459':id==='setsuna' ? '#485372':'#6e3d2b',.833,.159,.057)
    for(const t of [.697,.84])band(gold,t,.026,.083-.028*t)
    if(silk) band(lining,.9,.034,.053)
  }
  // The seven remaining anchors have a burnished bezel around a cut gold
  // centre. Both wrists use the same four ridges as the clan's seal.
  const r = iron ? .072 : .062
  const half = iron ? .148 : .113
  const stone = (u:number,scale:number,h:number) =>
    at(.43*side - .523*scale*Math.sin(tau*u),.739-half*scale*Math.cos(tau*u),r+h)
  const rim = (color:string,outer:number,inner:number,h0:number,h1:number) =>
    arm.surface(color,8,1,true,(u,v)=>stone(u,v?inner:outer,v?h1:h0),
      u=>.91+.28*Math.cos(2*tau*u))
  rim('#6e3b2b',1,.87,-.009,.002)
  rim('#f5c45d',.87,.7,.002,.007)
  rim('#a85621',.7,.62,.007,.006)
  rim('#ffbc2b',.62,.016,.006,.02)
  arm.surface('#fff0a7',2,1,false,(u,v)=>stone((u-.5)*.253,.01+.52*(1-v),.012+.009*v))
}

export function sleeve(id: EncounterId, side: number, holding = false) {
  const { coat, lining } = residents[id]
  const arm = new Parts()
  const billow = ['lara','setsuna','tsumugi','mizuki','raizo'].includes(id)
  const rolled = id === 'ranmaru' || id === 'kyoya' || id === 'haruki'
  const bare = id === 'chosen'
  const silk = id === 'lara' || id === 'mizuki'
  const cuff = bare ? -.133 : rolled ? -.24 : billow ? -.394 : -.284
  const width = bare ? .096 : billow ? .148 : .114
  const cloth = id === 'raizo' && side < 0 ? '#503d31' : coat
  const edge = id === 'haruki' || id === 'ranmaru' ? linen : id === 'raizo' ? '#836448' : lining
  const shape = (a: number, t: number, inset = 0): Point => {
    // Narrow the shoulder, fan out the outer fold and let the back of the
    // cuff hang freely. These same coordinates place the trim on the cloth.
    const opening = 1-t
    const ripple = Math.sin(6*a + t*1.3)
    const arch = Math.sin(Math.min(1,opening*4)*Math.PI/2)
    const flare = billow ? .016*Math.sin(a*3+side*.5) : .007*Math.sin(3*a)
    const radius = (.009 + arch*(.096+(width-.105)*opening**2)) *
      (1+.041*ripple+.057*Math.sin(t*13-a)) + inset
    const crest = billow ? -.034 : -.009
    const y = cuff + (.105-cuff)*t + opening**3*(crest*(1-Math.cos(a))+flare)
    // Shorten the inside of the bend and lengthen the hanging back fold.
    const fold = billow ? .22*Math.max(0,Math.cos(a))*Math.sin(opening*Math.PI) : 0
    return [side*.051*opening + radius*Math.sin(a),y,
      opening*(.031+(billow ? .04:0)) + radius*Math.cos(a)*(1.09+.07*opening-fold)]
  }
  const columns = billow ? 18:16
  arm.surface(cloth,columns,7,true,(u,t)=>shape(tau*u,t),
    (u,t)=>.87+.17*Math.sin(6*tau*u+t*1.3)+.09*Math.sin(t*13-tau*u))
  // Fold the cuff back over itself, then stitch the lining inside it.
  arm.surface('#472637',columns,1,true,(u,t)=>shape(tau*u,.23*(1-t),-(width-.049)*(1-t)),
    (_,v)=>.37+.5*v)
  const hem = rolled ? .107 : .065
  const lip = rolled ? .012 : .006
  arm.surface(edge,columns,2,true,(u,t)=>shape(tau*u,hem*t,lip*(1.26-.48*Math.cos(Math.PI*t*2))),
    (_,v)=>.8+.25*Math.sin(v*Math.PI))
  arm.surface(rolled ? '#6a4237':edge,columns,1,true,(u,t)=>shape(tau*u,-.008+.016*t,lip*(.9-t)))
  if (silk || id === 'setsuna') {
    for (const row of [.073,.104]) arm.surface(silk?gold:'#e6dece',18,1,true,(u,t)=>shape(tau*u,row+t*.011,.004))
    if (silk) {
      for (let i=-2;i<=2;i++) {
        const center=i*.61
        arm.surface(lining,6,1,false,(u,t)=>shape(center+(u-.5)*.63,.157+.039*Math.sin(Math.PI*u)+.014*t,.005))
      }
    }
  }
  if(id==='tsumugi'||id==='kyoya'){
    const thread=id==='kyoya' ? '#b97c8a':'#f9cfb7'
    const seam=id==='tsumugi' ? .309:.138
    for(let i=-5;i<=5;i++)arm.surface(thread,2,1,false,
      (u,v)=>shape(.318*i+.181*u,seam+.049*u+v*.018,.009))
  }
  if (id === 'iwao') {
    for (let j=0;j<3;j++) {
      const height=.074-j*.075
      const plate = (u:number,v:number,raise=0):Point=>{
        const a=side*(u-.125)*Math.PI*1.15
        const r=.126+.013*(1-v)+.009*j+raise
        return [r*Math.sin(a)+side*.012*j,height+(v-1)*.083-.034*Math.sin(Math.PI*u),r*Math.cos(a)]
      }
      arm.surface('#706064',10,2,false,(u,v)=>side>0?plate(u,v):plate(1-u,v))
      arm.surface('#392731',10,1,false,(u,v)=>side>0?plate(u,v*.135,.002):plate(1-u,v*.135,.002))
      for (const u of [.11,.31,.55]) {
        arm.surface('#b4472d',1,1,false,(w,t)=>plate(u+side*(w-.5)*.034,.28+t*.70,.008))
        arm.surface(gold,3,1,false,(w,t)=>plate(u+side*(w-.5)*.046,
          .264+(t-.5)*.263*Math.sin(.24+w*2.65),.01))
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
    for (let i=0;i<5;i++) for(const seam of [.03,.95]){
      arm.surface('#543830',1,1,false,(u,v) => {
        const a=.2*i+u*.095
        return shape((a-.5)*1.27+side*.51,.24+.273*(seam+.116*u+.063*v)+.053*(a-.5),.012)
      })
    }
  }
  forearm(arm,id,side)
  hand(arm,id,side,holding)
  return arm.merge()
}
