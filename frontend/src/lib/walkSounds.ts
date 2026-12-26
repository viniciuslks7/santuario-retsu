import type { Camera } from 'three'
import { createNoiseBuffer, getAudioContext, isSoundEnabled } from './audioContext'

type Source = 'water' | 'bird' | 'bell' | 'paper'

// Pan in camera space. A turn of the head swaps the ear closest to the source.
export function playNearby(source: Source, x: number, z: number, camera: Camera) {
  if (!window.AudioContext || !isSoundEnabled() || document.hidden) return
  const dx = x - camera.position.x, dz = z - camera.position.z
  const distance = Math.hypot(dx,dz)
  const range = source === 'bell' ? 23 : 16
  if (distance >= range) return
  const ctx = getAudioContext()
  if (ctx.state !== 'running') return
  const right = camera.matrixWorld.elements
  const pan = Math.min(1, Math.max(-1, (dx*right[0] + dz*right[2]) / Math.max(distance,1)))
  const volume = (1 - distance/range)**1.45
  const now = ctx.currentTime

  function emit(sound: AudioScheduledSourceNode, at: number, duration: number, level: number, filter?: BiquadFilterNode) {
    const gain = ctx.createGain()
    const stereo = ctx.createStereoPanner?.()
    gain.gain.setValueAtTime(.00001, at)
    gain.gain.exponentialRampToValueAtTime(Math.max(.00002, level*volume), at+.012)
    gain.gain.exponentialRampToValueAtTime(.00001, at+duration)
    if (filter) sound.connect(filter).connect(gain)
    else sound.connect(gain)
    if (stereo) {
      stereo.pan.value = pan*.89
      gain.connect(stereo).connect(ctx.destination)
    } else gain.connect(ctx.destination)
    sound.start(at)
    sound.stop(at+duration)
    sound.onended = () => { sound.disconnect(); filter?.disconnect(); gain.disconnect(); stereo?.disconnect() }
  }

  if (source === 'paper') {
    const paper = ctx.createBufferSource()
    paper.buffer = createNoiseBuffer(ctx,.39)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1900
    emit(paper, now, .37, .038, filter)
    return
  }
  if (source === 'bell') {
    for (const [hz,level] of [[528,.027],[1127,.012],[1471,.007]]) {
      const ring = ctx.createOscillator()
      ring.frequency.value = hz
      emit(ring,now,1.9,level)
    }
    return
  }
  const sound = ctx.createOscillator()
  const bird = source === 'bird'
  sound.frequency.setValueAtTime(bird ? 1970 : 840, now)
  sound.frequency.exponentialRampToValueAtTime(bird ? 3170 : 1460, now+.067)
  if (bird) sound.frequency.exponentialRampToValueAtTime(2380,now+.13)
  emit(sound, now, bird ? .16 : .22, bird ? .019 : .032)
}
