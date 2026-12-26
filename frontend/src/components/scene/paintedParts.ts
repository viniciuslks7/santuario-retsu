import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler,
  Matrix4, Quaternion, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
const up = new Vector3(0, 1, 0)

// Batch the surfaces of a rigid object into a single vertex-coloured draw call.
export class Parts {
  private parts: BufferGeometry[] = []

  add(geo: BufferGeometry, tint: string | Color, at?: Point, rotation?: Point) {
    if (rotation) geo.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...rotation)))
    if (at) geo.translate(...at)
    // Keep shared vertices. A GLB can mix indexed and unindexed primitives.
    if (!geo.index) geo.setIndex(Array.from({length: geo.attributes.position.count}, (_,i) => i))
    const color = new Color(tint)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name)
    geo.setAttribute('color', new BufferAttribute(colors, 3))
    this.parts.push(geo)
  }

  ball(color: string, at: Point, radii: Point, rotation?: Point) {
    const small = Math.max(...radii) < .065
    this.add(new SphereGeometry(1, small ? 7 : 12, small ? 4 : 8).scale(...radii), color, at, rotation)
  }

  block(color: string, at: Point, size: Point, rotation?: Point) {
    this.add(new BoxGeometry(...size), color, at, rotation)
  }

  limb(color: string, a: Point, b: Point, start: number, end: number, depth = 1) {
    const v = new Vector3(...b).sub(new Vector3(...a))
    const geo = new CylinderGeometry(end, start, v.length(), Math.max(start,end) < .041 ? 6 : 10).scale(1, 1, depth)
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(up, v.normalize()))
    this.add(geo, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2])
  }

  // Parametric cloth or lock. Wrap joins the last angular sample to the first,
  // keeping one normal at the seam. Column × row must point outwards.
  surface(color: string, columns: number, rows: number, wrap: boolean,
    sample: (u: number, v: number) => Point, shade?: (u: number, v: number) => number) {
    const stride = wrap ? columns : columns + 1
    const count = stride * (rows + 1)
    const rgb = new Color(color)
    const xyz = new Float32Array(count * 3), tint = new Float32Array(count * 3)
    const index = new Uint16Array(columns * rows * 6)
    let current = 0
    for (let j=0; j<=rows; j++) {
      for (let i=0; i<stride; i++) {
        const u = i/columns, v = j/rows
        const k = j*stride+i
        const intensity = shade ? shade(u,v) : 1
        xyz.set(sample(u,v), k*3)
        tint[k*3] = rgb.r*intensity
        tint[k*3+1] = rgb.g*intensity
        tint[k*3+2] = rgb.b*intensity
        if (j === rows || i === columns) continue
        const next = j*stride+(i+1)%stride
        index[current++] = k
        index[current++] = next
        index[current++] = k+stride
        index[current++] = next
        index[current++] = next+stride
        index[current++] = k+stride
      }
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(xyz,3))
    geo.setAttribute('color',new BufferAttribute(tint,3))
    geo.setIndex(new BufferAttribute(index,1))
    geo.computeVertexNormals()
    this.parts.push(geo)
  }

  // Elliptical sweep over a curved axis. The last ring closes to a fine brush tip.
  sweep(color: string, a: Point, b: Point, c: Point, width: number, depth: number,
    end = .025, sheen = 0) {
    const slices = width < .018 ? 5 : width < .04 ? 6 : 8
    const rings = width < .018 ? 3 : width < .04 ? 4 : 5
    this.surface(color,slices,rings,true,(u,t) => {
      const h = 1-t
      const dx = h*(b[0]-a[0]) + t*(c[0]-b[0])
      const dy = h*(b[1]-a[1]) + t*(c[1]-b[1])
      const len = Math.hypot(dx,dy) || 1
      const envelope = .74*h*h + 2.8*t*h + end*t*t
      const radius = envelope * width * Math.cos(u*Math.PI*2) / len
      return [
        a[0]*h*h + b[0]*2*t*h + c[0]*t*t - dy*radius,
        a[1]*h*h + b[1]*2*t*h + c[1]*t*t + dx*radius,
        a[2]*h*h + b[2]*2*t*h + c[2]*t*t + envelope*depth*Math.sin(u*Math.PI*2),
      ]
    }, sheen ? (u,t) => .82 + sheen * Math.max(0, Math.sin(u*Math.PI*2))**5 *
      Math.max(0,1 - Math.abs(t-.34)*4) : undefined)
  }

  merge() {
    const result = mergeGeometries(this.parts)
    for (const part of this.parts) part.dispose()
    this.parts = []
    return result
  }
}
