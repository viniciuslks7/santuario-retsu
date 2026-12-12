import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'

type Choice = 'water' | 'sand'
const key = progressKey('retsu-garden-saucer-v1')
function read(): Choice | null {
  try {
    const choice = localStorage.getItem(key)
    return choice === 'water' || choice === 'sand' ? choice : null
  } catch { return null }
}

export const useRainDish = create<{ choice: Choice | null; choose: (choice: Choice) => void }>((set, get) => ({
  choice: read(),
  choose: (choice) => {
    if (get().choice) return
    set({ choice })
    try { localStorage.setItem(key, choice) } catch { /* The scene still responds for this visit. */ }
  },
}))
