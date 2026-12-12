import { ENCOUNTERS, type EncounterId } from '../data/expedition'
import { progressKey } from './expeditionSaves'
import { validFooting } from './walkableTerrain'

export type WalkPose = { x: number; z: number; yaw: number; pitch: number }
export type TrailCheckpoint = { kind: 'trail'; from: 'gate' | 'oasis'; encounter: EncounterId; fraction: number; yaw: number }
export type WalkCheckpoint = ({ kind: 'free' } & WalkPose) | TrailCheckpoint
const key = progressKey('retsu-walk-checkpoint-v1')

export function readCheckpoint(): WalkCheckpoint | null {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!s || !Number.isFinite(s.yaw)) return null
    if (s.kind === 'free' && validFooting(s.x,s.z) && Number.isFinite(s.pitch) && s.pitch >= -.68 && s.pitch <= .55) {
      return { kind: 'free', x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
    }
    if (s.kind === 'trail' && typeof s.encounter === 'string' && Object.hasOwn(ENCOUNTERS,s.encounter)
      && Number.isFinite(s.fraction) && s.fraction >= 0 && s.fraction <= 1 && Math.abs(s.yaw) <= 1.05) {
      const encounter = s.encounter as EncounterId
      const to = ENCOUNTERS[encounter].region
      if ((s.from === 'gate' && to === 'oasis') || (s.from === 'oasis' && to === 'gate'))
        return { kind: 'trail', from: s.from, encounter, fraction: s.fraction, yaw: s.yaw }
    }
  } catch { /* Older saves and unavailable storage start normally. */ }
  return null
}

export function clearCheckpoint() {
  try { localStorage.removeItem(key) } catch { /* Optional local storage. */ }
}

export function saveCheckpoint(value: WalkCheckpoint) {
  try { localStorage.setItem(key,JSON.stringify(value)) } catch { /* Continue in this session. */ }
}

// pagehide covers ordinary navigation. Periodic saves cover a mobile tab reclaimed without notice.
export function watchCheckpoint(snapshot: () => WalkCheckpoint | null) {
  let previous = ''
  function save() {
    const value = snapshot()
    if (!value) return
    const serial = JSON.stringify(value)
    if (serial !== previous) { saveCheckpoint(value); previous = serial }
  }
  function hidden() { if (document.hidden) save() }
  save()
  const timer = window.setInterval(save, 1400)
  window.addEventListener('pagehide',save)
  window.addEventListener('blur',save)
  document.addEventListener('freeze',save)
  document.addEventListener('visibilitychange',hidden)
  return () => {
    window.clearInterval(timer)
    window.removeEventListener('pagehide',save)
    window.removeEventListener('blur',save)
    document.removeEventListener('freeze',save)
    document.removeEventListener('visibilitychange',hidden)
  }
}
