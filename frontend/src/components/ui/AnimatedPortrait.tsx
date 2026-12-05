import { useCallback, useEffect, useRef, useState } from 'react'
import type { EncounterId } from '../../data/expedition'
import { assetUrl, portraitUrl } from '../../lib/assetUrl'

type PortraitId = EncounterId | 'lia' | 'lyana'

export function AnimatedPortrait({ id, alt, active, lazy = false }: {
  id: PortraitId
  alt: string
  active: boolean
  lazy?: boolean
}) {
  const frame = useRef<HTMLSpanElement>(null)
  const resumeAt = useRef(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const letter = element.closest('details')
    let inView = false
    const update = () => setVisible(inView && !motion.matches && (!letter || letter.open))
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0
      update()
    }, { threshold: [0, 0.01] })
    observer.observe(element)
    motion.addEventListener('change', update)
    letter?.addEventListener('toggle', update)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', update)
      letter?.removeEventListener('toggle', update)
    }
  }, [])

  const attachMovie = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return
    video.defaultMuted = true
    void video.play().catch(() => { /* The illustrated poster stays visible if playback is blocked. */ })
    return () => {
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) resumeAt.current = video.currentTime
      video.pause()
    }
  }, [])

  return <span ref={frame} className="animated-portrait">
    <img src={portraitUrl(id)} alt={alt} width="648" height="864"
      loading={lazy ? 'lazy' : 'eager'} fetchPriority={lazy ? 'auto' : 'high'} />
    {active && visible && <video ref={attachMovie} aria-hidden="true" tabIndex={-1}
      src={assetUrl(`portraits/motion/${id}.mp4${id === 'chosen' ? '?v=2' : ''}`)} autoPlay loop muted playsInline disablePictureInPicture
      onLoadedMetadata={({ currentTarget }) => {
        if (resumeAt.current > 0 && resumeAt.current < currentTarget.duration) currentTarget.currentTime = resumeAt.current
      }}
      onPlaying={({ currentTarget }) => { currentTarget.dataset.playing = 'true' }}
      onError={({ currentTarget }) => { delete currentTarget.dataset.playing }} />}
  </span>
}
