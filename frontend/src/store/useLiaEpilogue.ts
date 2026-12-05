import { create } from 'zustand'
import { LIA_STAGES, type LiaChoice, type LiaStage } from '../data/liaEpilogue'
import { progressKey } from '../lib/expeditionSaves'
import { useInvestigations } from './useInvestigations'

const STORAGE_KEY = progressKey('retsu-lia-epilogue-v1')

interface LiaProgress {
  active: boolean
  stageIndex: number
  choices: LiaChoice[]
  finished: boolean
}

function readProgress(): LiaProgress {
  const empty: LiaProgress = { active: false, stageIndex: 0, choices: [], finished: false }
  if (!useInvestigations.getState().verdict) return empty
  try {
    const json = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!json) return empty
    const choices: LiaChoice[] = []
    for (const index of LIA_STAGES.keys()) {
      const choice = json.choices?.[index]
      if (choice !== 0 && choice !== 1) break
      choices.push(choice)
    }
    const stageIndex = Math.max(0, Math.min(
      Number.isInteger(json.stageIndex) ? json.stageIndex : 0,
      LIA_STAGES.length - 1,
      choices.length,
    ))
    const finished = json.finished === true && choices.length === LIA_STAGES.length
    return { active: json.active === true, stageIndex, choices, finished }
  } catch { return empty }
}

interface LiaState extends LiaProgress {
  begin: () => boolean
  leave: () => void
  choose: (choice: LiaChoice) => void
  advance: () => void
}

export function liaStage(index: number): LiaStage {
  return LIA_STAGES[index] ?? 'watch'
}

export const useLiaEpilogue = create<LiaState>((set, get) => ({
  ...readProgress(),
  begin: () => {
    if (!useInvestigations.getState().verdict) return false
    set({ active: true })
    return true
  },
  leave: () => set({ active: false }),
  choose: (choice) => set((state) => state.active && state.choices.length === state.stageIndex
    ? { choices: [...state.choices, choice] }
    : state),
  advance: () => {
    const { active, choices, stageIndex } = get()
    if (!active || choices[stageIndex] === undefined) return
    if (stageIndex === LIA_STAGES.length - 1) set({ finished: true })
    else set({ stageIndex: stageIndex + 1 })
  },
}))

useLiaEpilogue.subscribe((state, prior) => {
  if (prior.active === state.active && prior.stageIndex === state.stageIndex && prior.choices === state.choices && prior.finished === state.finished) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      active: state.active, stageIndex: state.stageIndex, choices: state.choices, finished: state.finished,
    }))
  } catch { /* Continue the chapter with this document's state. */ }
})
