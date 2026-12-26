import { BufferGeometry, Float32BufferAttribute, Line, LineBasicMaterial, TorusGeometry, Vector3, type Object3D } from 'three'
import { elbowY, elbowZ } from './arm'
import { Parts, type Point } from '../paintedParts'

// The glazed body, woven handle, inlaid waves and fluted spout share one draw call.
export function gardenJug() {
  const jug = new Parts()
  const jade = '#277976', gold = '#ecb866', pale = '#9acdb2'
  const tau = Math.PI*2
  const rings = [
    [-.297,.01],[-.295,.072],[-.27,.079],[-.238,.124],[-.186,.154],
    [-.136,.154],[-.092,.125],[-.074,.079],[-.057,.068],[-.05,.069],[-.05,.005],
  ]
  jug.surface(jade,24,rings.length-1,true,(u,v) => {
    const [y,r] = rings[Math.round(v*(rings.length-1))]
    return [r*Math.sin(tau*u),y,r*Math.cos(tau*u)]
  },(u,v)=>.76 + .37*v + .17*Math.cos(tau*u*12))
  for (const [r,y] of [[.073,-.288],[.155,-.182],[.155,-.141],[.072,-.056]]) {
    jug.add(new TorusGeometry(r,.005,5,24), gold,[0,y,0],[Math.PI/2,0,0])
  }
  for (const sign of [-1,1]) {
    jug.surface(sign>0 ? gold : pale,56,1,true,(u,v) => [
      .156*Math.sin(tau*u),-.164 + .004*v + sign*.012*Math.sin(tau*u*8),.156*Math.cos(tau*u),
    ])
  }
  jug.add(new TorusGeometry(.096,.012,7,18,Math.PI),gold,[0,-.047,0])
  for (const s of [-1,1]) {
    jug.limb(gold,[s*.096,-.108,0],[s*.096,-.047,0],.015,.012)
    jug.ball(gold,[s*.096,-.064,0],[.021,.02,.021])
  }
  const neck: Point=[0,-.117,.103], lip: Point = [0,-.056,.229]
  jug.limb(jade,neck,[0,-.095,.187],.052,.024)
  jug.limb(gold,[0,-.095,.18],lip,.027,.032)
  jug.limb('#193234',lip,[0,-.053,.232],.023,.023)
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
