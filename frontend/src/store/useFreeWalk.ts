import { create } from 'zustand'
import type { RoamSite } from '../data/roamSites'
import { observatoryUnlocked, useExpedition } from './useExpedition'
import { useObservatory } from './useObservatory'
import { useShrineStore, type LandmarkId } from './useShrineStore'

type Axis = -1 | 0 | 1
type Compass = 'N' | 'NE' | 'L' | 'SE' | 'S' | 'SO' | 'O' | 'NO'
const cardinals: readonly Compass[] = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']

// Positions are local to this running visit. React only receives the current
// landmark and compass sector, rather than position updates every frame.
export const freeWalkPose = { x: 0, z: 30, yaw: 0, pitch: -.035 }

interface FreeWalkState {
  active: boolean
  target: RoamSite | null
  compass: Compass
  forward: Axis
  side: Axis
  turn: Axis
  start: () => void
  close: () => void
  face: (dx: number, dy: number) => void
  input: (forward: Axis, side: Axis, turn: Axis) => void
  report: (target: RoamSite | null, yaw: number) => void
  interact: () => void
}

export const useFreeWalk = create<FreeWalkState>((set, get) => ({
  active: false, target: null, compass: 'N', forward: 0, side: 0, turn: 0,
  start: () => {
    if (!useObservatory.getState().sceneReady) return
    const story = useExpedition.getState()
    if (story.answers.chosen === undefined) return
    useShrineStore.getState().clearSelection()
    story.enterFree()
    set({ active: true, forward: 0, side: 0, turn: 0 })
  },
  close: () => set({ active: false, target: null, forward: 0, side: 0, turn: 0 }),
  face: (dx, dy) => {
    freeWalkPose.yaw += Math.max(-.3, Math.min(.3, dx))
    freeWalkPose.pitch = Math.max(-.68, Math.min(.55, freeWalkPose.pitch + dy))
  },
  input: (forward, side, turn) => set((state) => state.forward === forward && state.side === side && state.turn === turn
    ? state : { forward, side, turn }),
  report: (target, yaw) => {
    const compass = cardinals[(Math.round(yaw / (Math.PI / 4)) % 8 + 8) % 8]
    set((state) => state.target === target && state.compass === compass ? state : { target, compass })
  },
  interact: () => {
    const { target, active, close } = get()
    if (!active || !target) return
    if (target.kind === 'observatory' && !observatoryUnlocked(useExpedition.getState().answers)) return
    close()
    const shrine = useShrineStore.getState()
    switch (target.kind) {
      case 'artifact': shrine.select(target.id); break
      case 'place': shrine.visitLandmark(target.id as LandmarkId); break
      case 'archive': shrine.openClan(); break
      case 'observatory': useObservatory.getState().open(); break
    }
  },
}))
