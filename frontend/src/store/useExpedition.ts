import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import { ENCOUNTERS, ENCOUNTER_IDS, type EncounterId } from '../data/expedition'

type Answers = Partial<Record<EncounterId, number>>
const SAVE_KEY = progressKey('retsu-gamebook-v1')

function isEncounter(id: unknown): id is EncounterId {
  return typeof id === 'string' && Object.hasOwn(ENCOUNTERS, id)
}

function validAnswer(id: EncounterId, answer: unknown): answer is number {
  return typeof answer === 'number' && Number.isInteger(answer) && answer >= 0 && answer < ENCOUNTERS[id].choices.length
}

export function discoveryCount(answers: Answers) {
  return ENCOUNTER_IDS.filter((id) => id !== 'chosen' && answers[id] !== undefined).length
}

export function observatoryUnlocked(answers: Answers) {
  return discoveryCount(answers) >= 3
}

export function canMeet(id: EncounterId, answers: Answers) {
  if (id === 'iwao') return true
  const found = discoveryCount(answers)
  switch (ENCOUNTERS[id].region) {
    case 'dune': return found >= 9
    case 'archive': return found >= 2 && answers.iwao !== undefined
    default: return answers.iwao !== undefined
  }
}

export function nextEncounter(id: EncounterId, answer: number, answers: Answers) {
  const paths: Record<EncounterId, EncounterId[]> = {
    iwao: ['setsuna', 'mizuki'],
    setsuna: ['tsumugi', 'lara'],
    lara: ['mizuki', 'tsumugi'],
    tsumugi: ['haruki', 'raizo'],
    raizo: ['kyoya', 'ranmaru'],
    kyoya: ['ranmaru', 'lara'],
    mizuki: ['haruki', 'tsumugi'],
    haruki: ['mizuki', 'raizo'],
    ranmaru: ['kyoya', 'iwao'],
    chosen: [],
  }
  const remaining = (candidate: EncounterId) => canMeet(candidate, answers) && answers[candidate] === undefined
  return [paths[id][answer], ...paths[id], ...ENCOUNTER_IDS].find((candidate) => candidate && remaining(candidate))
}

function readSave(): { answers: Answers; active: EncounterId | null } {
  const answers: Answers = {}
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}')
    const candidates: Answers = {}
    for (const id of ENCOUNTER_IDS) {
      const reply = save?.answers?.[id]
      if (validAnswer(id, reply)) candidates[id] = reply
    }
    for (const id of Object.keys(save?.answers ?? {})) {
      if (isEncounter(id) && candidates[id] !== undefined && canMeet(id, candidates)) answers[id] = candidates[id]
    }
    const active = isEncounter(save?.active) && canMeet(save.active, answers) ? save.active : null
    return { answers, active }
  } catch { return { answers, active: null } }
}

interface ExpeditionState {
  started: boolean
  free: boolean
  active: EncounterId | null
  studying: boolean
  weaponTurn: number
  weaponPitch: number
  weaponClose: boolean
  overlook: boolean
  answers: Answers
  start: () => void
  enterFree: () => void
  returnToStory: () => void
  meet: (id: EncounterId) => void
  answer: (index: number) => void
  study: (study: boolean) => void
  turnWeapon: () => void
  dragWeapon: (yaw: number, pitch: number) => void
  toggleWeaponClose: () => void
  visitObservatory: (visit: boolean) => void
}

export const useExpedition = create<ExpeditionState>((set) => ({
  ...readSave(),
  started: false,
  free: false,
  studying: false,
  weaponTurn: 0,
  weaponPitch: 0,
  weaponClose: false,
  overlook: false,
  start: () => set((state) => ({ started: true, free: false, active: state.active ?? 'iwao' })),
  enterFree: () => set({ free: true, studying: false, overlook: false }),
  returnToStory: () => set({ free: false }),
  meet: (active) => set((state) => canMeet(active, state.answers)
    ? { active, started: true, studying: false, overlook: false, free: false }
    : state),
  answer: (index) => set((state) => {
    const { active, answers } = state
    if (!active || answers[active] !== undefined || !validAnswer(active, index)) return state
    return { answers: { ...answers, [active]: index } }
  }),
  study: (studying) => set({ studying, weaponTurn: 0, weaponPitch: 0, weaponClose: false }),
  turnWeapon: () => set((state) => ({ weaponTurn: state.weaponTurn + Math.PI / 3 })),
  dragWeapon: (yaw, pitch) => set((state) => ({
    weaponTurn: state.weaponTurn + yaw,
    weaponPitch: Math.max(-.55, Math.min(.55, state.weaponPitch + pitch)),
  })),
  toggleWeaponClose: () => set((state) => ({ weaponClose: !state.weaponClose })),
  visitObservatory: (visit) => set((state) => ({ overlook: visit && observatoryUnlocked(state.answers), studying: false })),
}))

useExpedition.subscribe((state, prior) => {
  if (state.answers === prior.answers && state.active === prior.active) return
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ answers: state.answers, active: state.active }))
  } catch { /* The journey can continue for this visit. */ }
})
