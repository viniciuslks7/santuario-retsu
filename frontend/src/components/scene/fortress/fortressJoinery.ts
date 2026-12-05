import * as THREE from 'three'
import type { Point } from '../investigation/roomGeometry'
import type { SceneryPiece } from '../SceneryInstances'

export const colors = {
  basalt: '#394346', ash: '#606663', pale: '#918b79', wood: '#714536', red: '#9a4934',
  coal: '#302f30', ink: '#314149', gold: '#bb9055', bronze: '#866c4a', paper: '#cdba94',
}
export type Kind = 'stone' | 'timber' | 'metal' | 'paper' | 'light' | 'roundWood' | 'roundMetal' | 'roundPaper' | 'roundStone'
type Inventory = Partial<Record<Kind, SceneryPiece[]>>

export class Carpentry {
  pieces: Inventory = {}

  part(kind: Kind, at: Point, size: Point, color: string, rotation?: Point) {
    const bin = this.pieces[kind] ?? (this.pieces[kind] = [])
    bin.push({ position: at, scale: size, color, rotation })
  }

  strut(kind: Kind, from: Point, to: Point, thickness: number, color: string, depth = thickness) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to)
    const direction = b.clone().sub(a)
    const length = direction.length()
    const spin = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
    const euler = new THREE.Euler().setFromQuaternion(spin)
    this.part(kind, a.lerp(b, .5).toArray(), [thickness, length, depth], color, [euler.x, euler.y, euler.z])
  }
}

export function facadeGrille(model: Carpentry, x: number, y: number, z: number, width: number, height: number, tint = colors.wood) {
  for (const edge of [-1, 1]) {
    model.part('timber', [x + edge * width / 2, y, z], [.12, height + .14, .12], tint)
    model.part('timber', [x, y + edge * height / 2, z], [width, .12, .12], tint)
  }
  const count = Math.max(2, Math.round(width / .41))
  for (let i = 1; i < count; i++) model.part('timber', [x + (i / count - .5) * width, y, z], [.041, height, .066], tint)
  for (let i = 1; i < 5; i++) model.part('timber', [x, y + (i / 5 - .5) * height, z + .018], [width, .044, .065], tint)
}
