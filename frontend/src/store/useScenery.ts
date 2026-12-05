import { create } from 'zustand'

type CaptureStatus = 'idle' | 'saving' | 'done' | 'error'

interface SceneryState {
  active: boolean
  title: string
  capture: CaptureStatus
  show: (title: string) => void
  close: () => void
  save: () => void
  finish: (success: boolean) => void
}

export const useScenery = create<SceneryState>((set) => ({
  active: false,
  title: '',
  capture: 'idle',
  show: (title) => set({ active: true, title, capture: 'idle' }),
  close: () => set({ active: false, capture: 'idle' }),
  save: () => set((state) => state.active && state.capture !== 'saving' ? { capture: 'saving' } : state),
  finish: (success) => set((state) => state.active && state.capture === 'saving'
    ? { capture: success ? 'done' : 'error' }
    : state),
}))
