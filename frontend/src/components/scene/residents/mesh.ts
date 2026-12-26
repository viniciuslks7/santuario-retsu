import { Euler, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'

// The origin stays on the shaft. Centering the full bounding box would move
// the handle when a chain, water arc or second blade extends to one side.
type Fitting = {
  length: number
  at: Point
  rotation: Point
  wrap: [number, number]
}
const fittings: Record<EncounterId, Fitting> = {
  // Handle over the shoulder. Only Haruki's sword is sealed point down in the GLB.
  iwao:    { length: 1.82, at: [.075,.271,-.42], rotation: [.27,1.57,2.36], wrap: [.267,.076] },
  setsuna: { length: 1.41, at: [.092,.247,-.38], rotation: [.07,.17,2.46], wrap: [.055,.035] },
  lara:    { length: 1.38, at: [-.06,.25,-.235], rotation: [.057,-.28,-2.48], wrap: [.083,.039] },
  raizo:   { length: 1.48, at: [.057,.257,-.245], rotation: [.065,1.28,2.47], wrap: [.064,.064] },
  haruki:  { length: 1.88, at: [-.026,.228,-.397], rotation: [.208,1.57,.635], wrap: [.118,.046] },
  ranmaru: { length: 1.66, at: [-.055,.238,-.409], rotation: [.26,-.23,-2.39], wrap: [.078,.078] },
  chosen:  { length: 1.71, at: [.038,.226,-.376], rotation: [.145,.17,2.36], wrap: [.149,.061] },
  // Keep the hooked blade outside the ponytail, the spindle on a short sling
  // and the water vessel upright at the hip opposite the pouring arm.
  kyoya:   { length: 1.32, at: [.062,.232,-.424], rotation: [.05,-.11,-.623], wrap: [.055,.049] },
  tsumugi: { length: .692, at: [-.235,.127,-.356], rotation: [.01,0,.14], wrap: [.073,.069] },
  mizuki:  { length: .875, at: [-.315,.202,-.295], rotation: [-.066,.09,.075], wrap: [.057,.056] },
}

// Mount the load on a leather saddle with a contrasting edge and brass studs.
// Work in local space so the binding wraps the shaft at every mount angle.
function sling(id: EncounterId, pose: Matrix4) {
  const { wrap: [w,d] } = fittings[id]
  const leather = ['lara','tsumugi'].includes(id) ? '#682e3c' : '#493038'
  const accent = residents[id].lining
  const parts = new Parts()
  const axis = new Vector3()
  if (id === 'mizuki') {
    // The two cords attach to the lifted handles of the ceramic jar.
    for (const s of [-1,1]) {
      parts.sweep('#c7954d',[-.141,.075,-.092],[-.283,.142,-.215],
        [-.32+s*.141,.003,-.295],.016,.012,.81)
    }
  } else {
    // A leather tongue supports the weapon against the spine, clear of the cape.
    for (const side of [-1,1]) {
      axis.set(0,side*(id==='tsumugi' ? .068:.125),0).applyMatrix4(pose)
      const [x,y,z] = axis.toArray()
      const start: Point = [Math.max(-.125,Math.min(.125,x)),y,-.107]
      const end: Point = [x,y,z]
      parts.limb(leather,start,end,.049,.046,.77)
    }
  }
  const bands = new Parts()
  // Plate and scabbard are broad and flat. Keep their straps flush at the corners.
  const flat = id === 'iwao' || id === 'haruki' || id === 'chosen'
  const profile = (v: number) => flat ? Math.sign(v) * Math.abs(v)**.25 : v
  const levels = id==='mizuki' ? [-.006] : id==='tsumugi' ? [-.068,.068] : [-.125,.125]
  for (const level of levels) {
    const band = (color:string,base:number,width:number,pad:number) =>
      bands.surface(color,12,1,true,(u,t)=>{
        const a = 2*Math.PI*u
        return [(w+pad)*profile(Math.sin(a)),level+base+t*width,(d+pad)*profile(Math.cos(a))]
      })
    band(leather,-.033,.066,.003)
    band(accent,-.011,.022,.005)
    for (const side of [-1,1]) bands.ball('#efbc69',[0,level,side*(d+.006)],[.014,.014,.006])
  }
  const wrap = bands.merge().applyMatrix4(pose)
  return [parts.merge(), wrap]
}

// Bake once together with the tunic. No extra draw for the harness or weapon,
// and no writes to the shared GLB used for full-size inspection.
export function carryWeapon(id: EncounterId, source: Object3D, body: BufferGeometry) {
  const parts = new Parts()
  source.updateMatrixWorld(true)
  source.traverse(node => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return
    // An orbit of debris belongs to Iwao's inspection animation. The time
    // echo on Setsuna's blade becomes a hairline rather than an opaque slab.
    if (id === 'iwao' && node.material.name === 'stone') return
    const geo = node.geometry.clone()
    if (node.material.name === 'echo') geo.scale(.24,1,1)
    geo.applyMatrix4(node.matrixWorld)
    if (!geo.attributes.normal) geo.computeVertexNormals()
    const { color, emissive, emissiveIntensity } = node.material
    // The dark base of the emissive inlays is only one part of their colour.
    const tint = color.clone().add(emissive.clone().multiplyScalar(Math.min(1,emissiveIntensity)))
    parts.add(geo, tint)
  })
  const weapon = parts.merge()
  weapon.computeBoundingBox()
  const { min, max } = weapon.boundingBox!
  const fit = fittings[id]
  const scale = fit.length / (max.y-min.y)
  const [pitch,twist,roll] = fit.rotation
  // Twist about the shaft *before* shouldering it, or the hilt swings into the face.
  const pose = new Matrix4().makeRotationFromEuler(new Euler(pitch,0,roll)).setPosition(...fit.at)
  weapon.translate(0,-(min.y+max.y)*.5,0).scale(scale,scale,scale).rotateY(twist).applyMatrix4(pose)
  const layers = [body,weapon,...sling(id,pose)]
  const jacket = mergeGeometries(layers)
  for (const layer of layers) layer.dispose()
  return jacket
}
