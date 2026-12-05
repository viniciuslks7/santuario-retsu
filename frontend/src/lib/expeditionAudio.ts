import type { ChapterSite } from '../data/investigations'
import type { FortressRoom } from '../components/scene/fortress/fortressViews'
import { createNoiseBuffer, getAudioContext, isSoundEnabled } from './audioContext'

type Cue = 'turn' | 'try' | 'success' | 'dialogue'

const CUES: Record<Cue, readonly number[]> = {
  turn: [38, 45],
  try: [57, 54],
  success: [57, 64, 69, 73],
  dialogue: [52, 59],
}

type SoundscapeSite = ChapterSite | FortressRoom

const soundscape: Record<SoundscapeSite, { chord: readonly number[]; wind: number; resonance: number }> = {
  belfry: { chord: [40, 47, 55], wind: 740, resonance: 0.7 },
  palimpsest: { chord: [36, 43, 50], wind: 190, resonance: 0.85 },
  cistern: { chord: [38, 45, 52], wind: 460, resonance: 0.45 },
  chamber: { chord: [45, 52, 57], wind: 280, resonance: 1.2 },
  threshold: { chord: [38, 45, 50], wind: 310, resonance: .72 },
  archive: { chord: [43, 50, 55], wind: 155, resonance: 1.1 },
  heart: { chord: [33, 40, 52], wind: 120, resonance: .94 },
}

let sandGrain: AudioBuffer | null = null

export function playSandStep(side: -1 | 1) {
  if (!window.AudioContext || !isSoundEnabled()) return
  const context = getAudioContext()
  if (context.state !== 'running') return
  sandGrain ??= createNoiseBuffer(context, .22)
  const drySand = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const envelope = context.createGain()
  const pan = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null
  const now = context.currentTime
  drySand.buffer = sandGrain
  drySand.playbackRate.value = side === -1 ? .91 : 1.08
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(620, now)
  filter.frequency.exponentialRampToValueAtTime(290, now + .19)
  filter.Q.value = .62
  envelope.gain.setValueAtTime(.0001, now)
  envelope.gain.exponentialRampToValueAtTime(.083, now + .038)
  envelope.gain.exponentialRampToValueAtTime(.0001, now + .2)
  drySand.connect(filter).connect(envelope)
  if (pan) {
    pan.pan.value = side * .21
    envelope.connect(pan).connect(context.destination)
  } else envelope.connect(context.destination)
  drySand.start(now)
  drySand.stop(now + .21)
  drySand.onended = () => { drySand.disconnect(); filter.disconnect(); envelope.disconnect(); pan?.disconnect() }
}

function frequency(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12)
}

export function playExpeditionCue(cue: Cue, step = 0) {
  if (!window.AudioContext || !isSoundEnabled()) return
  const context = getAudioContext()
  const duration = cue === 'turn' ? .19 : cue === 'success' ? .9 : .32
  CUES[cue].forEach((semitone, index) => {
    const start = context.currentTime + (cue === 'turn' ? .018 : .115) * index
    const note = context.createOscillator()
    const volume = context.createGain()
    note.type = cue === 'turn' ? 'triangle' : 'sine'
    note.frequency.value = frequency(semitone + step * 2)
    volume.gain.setValueAtTime(.0001, start)
    volume.gain.exponentialRampToValueAtTime(cue === 'turn' ? .035 : .06, start + .016)
    volume.gain.exponentialRampToValueAtTime(.0001, start + duration)
    note.connect(volume).connect(context.destination)
    note.start(start)
    note.stop(start + duration + .02)
    note.onended = () => { note.disconnect(); volume.disconnect() }
  })
}

export function playRoomAmbience(site: SoundscapeSite) {
  if (!window.AudioContext || !isSoundEnabled()) return
  const context = getAudioContext()
  if (context.state === 'closed') return
  const room = soundscape[site]
  const master = context.createGain()
  master.gain.setValueAtTime(.0001, context.currentTime)
  master.gain.exponentialRampToValueAtTime(.86, context.currentTime + 1.2)
  master.connect(context.destination)
  const voices = room.chord.map((note, index) => {
    const voice = context.createOscillator()
    const gain = context.createGain()
    gain.gain.value = index === 0 ? .015 : .009
    voice.type = 'sine'
    voice.frequency.value = frequency(note)
    voice.connect(gain).connect(master)
    voice.start()
    voice.onended = () => { voice.disconnect(); gain.disconnect() }
    return voice
  })
  const breeze = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const air = context.createGain()
  breeze.buffer = createNoiseBuffer(context, 3)
  breeze.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = room.wind
  filter.Q.value = room.resonance
  air.gain.value = site === 'cistern' ? .036 : .024
  breeze.connect(filter).connect(air).connect(master)
  breeze.start()
  breeze.onended = () => { breeze.disconnect(); filter.disconnect(); air.disconnect(); master.disconnect() }

  return () => {
    if (context.state === 'closed') return
    const now = context.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(.0001, now, .12)
    for (const voice of voices) voice.stop(now + .55)
    breeze.stop(now + .6)
  }
}
