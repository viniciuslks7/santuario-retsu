import { GARDEN_DISH } from '../../lib/walkPassage'
import { useWaypoint } from '../../store/useWaypoint'
import { watchCheckpoint } from '../../lib/walkCheckpoint'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, InstancedMesh, MathUtils, Object3D, Vector3 } from 'three'
import { TRAIL_MARKS, trailRoute } from '../../data/trails'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { playSandStep } from '../../lib/expeditionAudio'
import { type TrailLeg, useTrail } from '../../store/useTrail'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { TrailWaymark } from './TrailWaymark'
import { PathWaymark } from './PathWaymark'
import { pathBetween } from '../../data/pathStories'

const PACE = 6.4
const EYE_HEIGHT = 2.15

function TrailLights({ curve, segments }: { curve: CatmullRomCurve3; segments: number }) {
  const stakes = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const points = useMemo(() => {
    const count = Math.max(4, Math.floor(curve.getLength() / 3.8))
    return Array.from({ length: count }, (_, index) => {
      const t = (index + 1) / (count + 1)
      const p = curve.getPointAt(t)
      const tangent = curve.getTangentAt(t)
      const side = index % 2 === 0 ? .75 : -.75
      const x = p.x + tangent.z * side, z = p.z - tangent.x * side
      return [x, duneSurfaceHeight(x, z, segments), z] as const
    })
  }, [curve, segments])
  useLayoutEffect(() => {
    const post = new Object3D()
    points.forEach(([x, y, z], index) => {
      post.position.set(x, y + .2, z)
      post.updateMatrix()
      stakes.current?.setMatrixAt(index, post.matrix)
      post.position.y += .23
      post.updateMatrix()
      heads.current?.setMatrixAt(index, post.matrix)
    })
    if (stakes.current) {
      stakes.current.instanceMatrix.needsUpdate = true
      stakes.current.computeBoundingSphere()
    }
    if (heads.current) {
      heads.current.instanceMatrix.needsUpdate = true
      heads.current.computeBoundingSphere()
    }
  }, [points])
  return <>
    <instancedMesh ref={stakes} args={[undefined, undefined, points.length]}>
      <cylinderGeometry args={[.036, .10, .42, 6]} />
      <meshStandardMaterial color="#523e2d" metalness={.6} roughness={.62} />
    </instancedMesh>
    <instancedMesh ref={heads} args={[undefined, undefined, points.length]}>
      <icosahedronGeometry args={[.067, 0]} />
      <meshBasicMaterial color="#ffd87e" toneMapped={false} />
    </instancedMesh>
  </>
}

export function TrailWalkingScene({ leg }: { leg: TrailLeg }) {
  const camera = useThree((s) => s.camera)
  const portrait = useThree((s) => s.size.width < s.size.height * .9)
  const reduced = useExperienceSettings((s) => s.reducedMotion)
  const segments = useExperienceSettings((s) => duneSegments(s.quality === 'cinematic'))
  const curve = useMemo(() => new CatmullRomCurve3(trailRoute(leg.from, leg.to).map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), [leg])
  const length = curve.getLength()
  const destination = TRAIL_MARKS[leg.to]
  const path = pathBetween(leg.from, leg.to)!
  const marker = useMemo(() => {
    const end = curve.getPointAt(1)
    const tangent = curve.getTangentAt(1)
    const [x,z] = leg.to === 'oasis' && path === 'saucer' ? GARDEN_DISH : [end.x + tangent.x * 1.65 + tangent.z * .65, end.z + tangent.z * 1.65 - tangent.x * .65]
    return { position: new Vector3(x, duneSurfaceHeight(x, z, segments), z), yaw: Math.atan2(-tangent.x, -tangent.z) }
  }, [curve, segments, leg.to, path])
  const vectors = useMemo(() => ({
    point: new Vector3(), tangent: new Vector3(), view: new Vector3(),
    arrival: new Vector3(), up: new Vector3(0, 1, 0), aim: new Vector3(),
  }), [])
  const walker = useRef({ distance: (leg.resumeAt?.fraction ?? 0) * length, yaw: leg.resumeAt?.yaw ?? 0, previousStride: 0, travel: 0, foot: 1 as -1 | 1, settled: false, focus: 0 })

  useEffect(() => {
    const { from, destination, returnTo } = leg
    return watchCheckpoint(() => useTrail.getState().leg === leg ? {
      kind: 'trail', from, destination, returnTo, inspecting: useTrail.getState().inspecting, fraction: walker.current.distance / length, yaw: walker.current.yaw,
    } : null)
  }, [leg,length])

  useFrame((_, elapsed) => {
    const { direction, look, stride, inspecting } = useTrail.getState()
    const motion = walker.current
    const delta = Math.min(elapsed, .065)
    const stepLength = stride - motion.previousStride
    motion.previousStride = stride
    const destinationDistance = inspecting ? motion.distance
      : MathUtils.clamp(motion.distance + direction * PACE * delta + stepLength, 0, length)
    motion.travel += Math.abs(destinationDistance - motion.distance)
    motion.distance = destinationDistance
    if (motion.travel >= 1.6) {
      playSandStep(motion.foot)
      motion.foot = motion.foot === 1 ? -1 : 1
      motion.travel = 0
    }
    if (!inspecting) motion.yaw = MathUtils.clamp(motion.yaw + look * delta, -1.05, 1.05)
    const progress = motion.distance / length
    const { point, tangent, view, arrival, up, aim } = vectors
    curve.getPointAt(progress, point)
    curve.getTangentAt(progress, tangent)
    arrival.set(destination.lookAt[0] - point.x, 0, destination.lookAt[1] - point.z).normalize()
    view.copy(tangent).lerp(arrival, MathUtils.smoothstep(progress, .82, 1)).normalize()
    view.applyAxisAngle(up, motion.yaw)
    const bob = !reduced && !inspecting && direction !== 0 && progress > 0 && progress < 1 ? Math.sin(motion.distance * 4) * .027 : 0
    const floor = duneSurfaceHeight(point.x, point.z, segments) + EYE_HEIGHT + bob
    const cameraY = reduced || !motion.settled ? floor : MathUtils.damp(camera.position.y, floor, 9, delta)
    camera.position.set(point.x, cameraY, point.z)
    motion.settled = true
    aim.copy(camera.position).addScaledVector(view, 12)
    aim.y -= .15
    motion.focus = reduced ? Number(inspecting) : MathUtils.damp(motion.focus, Number(inspecting), 7, delta)
    if (motion.focus > .001) {
      arrival.copy(marker.position)
      // Keep the trail object above the choice sheet on a portrait screen.
      arrival.y += portrait ? .30 : .68
      arrival.sub(camera.position).normalize().multiplyScalar(12).add(camera.position)
      aim.lerp(arrival, motion.focus)
    }
    camera.lookAt(aim)
    const waypoint = useWaypoint.getState()
    const bearing = Math.atan2(tangent.x, -tangent.z) - Math.atan2(view.x, -view.z)
    waypoint.report(length - motion.distance, bearing, progress >= .92)
    useTrail.getState().report(Math.floor(progress * 100))
  })

  return <>
    <TrailLights curve={curve} segments={segments} />
    <group position={marker.position} scale={1.4} rotation-y={marker.yaw} name={destination.title}>
      <PathWaymark path={path} />
      {leg.to !== 'oasis' && <group position={[1.18, 0, -.7]} scale={.78}>
        <TrailWaymark stop={leg.to} saved={false} />
      </group>}
    </group>
  </>
}
