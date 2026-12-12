import { clearCheckpoint, type TrailCheckpoint } from '../lib/walkCheckpoint'
import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import { ENCOUNTERS } from '../data/expedition'
import { TRAIL_MARKS, type TrailDestination, type TrailStop } from '../data/trails'
import type { ChapterSite } from '../data/investigations'
import { canMeet, observatoryUnlocked, useExpedition } from './useExpedition'
import { useInvestigations } from './useInvestigations'
import { useLiaEpilogue } from './useLiaEpilogue'

const STORAGE_KEY = progressKey('retsu-waymarks-v1')
const stops = Object.keys(TRAIL_MARKS) as TrailStop[]

function readMarks(): TrailStop[] {
  try {
    const result = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(result) ? stops.filter((stop) => result.includes(stop)) : []
  } catch { return [] }
}

export interface TrailLeg {
  resumeAt?: Pick<TrailCheckpoint, 'fraction' | 'yaw' | 'returnTo' | 'inspecting'>
  from: TrailStop
  to: TrailStop
  destination: TrailDestination
  returnTo: 'observatory' | 'lia' | ChapterSite | null
}

interface TrailState {
  leg: TrailLeg | null
  marks: TrailStop[]
  progress: number
  direction: -1 | 0 | 1
  look: -1 | 0 | 1
  stride: number
  examined: boolean
  inspecting: boolean
  begin: (from: TrailStop, destination: TrailDestination, resumeAt?: TrailLeg['resumeAt']) => boolean
  leave: (reason?: 'interrupted') => void
  cancel: (reason?: 'interrupted') => void
  report: (progress: number) => void
  step: (delta: number) => void
  hold: (direction: -1 | 0 | 1) => void
  turn: (look: -1 | 0 | 1) => void
  inspectMark: () => void
  hideMark: () => void
}

export const useTrail = create<TrailState>((set, get) => ({
  leg: null, progress: 0, direction: 0, look: 0, stride: 0, inspecting: false,
  examined: false, marks: readMarks(),
  begin: (from, destination, resumeAt) => {
    const { answers, overlook } = useExpedition.getState()
    const available = destination.kind === 'meet' ? canMeet(destination.id, answers) : observatoryUnlocked(answers)
    const to = destination.kind === 'meet' ? ENCOUNTERS[destination.id].region : 'observatory'
    if (!available || from === to) return false
    const returnTo = resumeAt ? resumeAt.returnTo ?? null : useLiaEpilogue.getState().active ? 'lia' : overlook ? 'observatory' : useInvestigations.getState().active
    set({ leg: { from, to, destination, returnTo, resumeAt }, examined: !!resumeAt?.inspecting, progress: 0, direction: 0, look: 0, stride: 0, inspecting: !!resumeAt?.inspecting })
    return true
  },
  leave: (reason) => {
    if (get().leg && reason !== 'interrupted') clearCheckpoint()
    set({ leg: null, direction: 0, look: 0, stride: 0, inspecting: false })
  },
  cancel: (reason) => {
    const leg = get().leg
    if (!leg) return
    get().leave(reason)
    if (leg.returnTo === 'lia') useLiaEpilogue.getState().begin()
    else if (leg.returnTo === 'observatory') useExpedition.getState().visitObservatory(true)
    else if (leg.returnTo) useInvestigations.getState().open(leg.returnTo)
  },
  report: (progress) => { if (get().progress !== progress) set({ progress }) },
  step: (delta) => set((state) => state.inspecting ? state : { stride: state.stride + delta }),
  hold: (direction) => set({ direction }),
  turn: (look) => set({ look }),
  inspectMark: () => set((state) => {
    const { leg, marks, progress } = state
    if (!leg || progress < 92 || state.inspecting) return state
    return { examined: true, inspecting: true, direction: 0, look: 0, marks: marks.includes(leg.to) ? marks : [...marks, leg.to] }
  }),
  hideMark: () => set({ inspecting: false, direction: 0, look: 0 }),
}))

useTrail.subscribe(({ marks }, previous) => {
  if (marks === previous.marks) return
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(marks)) } catch { /* Keep marks for the current visit. */ }
})
