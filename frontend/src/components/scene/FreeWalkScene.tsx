import { useWaypoint } from '../../store/useWaypoint'
import { GARDEN_DISH, passageGuide } from '../../lib/walkPassage'
import { pathBetween } from '../../data/pathStories'
import { PathWaymark } from './PathWaymark'
import { MAP_POSITIONS, type MapSite } from '../../lib/mapPosition'
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { nearbyResident } from '../../data/residents'
import { ROAM_SITES, type RoamSite } from '../../data/roamSites'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { playSandStep } from '../../lib/expeditionAudio'
import { walkOnSand } from '../../lib/walkableTerrain'
import { discoveryCount, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { freeWalkPose, useFreeWalk } from '../../store/useFreeWalk'
import { useShrineStore } from '../../store/useShrineStore'

const WALK_SPEED = 5.4
const EYE = 1.92
// Set the trail object beside the approach, away from doorways and interaction targets.
const relicSites: Record<MapSite, readonly [number, number]> = {
  gate: [1.35, 23.9], oasis: [23.6, 16.1], archive: [-27.25, -15.7],
  dune: [24.8, -15.2], observatory: [-2, -16.4], fortress: [37.3, -32.8],
}

function reachableSite(x: number, z: number, forwardX: number, forwardZ: number) {
  const { answers } = useExpedition.getState()
  const secret = discoveryCount(answers) >= 9 || useShrineStore.getState().stormPhase === 'done'
  const sky = observatoryUnlocked(answers)
  let selected: RoamSite | null = null
  let score = Infinity
  for (const site of ROAM_SITES) {
    if ((site.id === 'chosen' && !secret) || (site.kind === 'observatory' && !sky)) continue
    const dx = site.x - x
    const dz = site.z - z
    const distance = Math.hypot(dx, dz)
    if (distance > site.reach) continue
    const alignment = (dx * forwardX + dz * forwardZ) / Math.max(.01, distance)
    if (alignment < .28 && distance > 1.85) continue
    const preference = distance + (1 - alignment) * 1.7
    if (preference < score) { selected = site; score = preference }
  }
  return selected
}

export function FreeWalkScene() {
  const camera = useThree((s) => s.camera)
  const reduced = useExperienceSettings((s) => s.reducedMotion)
  const segments = useExperienceSettings((s) => duneSegments(s.quality === 'cinematic'))
  const pin = useWaypoint(s => s.site)
  const origin = useWaypoint(s => s.origin)
  const path = pin && origin && pathBetween(origin, pin)
  const gardenDish = path === 'saucer' && pin === 'oasis'
  const relic = pin && (gardenDish ? GARDEN_DISH : relicSites[pin])
  const target = useFreeWalk((s) => s.target)
  const gaze = useMemo(() => new Vector3(), [])
  const distance = useRef({ total: 0, sinceStep: 0, foot: 1 as 1 | -1 })
  const ready = useRef(false)
  const guide = useMemo(() => passageGuide(), [])
  const blockedTime = useRef(0)

  useFrame((_, elapsed) => {
    const keys = useFreeWalk.getState()
    if (!keys.active) return
    const delta = Math.min(.065, elapsed)
    const pose = freeWalkPose
    pose.yaw += keys.turn * 1.45 * delta
    const forwardX = Math.sin(pose.yaw)
    const forwardZ = -Math.cos(pose.yaw)
    const forward = keys.cruising ? 1 : keys.forward
    const stride = WALK_SPEED * (keys.running ? 1.65 : 1) * delta / Math.max(1, Math.hypot(forward, keys.side))
    const dx = (forwardX * forward - forwardZ * keys.side) * stride
    const dz = (forwardZ * forward + forwardX * keys.side) * stride
    const [x, z] = walkOnSand(pose.x, pose.z, dx, dz)
    const step = Math.hypot(x - pose.x, z - pose.z)
    pose.x = x
    pose.z = z
    distance.current.total += step
    distance.current.sinceStep += step
    if (distance.current.sinceStep >= 1.62) {
      playSandStep(distance.current.foot)
      distance.current.foot = distance.current.foot === 1 ? -1 : 1
      distance.current.sinceStep = 0
    }
    const bob = !reduced && step > .001 ? Math.sin(distance.current.total * 3.6) * .034 : 0
    const height = duneSurfaceHeight(x, z, segments) + EYE + bob
    const y = ready.current && !reduced ? MathUtils.damp(camera.position.y, height, 10, delta) : height
    camera.position.set(x, y, z)
    ready.current = true
    gaze.set(x + forwardX * 10, y + Math.tan(pose.pitch) * 10, z + forwardZ * 10)
    if (keys.examining && relic) {
      const [rx, rz] = relic
      const floor = duneSurfaceHeight(rx, rz, segments)
      // Keep tall ribbons and flat pages in view above the sheet without changing the saved pose.
      camera.position.set(rx + 1.6, floor + 2.2, rz + 3.9)
      gaze.set(rx, floor + .67, rz)
    }
    camera.lookAt(gaze)
    const nearby = reachableSite(x, z, forwardX, forwardZ)
    keys.report(nearby, pose.yaw, nearbyResident(x, z, forwardX, forwardZ))
    const waypoint = useWaypoint.getState()
    let arrived = false
    if (waypoint.site) {
      const site = waypoint.site
      const passage = guide(x, z, site)
      const [gx, gz] = passage?.aim ?? MAP_POSITIONS[site]
      const bearing = Math.atan2(gx - x, z - gz) - pose.yaw
      arrived = nearby?.id === (waypoint.site === 'dune' ? 'chosen' : waypoint.site)
      waypoint.report(passage?.meters ?? Math.hypot(gx - x, gz - z), bearing, arrived, !passage)
    }
    blockedTime.current = keys.cruising && step < stride * .1 ? blockedTime.current + delta : 0
    if (keys.cruising && (arrived || blockedTime.current > .4)) keys.setCruising(false, !arrived)
  })

  return <>
    {path && relic && !gardenDish && <group position={[relic[0], duneSurfaceHeight(...relic, segments), relic[1]]} scale={1.4}><PathWaymark path={path} /></group>}
    {target && <group position={[target.x, duneSurfaceHeight(target.x, target.z, segments) + .12, target.z]}>
    <mesh rotation-x={-Math.PI / 2}>
      <ringGeometry args={[.95, 1.03, 32]} />
      <meshBasicMaterial color="#f7cd88" toneMapped={false} transparent opacity={.68} depthWrite={false} />
    </mesh>
  </group>}
  </>
}
