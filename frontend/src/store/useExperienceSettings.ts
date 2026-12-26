import { create } from 'zustand'

type Quality = 'cinematic' | 'balanced'
type TimeOfDay = 'cycle' | 'sunset' | 'night' | 'day'

interface ExperienceSettings {
  quality: Quality
  timeOfDay: TimeOfDay
  reducedMotion: boolean
  autoTour: boolean
  largeText: boolean
  setQuality: (quality: Quality) => void
  setTimeOfDay: (timeOfDay: TimeOfDay) => void
  setReducedMotion: (reducedMotion: boolean) => void
  setAutoTour: (autoTour: boolean) => void
  setLargeText: (largeText: boolean) => void
}

const motionKey = 'retsu-motion-v1'
const qualityKey = 'retsu-quality-v1'
const timeKey = 'retsu-light-v1'
const textKey = 'retsu-text-v1'

function option(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function remember(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Keep the in-memory choice. */ }
}

function initialMotion() {
  const saved = option(motionKey)
  if (saved === 'play' || saved === 'pause') return saved === 'pause'
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function initialTime(): TimeOfDay {
  const saved = option(timeKey)
  return saved === 'night' || saved === 'day' || saved === 'sunset' ? saved : 'cycle'
}

function initialQuality(): Quality {
  const saved = option(qualityKey)
  if (saved === 'balanced' || saved === 'cinematic') return saved
  return window.matchMedia('(max-width: 760px), (pointer: coarse)').matches ? 'balanced' : 'cinematic'
}

export const useExperienceSettings = create<ExperienceSettings>((set) => ({
  quality: initialQuality(),
  timeOfDay: initialTime(),
  reducedMotion: initialMotion(),
  autoTour: true,
  largeText: option(textKey) === 'large',
  setQuality: (quality) => {
    remember(qualityKey, quality)
    set({ quality })
  },
  setTimeOfDay: timeOfDay => {
    remember(timeKey, timeOfDay)
    set({ timeOfDay })
  },
  setReducedMotion: (reducedMotion) => {
    remember(motionKey, reducedMotion ? 'pause' : 'play')
    set({ reducedMotion })
  },
  setAutoTour: (autoTour) => set({ autoTour }),
  setLargeText: (largeText) => {
    remember(textKey, largeText ? 'large' : 'regular')
    set({ largeText })
  },
}))
