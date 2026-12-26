import { BufferGeometry, Float32BufferAttribute, Line, LineBasicMaterial, TorusGeometry, Vector3, type Object3D } from 'three'
import type { Choices } from '../../../store/usePathChoices'
import { elbowY, elbowZ } from './arm'
import { Relic } from './relic'

// The tints and bands are baked on the jug. The hand and the handle keep the
// same pivot as Mizuki tips it towards the saucer.
export function gardenJug(choices: Choices = {}) {
  const jug = new Relic()
  const jade = '#257777', gold = '#ecb866', pale = '#a9e2c6'
  const tau = Math.PI*2
  jug.turn(jade,24,[
    [-.297,.004],[-.295,.072],[-.27,.079],[-.238,.124],[-.186,.154],
    [-.136,.154],[-.092,.125],[-.074,.079],[-.057,.068],[-.05,.069],[-.05,.004],
  ],.17)
  for (const [r,y] of [[.076,-.293],[.156,-.186],[.156,-.145],[.073,-.059]]) {
    jug.turn(gold,24,[[y,r],[y+.009,r]])
  }
  for (const sign of [-1,1]) {
    jug.surface(sign>0 ? gold : pale,48,1,true,(u,v) => [
      .158*Math.sin(tau*u),-.164 + .005*v + sign*.012*Math.sin(tau*u*8),.158*Math.cos(tau*u),
    ])
  }
  // Two swallows on a watered saucer, or a line of tracks in the sand.
  if (choices.saucer!==undefined) {
    for (const a of [.56,1.18]) {
      jug.surface(pale,8,1,false,(u,v)=>{
        const angle=a+(u-.5)*.55
        const h=choices.saucer===0 ? Math.abs(Math.sin(tau*u))*.014 : Math.abs(u-.5)*.031
        const y=-.229+h+v*.009
        const radius=.127+(y+.238)*.592
        return [radius*Math.sin(angle),y,radius*Math.cos(angle)]
      })
    }
  }
  jug.add(new TorusGeometry(.096,.012,5,12,Math.PI),gold,[0,-.047,0])
  for (const s of [-1,1]) {
    jug.limb(gold,[s*.096,-.108,0],[s*.096,-.047,0],.015,.012)
    jug.limb('#6d4131',[s*.096,-.081,0],[s*.096,-.063,0],.018,.019)
  }
  if (choices.wick===0) {
    for (const x of [.075,.101,.127]) jug.limb('#f6bc64',[x,-.106,.078],[x,-.077,.078],.011,.006)
    jug.sweep('#5d3b27',[.092,-.06,.016],[.126,-.066,.03],[.101,-.092,.078],.008,.006,.7)
    jug.limb('#5d3b27',[.076,-.092,.078],[.124,-.092,.078],.005,.005)
  } else if (choices.wick===1) {
    for (const x of [.085,.104]) jug.limb('#e2bd79',[x,-.078,-.13],[x,.012,.124],.007,.006)
    jug.limb('#7c4729',[.096,-.043,-.03],[.096,-.032,0],.023,.021)
  }
  jug.limb(jade,[0,-.117,.103],[0,-.095,.187],.052,.024)
  jug.limb(gold,[0,-.095,.18],[0,-.056,.229],.025,.034)
  jug.limb('#163742',[0,-.056,.229],[0,-.053,.232],.026,.026)
  return jug.merge()
}

// The same strand follows the spool and fingers through both elbow rotations.
export function sewingThread() {
  const pieces = 16
  const points = new Float32BufferAttribute(new Float32Array((pieces+1)*3),3)
  const geometry = new BufferGeometry().setAttribute('position',points)
  const line = new Line(geometry,new LineBasicMaterial({ color:'#ffdbb0', toneMapped:false }))
  line.frustumCulled = false
  const from = new Vector3(), to = new Vector3(), along = new Vector3()
  function stretch(torso: Object3D, spool: Object3D, rightHand: Object3D, t: number) {
    torso.worldToLocal(spool.localToWorld(from.set(.032,.01,.043)))
    torso.worldToLocal(rightHand.localToWorld(to.set(-.021,-.552-elbowY,.18-elbowZ)))
    const slack = Math.max(.024,.29 - from.distanceTo(to)*.54)
    for (let i=0; i<=pieces; i++) {
      const p = i/pieces, curve=4*p*(1-p)
      along.lerpVectors(from,to,p)
      points.setXYZ(i,along.x,along.y-curve*slack,along.z + curve*(.035+.019*Math.sin(t*2.1)))
    }
    points.needsUpdate = true
  }
  return { line, stretch, dispose() { geometry.dispose(); line.material.dispose() } }
}
