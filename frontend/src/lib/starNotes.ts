import { getAudioContext, isSoundEnabled } from './audioContext'
import type { ConstellationId } from '../store/useObservatory'

const motifs: Record<ConstellationId, number[]> = {
  heron: [62, 65, 72, 69, 74, 77],
  vessel: [69, 65, 62, 60, 62, 65, 69],
  loom: [64, 71, 67, 74, 69, 76, 71, 79],
  seed: [60, 64, 67, 69, 72],
  pendulum: [72, 64, 72, 62, 72],
  crescent: [76, 74, 71, 69, 64],
  bolt: [76, 69, 74, 67, 64],
  hammer: [60, 62, 67, 64, 67, 72],
  chain: [72, 67, 65, 69, 74],
}

export function playStarNote(chapter: ConstellationId, index: number) {
  if (!isSoundEnabled() || !window.AudioContext) return
  const ctx = getAudioContext()
  const tone = ctx.createOscillator()
  const envelope = ctx.createGain()
  const notes = motifs[chapter]
  tone.frequency.value = 440 * 2 ** ((notes[index % notes.length] - 69) / 12)
  const now = ctx.currentTime
  envelope.gain.setValueAtTime(.0001, now)
  envelope.gain.exponentialRampToValueAtTime(.07, now + .018)
  envelope.gain.exponentialRampToValueAtTime(.0001, now + .7)
  tone.connect(envelope).connect(ctx.destination)
  tone.start(now)
  tone.stop(now + .73)
  tone.onended = () => { tone.disconnect(); envelope.disconnect() }
}
