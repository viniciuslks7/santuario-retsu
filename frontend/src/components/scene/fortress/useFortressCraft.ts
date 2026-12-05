import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function usePrint(create: () => THREE.Texture) {
  const map = useMemo(() => create(), [create])
  useEffect(() => () => map.dispose(), [map])
  return map
}

export function useMechanism(activated: boolean, reducedMotion: boolean, draw: (progress: number, time: number) => void) {
  const progress = useRef(activated ? 1 : 0)
  useFrame(({ clock }, delta) => {
    progress.current = reducedMotion ? Number(activated)
      : THREE.MathUtils.damp(progress.current, Number(activated), 3.6, Math.min(delta, .1))
    draw(progress.current, reducedMotion ? 0 : clock.elapsedTime)
  })
}
