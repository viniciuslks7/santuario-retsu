import { ENCOUNTERS, type EncounterId } from '../data/expedition'
import { TRAIL_MARKS, type TrailStop, type TrailDestination } from '../data/trails'
import { INVESTIGATION_IDS, type ChapterSite } from '../data/investigations'
import { PATH_STORIES, type PathId } from '../data/pathStories'
import { progressKey } from './expeditionSaves'
import { validFooting } from './walkableTerrain'

export type WalkPose = { x: number; z: number; yaw: number; pitch: number }
export type TrailCheckpoint = { kind: 'trail'; inspecting?: boolean; from: TrailStop; destination: TrailDestination; returnTo?: 'observatory' | 'lia' | ChapterSite | null; fraction: number; yaw: number }
export type WalkCheckpoint = ({ kind: 'free'; examining?: PathId } & WalkPose) | TrailCheckpoint
const key = progressKey('retsu-walk-checkpoint-v1')

export function readCheckpoint(): WalkCheckpoint | null {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!s || !Number.isFinite(s.yaw)) return null
    if (s.kind === 'free' && validFooting(s.x,s.z) && Number.isFinite(s.pitch) && s.pitch >= -.68 && s.pitch <= .55) {
      const examining = typeof s.examining === 'string' && Object.hasOwn(PATH_STORIES, s.examining) ? s.examining as PathId : undefined
      return { kind: 'free', examining, x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
    }
    if (s.kind === 'trail' && typeof s.from === 'string' && Object.hasOwn(TRAIL_MARKS, s.from)
      && Number.isFinite(s.fraction) && s.fraction >= 0 && s.fraction <= 1 && Math.abs(s.yaw) <= 1.05) {
      // The original Portões–Jardins checkpoint stored the encounter directly.
      const id = s.destination?.kind === 'meet' ? s.destination.id : s.encounter
      let destination: TrailDestination
      if (s.destination?.kind === 'observatory') destination = { kind: 'observatory' }
      else if (typeof id === 'string' && Object.hasOwn(ENCOUNTERS, id)) destination = { kind: 'meet', id: id as EncounterId }
      else return null
      const to = destination.kind === 'meet' ? ENCOUNTERS[destination.id].region : 'observatory'
      const returnTo = [...INVESTIGATION_IDS, 'chamber', 'lia', 'observatory'].includes(s.returnTo) ? s.returnTo : null
      if (s.from !== to) return { kind: 'trail', from: s.from, destination, returnTo, inspecting: s.inspecting === true && s.fraction >= .92, fraction: s.fraction, yaw: s.yaw }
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
