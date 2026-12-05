import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useExpedition } from '../../store/useExpedition'

/** Durante a inspeção, arrastar em qualquer lugar do canvas gira a arma
 *  (turntable no Y + inclinação limitada no X). O OrbitControls está
 *  desabilitado nesse estado, então o arrasto não briga com a câmera; o
 *  clique raso na areia (delta < 4) continua voltando pra visão geral.
 *  Ao sair da inspeção, a arma volta suavemente pro ângulo original. */
export function useInspectSpin(active: boolean, storyStudy = false) {
  const groupRef = useRef<THREE.Group>(null)
  const target = useRef({ yaw: 0, pitch: 0 })
  const pointer = useRef<number | null>(null)
  const last = useRef<[number, number]>([0, 0])
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const manuallyRotated = useRef(false)

  useEffect(() => {
    if (!active && !storyStudy) return
    const el = gl.domElement
    const down = (e: PointerEvent) => {
      if (pointer.current !== null || e.button !== 0) return
      pointer.current = e.pointerId
      manuallyRotated.current = true
      last.current = [e.clientX, e.clientY]
    }
    const move = (e: PointerEvent) => {
      if (pointer.current !== e.pointerId) return
      const [lx, ly] = last.current
      last.current = [e.clientX, e.clientY]
      const yaw = (e.clientX - lx) * .009
      const pitch = (e.clientY - ly) * .005
      if (storyStudy) {
        useExpedition.getState().dragWeapon(yaw, pitch)
        return
      }
      target.current.yaw += yaw
      target.current.pitch = THREE.MathUtils.clamp(target.current.pitch + pitch, -.55, .55)
      invalidate()
    }
    const up = (e: PointerEvent) => {
      if (pointer.current === e.pointerId) pointer.current = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      pointer.current = null
    }
  }, [active, gl, invalidate, storyStudy])

  // Demand rendering still needs a frame when a drag changes the pivot.
  useEffect(() => {
    if (!storyStudy) return
    return useExpedition.subscribe((state, previous) => {
      if (state.weaponTurn !== previous.weaponTurn || state.weaponPitch !== previous.weaponPitch) invalidate()
    })
  }, [storyStudy, invalidate])

  useFrame((_, delta) => {
    if (!active) {
      manuallyRotated.current = false
      target.current.pitch = 0
    }
    // Turntable motion stays on the same pivot as touch inspection. A drag
    // hands control to the visitor until they leave this artifact.
    if (!reducedMotion && pointer.current === null && !manuallyRotated.current) {
      target.current.yaw += Math.min(delta, .05) * (active ? .22 : .3)
    }
    const g = groupRef.current
    if (!g) return
    const { weaponTurn, weaponPitch } = useExpedition.getState()
    const yaw = storyStudy ? weaponTurn : target.current.yaw
    const pitch = storyStudy ? weaponPitch : target.current.pitch
    if (reducedMotion) g.rotation.set(pitch, yaw, 0)
    else {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, yaw, 8, delta)
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pitch, 8, delta)
    }
  })

  return groupRef
}
