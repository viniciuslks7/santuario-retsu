import { create } from 'zustand'
import { pathIds, type PathId } from '../data/pathStories'
import { progressKey } from '../lib/expeditionSaves'

type Answer = 0 | 1
export type Choices = Partial<Record<PathId, Answer>>
function key(id: PathId) {
  return progressKey(id === 'saucer' ? 'retsu-garden-saucer-v1' : 'retsu-path-choice-v1/' + id)
}
function read() {
  const choices: Choices = {}
  try {
    for (const id of pathIds) {
      const raw = localStorage.getItem(key(id))
      if (raw === (id === 'saucer' ? 'water' : '0')) choices[id] = 0
      if (raw === (id === 'saucer' ? 'sand' : '1')) choices[id] = 1
    }
  } catch { /* Choices still work during the visit. */ }
  return choices
}

const initial = read()

export const usePathChoices = create<{
  choices: Choices
  choose: (id: PathId, answer: Answer) => void
  family: boolean
  returnBirds: () => void
}>((set, get) => ({
  choices: initial,
  family: initial.saucer === 0,
  returnBirds: () => {
    if (!get().family && get().choices.saucer === 0) set({ family: true })
  },
  choose: (id, answer) => {
    if (get().choices[id] !== undefined) return
    set(state => ({ choices: { ...state.choices, [id]: answer } }))
    try { localStorage.setItem(key(id), id === 'saucer' ? ['water', 'sand'][answer] : String(answer)) } catch { /* Keep the in-memory choice. */ }
  },
}))
