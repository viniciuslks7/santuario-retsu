import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import { CONSTELLATIONS, CONSTELLATION_ORDER, type ConstellationId } from '../data/constellations'
import { observatoryUnlocked, useExpedition } from './useExpedition'
import { playStarNote } from '../lib/starNotes'

export type { ConstellationId } from '../data/constellations'
const storageKey = progressKey('retsu-observatory-v1')
const draftKey = progressKey('retsu-observatory-drafts-v1')
type Drafts = Partial<Record<ConstellationId, number>>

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

function readDrafts(): Drafts {
  const drafts: Drafts = {}
  try {
    const data = JSON.parse(localStorage.getItem(draftKey) ?? '{}')
    for (const id of CONSTELLATION_ORDER) {
      const count = data?.[id]
      if (Number.isInteger(count) && count >= 0 && count < CONSTELLATIONS[id].stars.length) drafts[id] = count
    }
  } catch { /* Blank draft group. */ }
  return drafts
}

export function traceCount(state: Pick<ObservatoryState, 'completed' | 'drafts'>, id: ConstellationId) {
  return state.drafts[id] ?? (state.completed.includes(id) ? CONSTELLATIONS[id].stars.length : 0)
}

interface ObservatoryState {
  active: boolean
  sceneReady: boolean
  chapter: ConstellationId
  viewing: ConstellationId | null
  inscription: boolean
  tracing: boolean
  traceFeedback: string | null
  drafts: Drafts
  starIndex: number
  completed: ConstellationId[]
  open: (chapter?: ConstellationId) => void
  close: () => void
  choose: (chapter: ConstellationId) => void
  complete: (chapter: ConstellationId) => void
  openTrace: (chapter: ConstellationId) => void
  traceStar: (index: number) => boolean
  rewindTrace: (count: number) => void
  viewSky: (chapter: ConstellationId) => void
  viewInscription: () => void
  focusStar: (index: number) => void
  setSceneReady: (ready: boolean) => void
}

export const useObservatory = create<ObservatoryState>((set, get) => ({
  active: false, sceneReady: false, chapter: 'heron', viewing: null,
  inscription: false, tracing: false, traceFeedback: null, starIndex: 0,
  completed: readCompleted(),
  drafts: readDrafts(),
  open: (chapter) => set((state) => canUseObservatory()
    ? { active: true, viewing: null, chapter: chapter ?? state.chapter, tracing: false,
        traceFeedback: null, inscription: Boolean(state.viewing && state.inscription) }
    : state),
  close: () => set({ active: false, viewing: null, inscription: false, tracing: false, traceFeedback: null }),
  choose: (chapter) => set((state) => canUseObservatory() ? { chapter, inscription: false, traceFeedback: null } : state),
  complete: (chapter) => set((state) => {
    if (!canUseObservatory()) return state
    const completed = [...new Set([...readCompleted(), ...state.completed, chapter])]
    const drafts = { ...state.drafts }
    delete drafts[chapter]
    try { localStorage.setItem(storageKey, JSON.stringify(completed)) } catch { /* Available for this visit. */ }
    return { completed, drafts, traceFeedback: null }
  }),
  openTrace: (chapter) => set((state) => canUseObservatory() && state.sceneReady
    ? { chapter, active: false, viewing: chapter, tracing: true, traceFeedback: null, inscription: false, starIndex: 0 }
    : state),
  traceStar: (index) => {
    const state = get()
    if (!(state.active || state.tracing) || !canUseObservatory()) return false
    const { chapter, drafts } = state
    const { stars } = CONSTELLATIONS[chapter]
    const count = traceCount(state, chapter)
    if (!stars[index] || count >= stars.length || index < count) return false
    if (count !== index) {
      set({ traceFeedback: 'Procure a estrela ' + stars[count].name + ' antes de ligar ' + stars[index].name + '.' })
      return false
    }
    if (count + 1 === stars.length) {
      state.complete(chapter)
    } else {
      set({ drafts: { ...drafts, [chapter]: count + 1 }, traceFeedback: null })
    }
    playStarNote(chapter, index)
    return true
  },
  rewindTrace: (count) => set((state) => {
    if (!(state.active || state.tracing) || !canUseObservatory() || !Number.isFinite(count)) return state
    const next = Math.max(0, Math.min(Math.floor(count), traceCount(state, state.chapter)))
    return { drafts: { ...state.drafts, [state.chapter]: next }, traceFeedback: null }
  }),
  viewSky: (chapter) => set((state) => canUseObservatory() && state.sceneReady && state.completed.includes(chapter)
    ? { chapter, active: false, viewing: chapter, inscription: false, tracing: false, traceFeedback: null, starIndex: 0 }
    : state),
  viewInscription: () => set((state) => canUseObservatory() && state.sceneReady && state.completed.length === CONSTELLATION_ORDER.length
    ? { active: false, viewing: state.chapter, inscription: true, tracing: false, traceFeedback: null }
    : state),
  focusStar: (starIndex) => set({ starIndex }),
  setSceneReady: (sceneReady) => set((state) => !sceneReady && state.viewing
    ? { sceneReady, viewing: null, active: true, tracing: false, traceFeedback: null }
    : { sceneReady }),
}))

useObservatory.subscribe(({ drafts }, previous) => {
  if (drafts === previous.drafts) return
  try { localStorage.setItem(draftKey, JSON.stringify(drafts)) } catch { /* Drawings remain available for this visit. */ }
})
