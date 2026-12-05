import { create } from 'zustand'
import { CONSTELLATION_ORDER, type ConstellationId } from '../data/constellations'
import { observatoryUnlocked, useExpedition } from './useExpedition'

export type { ConstellationId } from '../data/constellations'
const storageKey = 'retsu-observatory-v1'

export function isConstellation(id: unknown): id is ConstellationId {
  return CONSTELLATION_ORDER.some((chapter) => chapter === id)
}

function readCompleted(): ConstellationId[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(data) ? [...new Set(data.filter(isConstellation))] : []
  } catch { return [] }
}

function canUseObservatory() {
  return observatoryUnlocked(useExpedition.getState().answers)
}

interface ObservatoryState {
  active: boolean
  sceneReady: boolean
  chapter: ConstellationId
  viewing: ConstellationId | null
  inscription: boolean
  starIndex: number
  completed: ConstellationId[]
  open: (chapter?: ConstellationId) => void
  close: () => void
  choose: (chapter: ConstellationId) => void
  complete: (chapter: ConstellationId) => void
  viewSky: (chapter: ConstellationId) => void
  viewInscription: () => void
  focusStar: (index: number) => void
  setSceneReady: (ready: boolean) => void
}

export const useObservatory = create<ObservatoryState>((set) => ({
  active: false, sceneReady: false, chapter: 'heron', viewing: null, inscription: false, starIndex: 0,
  completed: readCompleted(),
  open: (chapter) => set((state) => canUseObservatory()
    ? { active: true, viewing: null, chapter: chapter ?? state.chapter, inscription: Boolean(state.viewing && state.inscription) }
    : state),
  close: () => set({ active: false, viewing: null, inscription: false }),
  choose: (chapter) => set((state) => canUseObservatory() ? { chapter, inscription: false } : state),
  complete: (chapter) => set((state) => {
    if (!canUseObservatory()) return state
    const completed = [...new Set([...readCompleted(), ...state.completed, chapter])]
    try { localStorage.setItem(storageKey, JSON.stringify(completed)) } catch { /* Available for this visit. */ }
    return { completed }
  }),
  viewSky: (chapter) => set((state) => canUseObservatory() && state.sceneReady && state.completed.includes(chapter)
    ? { chapter, active: false, viewing: chapter, inscription: false, starIndex: 0 }
    : state),
  viewInscription: () => set((state) => canUseObservatory() && state.sceneReady && state.completed.length === CONSTELLATION_ORDER.length
    ? { active: false, viewing: state.chapter, inscription: true }
    : state),
  focusStar: (starIndex) => set({ starIndex }),
  setSceneReady: (sceneReady) => set((state) => !sceneReady && state.viewing
    ? { sceneReady, viewing: null, active: true }
    : { sceneReady }),
}))
