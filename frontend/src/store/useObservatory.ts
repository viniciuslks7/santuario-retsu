import { create } from 'zustand'

export type ConstellationId = 'heron' | 'vessel' | 'loom'
const storageKey = 'retsu-observatory-v1'

export function isConstellation(id: unknown): id is ConstellationId {
  return id === 'heron' || id === 'vessel' || id === 'loom'
}

function readCompleted(): ConstellationId[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(data) ? [...new Set(data.filter(isConstellation))] : []
  } catch { return [] }
}

interface ObservatoryState {
  active: boolean
  sceneReady: boolean
  chapter: ConstellationId
  viewing: ConstellationId | null
  starIndex: number
  completed: ConstellationId[]
  open: (chapter?: ConstellationId) => void
  close: () => void
  choose: (chapter: ConstellationId) => void
  complete: (chapter: ConstellationId) => void
  viewSky: (chapter: ConstellationId) => void
  focusStar: (index: number) => void
  setSceneReady: (ready: boolean) => void
}

export const useObservatory = create<ObservatoryState>((set) => ({
  active: false, sceneReady: false, chapter: 'heron', viewing: null, starIndex: 0,
  completed: readCompleted(),
  open: (chapter) => set((state) => ({ active: true, viewing: null, chapter: chapter ?? state.chapter })),
  close: () => set({ active: false, viewing: null }),
  choose: (chapter) => set({ chapter }),
  complete: (chapter) => set((state) => {
    const completed = [...new Set([...readCompleted(), ...state.completed, chapter])]
    try { localStorage.setItem(storageKey, JSON.stringify(completed)) } catch { /* Available for this visit. */ }
    return { completed }
  }),
  viewSky: (chapter) => set((state) => state.sceneReady && state.completed.includes(chapter)
    ? { chapter, active: false, viewing: chapter, starIndex: 0 }
    : state),
  focusStar: (starIndex) => set({ starIndex }),
  setSceneReady: (sceneReady) => set((state) => !sceneReady && state.viewing
    ? { sceneReady, viewing: null, active: true }
    : { sceneReady }),
}))
