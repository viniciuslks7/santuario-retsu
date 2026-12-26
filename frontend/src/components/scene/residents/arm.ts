import { Float32BufferAttribute, MathUtils, type BufferGeometry, type Group, type Mesh } from 'three'

// Rest-space elbow hinge. Two relative targets give a true rotation at any
// angle, with a weighted cuff. Three also applies both targets in the shadow pass.
export const elbowY = -.316
export const elbowZ = .031

export function rigSleeve(geo: BufferGeometry) {
  const { position, normal } = geo.attributes
  for (const channel of ['position','normal'] as const) {
    const source = channel === 'position' ? position : normal
    const parallel = new Float32Array(source.count * 3)
    const perpendicular = new Float32Array(source.count * 3)
    for (let i = 0; i < source.count; i++) {
      const w = MathUtils.smoothstep(-position.getY(i), .277, .395)
      const y = source.getY(i) - (channel === 'position' ? elbowY : 0)
      const z = source.getZ(i) - (channel === 'position' ? elbowZ : 0)
      parallel[3*i+1] = w*y
      parallel[3*i+2] = w*z
      perpendicular[3*i+1] = -w*z
      perpendicular[3*i+2] = w*y
    }
    geo.morphAttributes[channel] = [
      new Float32BufferAttribute(parallel,3), new Float32BufferAttribute(perpendicular,3),
    ]
  }
  geo.morphTargetsRelative = true
  return geo
}

export function bendElbow(mesh: Mesh | null, wrist: Group | null, angle: number) {
  if (!mesh?.morphTargetInfluences) return
  mesh.morphTargetInfluences[0] = Math.cos(angle) - 1
  mesh.morphTargetInfluences[1] = Math.sin(angle)
  if (wrist) wrist.rotation.x = angle
}
