import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import {
  CONTROL_INDICES, INVESTIGATION_IDS, INVESTIGATIONS, cycleControl, isInvestigation, isVerdict, matchesTarget,
  type ChapterSite, type ControlIndex, type InvestigationId, type TrialValues, type Verdict,
} from '../data/investigations'
import { CONSTELLATION_ORDER } from '../data/constellations'
import type { EncounterId } from '../data/expedition'
import { useExpedition } from './useExpedition'
import { useObservatory } from './useObservatory'

const STORAGE_KEY = progressKey('retsu-investigations-v1')
type Answers = Partial<Record<EncounterId, number>>

interface InvestigationProgress {
  active: ChapterSite | null
  values: Partial<Record<InvestigationId, TrialValues>>
  solved: InvestigationId[]
  assembly: InvestigationId[]
  verdict: Verdict | null
}

function isTrialValues(value: unknown): value is TrialValues {
  return Array.isArray(value) && value.length === CONTROL_INDICES.length &&
    CONTROL_INDICES.every((index) => value[index] === 0 || value[index] === 1 || value[index] === 2)
}

function readProgress(): InvestigationProgress {
  const empty: InvestigationProgress = { active: null, values: {}, solved: [], assembly: [], verdict: null }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!saved) return empty
    const values: InvestigationProgress['values'] = {}
    const solved: InvestigationId[] = []
    for (const id of INVESTIGATION_IDS) {
      const value: unknown = saved.values?.[id]
      if (isTrialValues(value)) {
        values[id] = value
        if (Array.isArray(saved.solved) && saved.solved.includes(id) && matchesTarget(id, value) === 3) solved.push(id)
      }
    }
    const active = isInvestigation(saved.active) || saved.active === 'chamber' ? saved.active : null
    // A completed destination implies the earlier version already assembled its map.
    const verdict = solved.length === INVESTIGATION_IDS.length && isVerdict(saved.verdict) ? saved.verdict : null
    const assembly = verdict ? [...INVESTIGATION_IDS] : solved.filter((id) => Array.isArray(saved.assembly) && saved.assembly.includes(id))
    return { active, values, solved, assembly, verdict }
  } catch { return empty }
}

export function pendingWitnesses(id: InvestigationId, answers: Answers) {
  return INVESTIGATIONS[id].witnesses.filter((witness) => answers[witness] === undefined)
}

export function chamberRequirements(solved: readonly InvestigationId[], answers: Answers, starCount: number) {
  return {
    parts: INVESTIGATION_IDS.length - solved.length,
    stars: Math.max(0, CONSTELLATION_ORDER.length - starCount),
    chosen: answers.chosen === undefined,
  }
}

function chamberReady(progress: InvestigationProgress) {
  const { parts, stars, chosen } = chamberRequirements(progress.solved, useExpedition.getState().answers, useObservatory.getState().completed.length)
  return parts === 0 && stars === 0 && !chosen
}

function canOpen(id: ChapterSite, progress: InvestigationProgress) {
  return id === 'chamber'
    ? chamberReady(progress)
    : pendingWitnesses(id, useExpedition.getState().answers).length === 0
}

interface InvestigationState extends InvestigationProgress {
  verified: number | null
  open: (id: ChapterSite) => boolean
  leave: () => void
  turn: (control: ControlIndex) => void
  reset: () => void
  verify: () => boolean
  place: (id: InvestigationId) => boolean
  decide: (verdict: Verdict) => void
}

const progress = readProgress()
export const useInvestigations = create<InvestigationState>((set, get) => ({
  ...progress,
  active: progress.active && canOpen(progress.active, progress) ? progress.active : null,
  verified: null,
  open: (active) => {
    if (!canOpen(active, get())) return false
    set({ active, verified: null })
    return true
  },
  leave: () => set({ active: null, verified: null }),
  turn: (control) => set((state) => {
    const { active, solved, values } = state
    if (!isInvestigation(active) || solved.includes(active)) return state
    const updated = cycleControl(active, values[active] ?? INVESTIGATIONS[active].initial, control)
    return { values: { ...values, [active]: updated }, verified: null }
  }),
  reset: () => set((state) => {
    const { active, solved } = state
    if (!isInvestigation(active) || solved.includes(active)) return state
    return { values: { ...state.values, [active]: INVESTIGATIONS[active].initial }, verified: null }
  }),
  verify: () => {
    const { active, values, solved } = get()
    if (!isInvestigation(active) || solved.includes(active)) return false
    const verified = matchesTarget(active, values[active] ?? INVESTIGATIONS[active].initial)
    set(verified === 3 ? { verified, solved: [...solved, active] } : { verified })
    return verified === 3
  },
  place: (id) => {
    const state = get()
    if (state.active !== 'chamber' || state.verdict || !state.solved.includes(id) ||
        state.assembly.includes(id) || !chamberReady(state)) return false
    set({ assembly: [...state.assembly, id] })
    return true
  },
  decide: (verdict) => set((state) =>
    state.active === 'chamber' && !state.verdict && state.assembly.length === INVESTIGATION_IDS.length &&
      chamberReady(state) ? { verdict } : state),
}))

useInvestigations.subscribe((state, prior) => {
  if (state.active === prior.active && state.values === prior.values && state.solved === prior.solved &&
      state.assembly === prior.assembly && state.verdict === prior.verdict) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      active: state.active, values: state.values, solved: state.solved, assembly: state.assembly, verdict: state.verdict,
    }))
  } catch { /* Keep this visit playable with storage disabled. */ }
})
