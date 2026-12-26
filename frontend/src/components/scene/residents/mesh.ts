import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
const up = new Vector3(0, 1, 0)

// Bake each joint into one vertex-coloured mesh. The original weapon cache stays immutable.
export class Parts {
  private parts: BufferGeometry[] = []

  add(shape: BufferGeometry, tint: string | Color, at: Point = [0, 0, 0], rotation: Point = [0, 0, 0]) {
    shape.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...rotation)))
    shape.translate(...at)
    const geo = shape.index ? shape.toNonIndexed() : shape
    if (shape !== geo) shape.dispose()
    const color = new Color(tint)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name)
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    this.parts.push(geo)
  }

  ball(color: string, at: Point, radii: Point, rotation?: Point) {
    this.add(new SphereGeometry(1, 12, 9).scale(...radii), color, at, rotation)
  }

  block(color: string, at: Point, size: Point, rotation?: Point) {
    this.add(new BoxGeometry(...size), color, at, rotation)
  }

  limb(color: string, a: Point, b: Point, start: number, end: number, depth = 1) {
    const v = new Vector3(...b).sub(new Vector3(...a))
    const geo = new CylinderGeometry(end, start, v.length(), 12).scale(1, 1, depth)
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(up, v.normalize()))
    this.add(geo, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2])
  }

  // Successive elliptical rings form a fitted garment, with shallow alternating pleats.
  robe(color: string, rings: Point[], pleats = 0) {
    const points: number[] = [], faces: number[] = []
    const segments = 32
    rings.forEach(([y, width, depth], j) => {
      for (let i = 0; i < segments; i++) {
        const a = i * Math.PI * 2 / segments
        const fold = i % 2 ? 1 - pleats : 1
        points.push(Math.sin(a) * width * fold, y, Math.cos(a) * depth * fold)
        if (!j) continue
        const left = (j - 1) * segments + i, right = (j - 1) * segments + (i + 1) % segments
        faces.push(left, right, left + segments, right, right + segments, left + segments)
      }
    })
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    this.add(geo, color)
  }

  merge() {
    const result = mergeGeometries(this.parts)
    for (const part of this.parts) part.dispose()
    this.parts = []
    return result
  }
}

export function carryWeapon(source: Object3D) {
  const parts = new Parts()
  source.updateMatrixWorld(true)
  source.traverse(node => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return
    const geo = node.geometry.clone().applyMatrix4(node.matrixWorld)
    if (!geo.attributes.normal) geo.computeVertexNormals()
    parts.add(geo, node.material.color)
  })
  const geometry = parts.merge()
  geometry.center()
  geometry.computeBoundingBox()
  const height = geometry.boundingBox!.getSize(new Vector3()).y
  const scale = 1.55 / height
  return geometry.scale(scale, scale, scale)
}
