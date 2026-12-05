import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { LENS_EYE, SKY_DIRECTIONS, STAR_DISTANCE } from '../../lib/skyDirections'
import { useObservatory } from '../../store/useObservatory'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { CLAN_SHOT, LANDMARK_SHOTS, ENCOUNTER_SHOTS, getShot, OBSERVATORY_SHOT, OVERVIEW_SHOT } from '../../lib/cameraShots'
import { useExpedition } from '../../store/useExpedition'

export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const aspect = useThree((s) => s.size.width / s.size.height)
  const height = useThree((s) => s.size.height)
  const selected = useShrineStore((s) => s.selectedSibling)
  const clanOpen = useShrineStore((s) => s.clanOpen)
  const landmark = useShrineStore((s) => s.activeLandmark)
  const revision = useShrineStore((s) => s.viewRevision)
  const entered = useShrineStore((s) => s.hasEntered)
  const firstRunRef = useRef(true)
  const viewing = useObservatory((s) => s.viewing)
  const gamebook = useExpedition((s) => !s.free)
  const encounter = useExpedition((s) => s.started && !s.free ? s.active : null)
  const studying = useExpedition((s) => s.studying)
  const overlook = useExpedition((s) => !s.free && s.overlook)
  const returnedToGate = useExpedition((s) => s.answers.chosen === 1)
  const returnShot = useRef<{ position: Vector3; target: Vector3; fov: number } | null>(null)
  useEffect(() => () => useShrineStore.getState().setAnimating(false), [])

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
      camera.updateProjectionMatrix()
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
      return
    }
    const inspecting = Boolean(selected) || clanOpen || Boolean(landmark)
    const shrineShot = landmark ? LANDMARK_SHOTS[landmark] : clanOpen ? CLAN_SHOT : selected ? getShot(selected) : OVERVIEW_SHOT
    const encounterShot = encounter === 'chosen' && returnedToGate ? ENCOUNTER_SHOTS.iwao : encounter && ENCOUNTER_SHOTS[encounter]
    const storyShot = overlook ? OBSERVATORY_SHOT : encounter && (studying ? getShot(encounter) : encounterShot)
    const shot = storyShot || shrineShot
    const reduced = useExperienceSettings.getState().reducedMotion
    const initial = firstRunRef.current
    firstRunRef.current = false
    controls.enabled = false
    // Distância do close cresce quando o FOV horizontal fica estreito.
    const closeDistance = height < 200 ? 2.1 : height < 330 ? 1.7 : 1.35
    const framing = storyShot ? Math.max(1, .53 / aspect) : inspecting ? Math.max(closeDistance, 1.12 / aspect) : Math.max(1.13, 0.73 / aspect)
    const [tx, ty, tz] = shot.target
    const position = { x: tx + (shot.position[0] - tx) * framing, y: ty + (shot.position[1] - ty) * framing, z: tz + (shot.position[2] - tz) * framing }
    useShrineStore.getState().setAnimating(true)
    const tl = gsap.timeline({
      defaults: { duration: initial || reduced ? 0 : 1.7, ease: 'power3.inOut' },
      onUpdate: () => controls.update(),
      onComplete: () => {
        controls.enabled = !gamebook && !selected && !clanOpen
        useShrineStore.getState().setAnimating(false)
      },
    })
    tl.to(camera.position, position, 0)
    tl.to(controls.target, { x: tx, y: ty, z: tz }, 0)
    return () => { tl.kill() }
  }, [selected, clanOpen, landmark, revision, entered, aspect, height, controls, camera, viewing, gamebook, encounter, studying, overlook, returnedToGate])
  return null
}
