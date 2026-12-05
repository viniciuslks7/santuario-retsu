import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { LENS_EYE, SKY_DIRECTIONS, STAR_DISTANCE } from '../../lib/skyDirections'
import { useObservatory } from '../../store/useObservatory'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { CLAN_SHOT, FIELD_SHOTS, LANDMARK_SHOTS, LIA_SHOTS, ENCOUNTER_SHOTS, getShot, OBSERVATORY_SHOT, OVERVIEW_SHOT, SPRING_CHANNEL_SHOT } from '../../lib/cameraShots'
import { useExpedition } from '../../store/useExpedition'
import { useInvestigations } from '../../store/useInvestigations'
import { useTrail } from '../../store/useTrail'
import { liaStage, useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useScenery } from '../../store/useScenery'
import { useFreeWalk } from '../../store/useFreeWalk'
import { useFortress } from '../../store/useFortress'
import { FORTRESS_VIEWS } from './fortress/fortressViews'

export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const aspect = useThree((s) => s.size.width / s.size.height)
  const height = useThree((s) => s.size.height)
  const width = useThree((s) => s.size.width)
  const selected = useShrineStore((s) => s.selectedSibling)
  const clanOpen = useShrineStore((s) => s.clanOpen)
  const landmark = useShrineStore((s) => s.activeLandmark)
  const revision = useShrineStore((s) => s.viewRevision)
  const entered = useShrineStore((s) => s.hasEntered)
  const firstRunRef = useRef(true)
  const viewing = useObservatory((s) => s.viewing)
  const tracing = useObservatory((s) => s.tracing)
  const gamebook = useExpedition((s) => !s.free)
  const started = useExpedition((s) => s.started)
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const encounter = useExpedition((s) => s.started && !s.free ? s.active : null)
  const field = useInvestigations((s) => s.active)
  const springRunning = useInvestigations((s) => s.solved.includes('cistern'))
  const interior = encounter ? field : null
  const walking = useTrail((s) => s.leg !== null)
  const epilogue = useLiaEpilogue((s) => s.active ? liaStage(s.stageIndex) : null)
  const postcard = encounter ? epilogue : null
  const previousPostcard = useRef(false)
  const panorama = useScenery((s) => s.active)
  const freeWalk = useFreeWalk((s) => s.active)
  const fortressRoom = useFortress((s) => s.room)
  const fortressFraming = useRef(false)
  const studying = useExpedition((s) => s.studying)
  const weaponClose = useExpedition((s) => s.weaponClose)
  const overlook = useExpedition((s) => !s.free && s.overlook)
  const returnedToGate = useExpedition((s) => s.answers.chosen === 1)
  const returnShot = useRef<{ position: Vector3; target: Vector3; fov: number } | null>(null)
  useEffect(() => () => useShrineStore.getState().setAnimating(false), [])

  useFrame(({ clock }) => {
    if (!controls || !(aspect > 0) || !gamebook || started || reducedMotion || panorama || viewing || useShrineStore.getState().isAnimating) return
    const framing = Math.max(1.13, .73 / aspect)
    const [x, y, z] = OVERVIEW_SHOT.position
    const [tx, ty, tz] = OVERVIEW_SHOT.target
    const angle = Math.sin(clock.elapsedTime * .15) * .065
    const driftX = (x - tx) * Math.cos(angle) + (z - tz) * Math.sin(angle)
    const driftZ = (z - tz) * Math.cos(angle) - (x - tx) * Math.sin(angle)
    camera.position.set(tx + driftX * framing, ty + (y - ty) * framing, tz + driftZ * framing)
    camera.lookAt(controls.target)
  })

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const target = window as unknown as Record<string, unknown>
    target.__shrineStore = useShrineStore
    target.__shrineDebug = () => ({
      selected: useShrineStore.getState().selectedSibling,
      isAnimating: useShrineStore.getState().isAnimating,
      camera: camera.position.toArray().map((n) => Math.round(n * 10) / 10),
      target: controls?.target.toArray().map((n) => Math.round(n * 10) / 10),
      hasControls: Boolean(controls),
    })
  }, [camera, controls])

  useEffect(() => {
    if (!controls) return
    if (fortressRoom && camera instanceof PerspectiveCamera) {
      fortressFraming.current = true
      const view = FORTRESS_VIEWS[fortressRoom]
      controls.enabled = false
      camera.position.set(...view.position)
      controls.target.set(...view.target)
      camera.lookAt(controls.target)
      camera.fov = view.fov + Math.max(0, .55 - aspect) * 48
      const shortLandscape = aspect > 1 && height <= 544
      if (width > 0 && height > 0) {
        camera.setViewOffset(width, height, shortLandscape ? width * .14 : 0,
          shortLandscape ? 0 : height * (aspect < 1 ? .14 : .075), width, height)
      } else camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      useShrineStore.getState().setAnimating(false)
      invalidate()
      return
    }
    if (fortressFraming.current && camera instanceof PerspectiveCamera) {
      fortressFraming.current = false
      camera.fov = 45
      camera.clearViewOffset()
    }
    if (panorama) {
      if (camera instanceof PerspectiveCamera) camera.clearViewOffset()
      const distance = camera.position.distanceTo(controls.target)
      const azimuth = controls.getAzimuthalAngle()
      const original = {
        minDistance: controls.minDistance, maxDistance: controls.maxDistance,
        minAzimuthAngle: controls.minAzimuthAngle, maxAzimuthAngle: controls.maxAzimuthAngle,
      }
      controls.minDistance = Math.min(original.minDistance, distance * .75)
      controls.maxDistance = distance * 1.23
      controls.minAzimuthAngle = interior || postcard ? azimuth - .36 : -Infinity
      controls.maxAzimuthAngle = interior || postcard ? azimuth + .36 : Infinity
      controls.enabled = true
      invalidate()
      return () => { Object.assign(controls, original) }
    }
    if (camera instanceof PerspectiveCamera) {
      if ((interior || postcard) && !viewing && width > 0 && height > 0) {
        // Reserve screen space for the field notes and keep the mechanisms above them.
        const offset = postcard ? (aspect < 1 ? .18 : height < 510 ? .15 : .075)
          : interior === 'chamber' ? .055 : aspect >= 1 ? (height < 510 ? .18 : .075) : height < 640 ? .26 : .13
        camera.setViewOffset(width, height, postcard && aspect < 1 ? width * .13 : 0, height * offset, width, height)
      } else camera.clearViewOffset()
    }
    if (freeWalk || (walking && !interior && gamebook)) {
      controls.enabled = false
      useShrineStore.getState().setAnimating(false)
      return
    }
    if (viewing && camera instanceof PerspectiveCamera) {
      returnShot.current ??= {
        position: camera.position.clone(), target: controls.target.clone(), fov: camera.fov,
      }
      controls.enabled = false
      camera.position.set(...LENS_EYE)
      const aim = new Vector3(...SKY_DIRECTIONS[viewing]).multiplyScalar(STAR_DISTANCE)
      camera.lookAt(aim)
      // Give portrait and landscape visitors the same minimum field of view.
      camera.fov = 2 * Math.atan(Math.tan(Math.PI / 18) / Math.min(1, aspect)) * 180 / Math.PI
      if (tracing && width > 0 && height > 0) {
        camera.setViewOffset(width, height, 0, height * (aspect < 1 ? .15 : .1), width, height)
      } else camera.updateProjectionMatrix()
      invalidate()
      useShrineStore.getState().setAnimating(false)
      return
    }
    if (returnShot.current && camera instanceof PerspectiveCamera) {
      const previous = returnShot.current
      returnShot.current = null
      camera.position.copy(previous.position)
      controls.target.copy(previous.target)
      camera.fov = previous.fov
      camera.updateProjectionMatrix()
      controls.update()
      controls.enabled = !gamebook && !selected && !clanOpen
      invalidate()
      return
    }
    const inspecting = Boolean(selected) || clanOpen || Boolean(landmark)
    const shrineShot = landmark === 'oasis' && springRunning ? SPRING_CHANNEL_SHOT
      : landmark ? LANDMARK_SHOTS[landmark] : clanOpen ? CLAN_SHOT : selected ? getShot(selected) : OVERVIEW_SHOT
    const encounterShot = encounter === 'mizuki' && springRunning ? SPRING_CHANNEL_SHOT
      : encounter === 'chosen' && returnedToGate ? ENCOUNTER_SHOTS.iwao : encounter && ENCOUNTER_SHOTS[encounter]
    const storyShot = overlook ? OBSERVATORY_SHOT : encounter && (studying ? getShot(encounter) : encounterShot)
    const shot = postcard ? LIA_SHOTS[postcard] : interior ? FIELD_SHOTS[interior] : storyShot || shrineShot
    const initial = firstRunRef.current
    const changingPostcard = previousPostcard.current !== Boolean(postcard)
    previousPostcard.current = Boolean(postcard)
    firstRunRef.current = false
    controls.enabled = false
    // Distância do close cresce quando o FOV horizontal fica estreito.
    const closeDistance = height < 200 ? 2.1 : height < 330 ? 1.7 : 1.35
    const framing = interior || postcard ? Math.max(1, .51 / aspect)
      : storyShot ? Math.max(1, .53 / aspect) * (studying && weaponClose ? .8 : 1)
      : inspecting ? Math.max(closeDistance, 1.12 / aspect) : Math.max(1.13, .73 / aspect)
    const [tx, ty, tz] = shot.target
    const position = { x: tx + (shot.position[0] - tx) * framing, y: ty + (shot.position[1] - ty) * framing, z: tz + (shot.position[2] - tz) * framing }
    const sameShot = Math.hypot(camera.position.x - position.x, camera.position.y - position.y, camera.position.z - position.z) < .01 &&
      Math.hypot(controls.target.x - tx, controls.target.y - ty, controls.target.z - tz) < .01
    if (initial || reducedMotion || interior || changingPostcard || sameShot) {
      camera.position.set(position.x, position.y, position.z)
      controls.target.set(tx, ty, tz)
      controls.update()
      camera.updateMatrixWorld()
      controls.enabled = !gamebook && !selected && !clanOpen
      useShrineStore.getState().setAnimating(false)
      invalidate()
      return
    }
    useShrineStore.getState().setAnimating(true)
    const tl = gsap.timeline({
      defaults: { duration: 1.7, ease: 'power3.inOut' },
      onUpdate: () => {
        controls.update()
        camera.updateMatrixWorld()
      },
      onComplete: () => {
        controls.enabled = !gamebook && !selected && !clanOpen
        useShrineStore.getState().setAnimating(false)
        invalidate()
      },
    })
    tl.to(camera.position, position, 0)
    tl.to(controls.target, { x: tx, y: ty, z: tz }, 0)
    return () => { tl.kill() }
  }, [selected, clanOpen, landmark, revision, entered, aspect, height, width, controls, camera, invalidate, viewing, tracing, gamebook, encounter, studying, weaponClose, overlook, returnedToGate, interior, walking, postcard, panorama, freeWalk, fortressRoom, reducedMotion, springRunning])
  return null
}
