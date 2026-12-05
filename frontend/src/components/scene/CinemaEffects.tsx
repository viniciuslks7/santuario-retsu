import type { RefObject } from 'react'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import type { EffectComposer as Composer } from 'postprocessing'

export function CinemaEffects({ composer, reducedMotion }: { composer: RefObject<Composer | null>; reducedMotion: boolean }) {
  return <EffectComposer ref={composer} multisampling={4}>
    <Bloom mipmapBlur intensity={0.38} luminanceThreshold={1.2} luminanceSmoothing={0.3} />
    <Noise opacity={reducedMotion ? 0 : 0.012} />
    <Vignette eskil={false} offset={0.28} darkness={0.46} />
  </EffectComposer>
}
