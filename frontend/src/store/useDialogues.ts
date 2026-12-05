import { create } from 'zustand'
import { progressKey } from '../lib/expeditionSaves'
import { ENCOUNTER_DIALOGUES } from '../data/encounterDialogues'
import { ENCOUNTER_IDS, type EncounterId } from '../data/expedition'

type DialogueRecords = Partial<Record<EncounterId, Record<string, number>>>
const STORAGE_KEY = progressKey('retsu-dialogues-v1')

function readRecords(): DialogueRecords {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    const records: DialogueRecords = {}
    for (const id of ENCOUNTER_IDS) {
      for (const { id: topic, options } of ENCOUNTER_DIALOGUES[id]) {
        const choice = saved?.[id]?.[topic]
        if (typeof choice === 'number' && Number.isInteger(choice) && options[choice]) {
          (records[id] ??= {})[topic] = choice
        }
      }
    }
    return records
  } catch { return {} }
}

interface DialogueState {
  records: DialogueRecords
  record: (id: EncounterId, topic: string, choice: number) => void
}

export const useDialogues = create<DialogueState>((set) => ({
  records: readRecords(),
  record: (id, topic, choice) => set((state) => {
    const question = ENCOUNTER_DIALOGUES[id].find((entry) => entry.id === topic)
    if (!question?.options[choice] || state.records[id]?.[topic] !== undefined) return state
    return { records: { ...state.records, [id]: { ...state.records[id], [topic]: choice } } }
  }),
}))

useDialogues.subscribe(({ records }, previous) => {
  if (records === previous.records) return
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)) } catch { /* Keep records in memory. */ }
})
