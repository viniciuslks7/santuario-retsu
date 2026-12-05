import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import { ECHO_ORDER } from '../data/echoes'
import type { LandmarkId } from './useShrineStore'

const storageKey = progressKey('retsu-echoes-v1')

function readSolved(): LandmarkId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(stored) ? ECHO_ORDER.filter((id) => stored.includes(id)) : []
  } catch {
    return []
  }
}

interface EchoState {
  active: LandmarkId | null
  solved: LandmarkId[]
  open: (id: LandmarkId) => void
  close: () => void
  solve: (id: LandmarkId) => void
}

export const useEchoes = create<EchoState>((set) => ({
  active: null,
  solved: readSolved(),
  open: (id) => set({ active: id }),
  close: () => set({ active: null }),
  solve: (id) => set((state) => {
    const known = new Set([...readSolved(), ...state.solved, id])
    const solved = ECHO_ORDER.filter((place) => known.has(place))
    try { localStorage.setItem(storageKey, JSON.stringify(solved)) } catch { /* Continue in memory. */ }
    return { solved }
  }),
}))
