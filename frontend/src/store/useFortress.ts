import { create } from 'zustand'
import type { FortressRoom } from '../components/scene/fortress/fortressViews'
import { FORTRESS_ROOMS } from '../data/fortress'
import { playExpeditionCue } from '../lib/expeditionAudio'
import { progressKey } from '../lib/expeditionSaves'

const key = progressKey('retsu-fortress-v1')

interface FortressProgress {
  discovered: boolean
  opened: number
}

function readProgress(): FortressProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved?.discovered === true) {
      const opened = Number.isInteger(saved.opened) ? Math.max(0, Math.min(saved.opened, FORTRESS_ROOMS.length)) : 0
      return { discovered: true, opened }
    }
  } catch { /* The visit still works when local storage is unavailable. */ }
  return { discovered: false, opened: 0 }
}

interface FortressState extends FortressProgress {
  room: FortressRoom | null
  enter: () => void
  leave: () => void
  go: (room: FortressRoom) => void
  activate: () => void
}

export const useFortress = create<FortressState>((set, get) => ({
  ...readProgress(),
  room: null,
  enter: () => {
    if (get().room) return
    const saved = readProgress()
    const opened = Math.max(get().opened, saved.opened)
    set({ discovered: true, opened, room: FORTRESS_ROOMS[Math.min(opened, FORTRESS_ROOMS.length - 1)] })
  },
  leave: () => set({ room: null }),
  go: (room) => {
    const next = FORTRESS_ROOMS.indexOf(room)
    if (get().room && next >= 0 && next <= get().opened) set({ room })
  },
  activate: () => {
    const { room, opened } = get()
    if (room === null || FORTRESS_ROOMS[opened] !== room) return
    set({ opened: opened + 1 })
    playExpeditionCue(room === 'heart' ? 'success' : 'turn', opened)
  },
}))

useFortress.subscribe((state, previous) => {
  if (state.discovered === previous.discovered && state.opened === previous.opened) return
  try {
    const opened = Math.max(state.opened, readProgress().opened)
    localStorage.setItem(key, JSON.stringify({ discovered: state.discovered, opened }))
  } catch { /* Keep this visit playable in memory. */ }
})
