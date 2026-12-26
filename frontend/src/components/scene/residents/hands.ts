import { Vector3 } from 'three'
import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'

const tau = Math.PI * 2

// Rotate each ring with the bend. A fixed plane would flatten the fingertip
// as soon as a finger curls towards the camera or around the lantern wire.
function finger(arm: Parts, skin: string, width: number, points: Point[]) {
  const path = points.map(p => new Vector3(...p))
  // Stop the pad just before the contact point, closing only the final 4 mm.
  const end = path[path.length-1]
  const pad = end.clone().lerp(path[path.length-2],Math.min(.76,.004/end.distanceTo(path[path.length-2])))
  path.splice(-1,0,pad)
  const last = path.length - 1
  const tangent = new Vector3(), normal = new Vector3(), across = new Vector3()
  const taper = [1,1,.96,.9,.667,.025]
  arm.surface(skin, 5, last, true, (u,t) => {
    const i = Math.round(t * last)
    if (u === 0) {
      tangent.subVectors(path[Math.min(last,i+1)],path[Math.max(0,i-1)]).normalize()
      if (!i) {
        if (Math.abs(tangent.z) < .83) normal.set(0,0,1)
        else normal.set(0,1,0)
      }
      across.crossVectors(tangent,normal).normalize()
      normal.crossVectors(across,tangent)
    }
    const r = width * taper[i]
    const a = r * Math.cos(u*tau), b = r * Math.sin(u*tau)
    return [path[i].x + a*normal.x + b*across.x,
      path[i].y + a*normal.y + b*across.y, path[i].z + a*normal.z + b*across.z]
  },(_u,t) => .91+.15*t)
}

// The two creases of the palm meet the forearm under the wrap. Grip axes are
// expressed in rest space, before the wrist and the prop rotate together.
export function hand(arm: Parts, id: EncounterId, side: number, holding: boolean) {
  const { skin } = residents[id]
  const jug = id === 'mizuki' && side > 0
  const pinch = id === 'tsumugi' && side > 0
  const edge = holding && (id === 'iwao' || id === 'ranmaru' || id === 'kyoya')
  const spool = holding && id === 'tsumugi'
  const tight = !holding && (id === 'ranmaru' || id === 'raizo')
  const curled = holding || tight || pinch
  const small = id === 'tsumugi' || id === 'haruki'
  const size = id === 'iwao' || id === 'ranmaru' ? 1.09 : small ? .93 : 1
  const x = side * (edge || spool ? .043 : curled ? .031 : .015)
  const knuckles = edge || spool ? -.566 : pinch ? -.571 : tight ? -.591 : -.594
  const z = jug ? .173 : curled ? .149 : .145
  const roll = side * (curled ? 1.39 : jug ? .1 : .57)
  const co = Math.cos(roll), si = Math.sin(roll)
  const palm = [[knuckles-.019, .012, .011], [knuckles, .048,.028],
    [knuckles+.027, .051,.032], [-.528, .037,.035], [-.503, .029,.026]]
  arm.surface(skin,9,palm.length-1,true,(u,v) => {
    const [y,w,d] = palm[Math.round(v*(palm.length-1))]
    const r = Math.min(1,Math.max(0,(y-knuckles)/(-.51-knuckles)))
    const lateral = size*w*Math.sin(tau*u), depth = size*d*Math.cos(tau*u)
    return [x+(.02*side-x)*r+co*lateral+si*depth, y, z+(.115-z)*r-si*lateral+co*depth]
  })
  const digit = (i: number, ...points: Point[]) => finger(arm, skin, size*(.0125-i*.00055), points)
  const thumb = (...points: Point[]) => finger(arm, skin, .017*size, points)

  if (pinch) {
    // Tsumugi's bare index and thumb meet the endpoint of sewingThread().
    digit(0,[.027,-.56,.177],[.01,-.578,.189],[-.01,-.578,.191],[-.021,-.562,.183],[-.021,-.552,.18])
    thumb([.011,-.535,.132],[-.012,-.531,.148],[-.026,-.531,.164],[-.027,-.541,.175],[-.021,-.552,.18])
  }
  if (curled) {
    // The four fingers support a page from behind, or curve round a shaft.
    // The spool needs a larger radius than the cords on the wind chime.
    const depth = edge ? (id === 'iwao' ? .016 : .041) : spool ? .058 : tight ? .019 : .025
    for (let i=pinch?1:0; i<4; i++) {
      const h=z+(.032-i*.021)*size
      const y=knuckles+.0025*i
      const out = (offset:number) => x+side*offset
      if (edge) {
        const reach = .037-i*.006
        digit(i,[x,y,h],[out(-.024),y-.009,h],[out(-.04),-.59+depth,h+.004],
          [-reach,-.593+depth,h+.005],[-reach-.008,-.598+depth,h+.005])
      } else {
        const rim = spool ? .061 : tight ? .027 : .031
        const wrap = (offset:number) => side*(.01+offset)
        const gap = spool ? .004 : .002
        digit(i,[x,y,h],[wrap(rim),spool ? -.616 : y-.022,h-.002],
          [wrap(rim*.63),-.6-depth*.87+gap*i,h],
          [wrap(spool ? .018 : -.004),-.6-depth+gap*i,h+.002],
          [wrap(-rim*(spool ? .11 : .62)),-.6-depth*(spool ? 1 : .59)+gap*i,h+.003])
      }
    }
    if (pinch) return
    if (edge) {
      thumb([x,-.541,.157],[-.058,-.574,.17],[-.055,-.601-depth,.17],
        [-.019,-.61-depth,.161],[.005,-.606-depth,.154])
    } else if (spool) {
      thumb([x,-.545,.163],[.004,-.551,.176],[.038,-.569,.187],
        [.048,-.601,.18],[.039,-.63,.167])
    } else {
      const arc = tight ? .019 : .029
      thumb([x,-.544,.158],[.005*side,-.559,.174],[-side*arc,-.58,.175],
        [-side*arc,-.604,.161],[-side*.009,-.616,.138])
    }
    return
  }

  // Fan the resting hand across the knuckles. Index and middle lead, the
  // ring finger and little finger gradually curl in towards the tunic.
  const open = id === 'haruki' || id === 'setsuna'
  const fan = open ? .016 : id === 'lara' ? .009 : .004
  const bend = open ? .006 : id === 'chosen' || id === 'kyoya' ? .037 : .019
  for (let i=0; i<4; i++) {
    const sign = i-1.5
    const length = [.069,.078,.073,.059][i]*size
    const at = (p:number, flex:number):Point => {
      const spread = sign*(.022*size+p*fan)
      return [x+side*(co*spread-flex*.63), knuckles-length*p,
        z-Math.abs(si)*spread+p*.022-flex]
    }
    if (jug) {
      const dx = x+sign*.021
      digit(i,[dx,-.585,.174],[dx,-.615,.201],[dx-.005,-.638,.19],[dx-.009,-.64,.166],[dx-.01,-.628,.151])
    } else {
      const flex = bend+.005*i
      digit(i,at(0,0),at(.39,0),at(.73,flex*.38),at(.94,flex*.79),at(1,flex))
    }
  }
  if (jug) thumb([.001,-.555,.152],[-.019,-.579,.161],[-.022,-.59,.183],[-.015,-.607,.202],[.004,-.616,.204])
  else {
    const tip = side*(open ? -.051 : -.035)
    thumb([0,-.543,.13],[-side*.018,-.568,.142],[tip,-.587,.148],[tip,-.606,.142],[tip+side*.009,-.618,.131])
  }
}
