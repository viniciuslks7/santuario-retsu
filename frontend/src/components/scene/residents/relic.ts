import { CircleGeometry, RingGeometry } from 'three'
import { Parts } from '../paintedParts'

type Pair = [number, number]
const tau = 2*Math.PI

// All inlays share the same vertex-colour material as the moving hand. Narrow
// ornaments use two triangles per brush stroke instead of separate tubes.
export class Relic extends Parts {
  stroke(tint: string, z: number, width: number, ...points: Pair[]) {
    this.surface(tint,points.length-1,1,false,(u,v)=>{
      const i = Math.round((points.length-1)*u)
      const [x,y] = points[i]
      const [x0,y0] = points[Math.max(0,i-1)]
      const [x1,y1] = points[Math.min(points.length-1,i+1)]
      const k = (v-.5)*width/(Math.hypot(x1-x0,y1-y0) || 1)
      return [x-k*(y1-y0),y+k*(x1-x0),z]
    })
  }

  dot(tint: string, x: number, y: number, z: number, r: number, n=10) {
    this.add(new CircleGeometry(r,n),tint,[x,y,z])
  }

  ring(tint: string, x: number, y: number, z: number, r: number, width: number) {
    this.add(new RingGeometry(r-width,r,20),tint,[x,y,z])
  }

  // Turn a profile from bottom to top. Recess the inner lip of a hollow form
  // by continuing the same profile back inside.
  turn(tint: string, sides: number, profile: Pair[], flutes=0) {
    this.surface(tint,sides,profile.length-1,true,(u,v)=>{
      const [y,r] = profile[Math.round(v*(profile.length-1))]
      return [r*Math.sin(tau*u),y,r*Math.cos(tau*u)]
    },(u,v)=>.79+.28*v+flutes*Math.cos(tau*u*sides/2))
  }
}
