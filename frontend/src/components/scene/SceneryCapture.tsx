import { useEffect, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import type { EffectComposer } from 'postprocessing'
import { useScenery } from '../../store/useScenery'

function fileName(title: string) {
  return 'retsu-' + title.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png'
}

export function SceneryCapture({ composer }: { composer: RefObject<EffectComposer | null> }) {
  const pending = useScenery((s) => s.active && s.capture === 'saving')
  const { gl, scene, camera, invalidate } = useThree()

  useEffect(() => {
    if (!pending) return
    let cancelled = false
    const frame = requestAnimationFrame(() => {
      try {
        // Draw and read in the same task so preview rendering can keep
        // preserveDrawingBuffer disabled on mobile.
        const previous = gl.getRenderTarget()
        gl.setRenderTarget(null)
        try {
          if (composer.current) composer.current.render(0)
          else gl.render(scene, camera)
          gl.domElement.toBlob((blob) => {
            if (cancelled) return
            if (!blob) { useScenery.getState().finish(false); return }
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = fileName(useScenery.getState().title)
            document.body.append(link)
            link.click()
            link.remove()
            window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            useScenery.getState().finish(true)
          }, 'image/png')
        } finally {
          gl.setRenderTarget(previous)
          invalidate()
        }
      } catch {
        if (!cancelled) useScenery.getState().finish(false)
      }
    })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [pending, gl, scene, camera, invalidate, composer])
  return null
}
