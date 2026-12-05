import * as THREE from 'three'
import type { LiaChoice, LiaStage } from '../../../data/liaEpilogue'
import type { Point } from '../investigation/roomGeometry'

export type { LiaChoice as Pick, LiaStage as Visit } from '../../../data/liaEpilogue'
export type { Verdict } from '../../../data/investigations'
export type Decisions = Partial<Record<LiaStage, LiaChoice>>

export const WATCH_STONES: Point[] = [
  [-4.04, 0, 1.3],
  [-4.91, 0, -1.22],
  [-5.92, 0, -3.59],
  [-6.91, 0, -6.21],
  [-8.15, 0, -8.89],
  [-8.83, 0, -11.69],
  [-10.39, 0, -15.1],
]

export const TABLE_CENTER: Point = [.38, 0, 2.35]
export const BICA_CENTER: Point = [4.02, 0, -1.45]

export function postHeight(x: number, z: number) {
  const near = Math.hypot(x, z)
  const slope = THREE.MathUtils.smoothstep(near, 8, 21)
  const dune = .68 * Math.sin(x * .19 + z * .14) + .31 * Math.cos(x * .39 - z * .19)
  const flecks = .046 * Math.sin(x * .63 + z * .78)
  return flecks + dune * slope - .03
}
