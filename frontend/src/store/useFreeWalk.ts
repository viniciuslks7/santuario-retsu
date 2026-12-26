import { clearCheckpoint, saveCheckpoint, type WalkPose } from '../lib/walkCheckpoint'
import { nearestSite, pathBetween, type PathId } from '../data/pathStories'
import { useWaypoint } from './useWaypoint'
import type { EncounterId } from '../data/expedition'
import { create } from 'zustand'
import type { RoamSite } from '../data/roamSites'
import { FORTRESS_ENTRY } from '../lib/fortressPosition'
import { observatoryUnlocked, useExpedition } from './useExpedition'
import { useFortress } from './useFortress'
import { useObservatory } from './useObservatory'
import { useShrineStore, type LandmarkId } from './useShrineStore'

type Axis = -1 | 0 | 1
type Compass = 'N' | 'NE' | 'L' | 'SE' | 'S' | 'SO' | 'O' | 'NO'
const cardinals: readonly Compass[] = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']

// Keep frame-rate movement outside React; checkpoints copy the four coordinates.
export const freeWalkPose = { x: 0, z: 30, yaw: 0, pitch: -.035 }

interface FreeWalkState {
  active: boolean
  resident: EncounterId | null
  talking: EncounterId | null
  talk: (id: EncounterId | null) => void
  running: boolean
  examining: PathId | null
  examine: (path: PathId | null) => void
  visit: RoamSite | null
  target: RoamSite | null
  compass: Compass
  cruising: boolean
  blocked: boolean
  setCruising: (enabled: boolean, blocked?: boolean) => void
  forward: number
  side: number
  turn: Axis
  start: (from?: 'fortress' | (WalkPose & { examining?: PathId })) => void
  close: (reason?: 'interrupted') => void
  resume: () => void
  face: (dx: number, dy: number) => void
  input: (forward: number, side: number, turn: Axis, running?: boolean) => void
  report: (target: RoamSite | null, yaw: number, resident: EncounterId | null) => void
  interact: () => void
}

export const useFreeWalk = create<FreeWalkState>((set, get) => ({
  resident: null, talking: null, running: false,
  talk: talking => {
    if (talking && (!get().active || get().examining || talking !== get().resident)) return
    set({ talking, cruising: false, running: false, forward: 0, side: 0, turn: 0 })
  },
  examining: null,
  examine: examining => set({ examining, cruising: false, running: false, forward: 0, side: 0, turn: 0 }),
  active: false, visit: null, target: null, compass: 'N', cruising: false, blocked: false, forward: 0, side: 0, turn: 0,
  setCruising: (cruising, blocked = false) => set({ cruising, blocked }),
  start: (from) => {
    if (!useObservatory.getState().sceneReady) return
    const story = useExpedition.getState()
    if (story.answers.chosen === undefined) return
    if (from === 'fortress') {
      if (!useFortress.getState().discovered) return
      const [x, z] = FORTRESS_ENTRY
      Object.assign(freeWalkPose, { x, z: z + 6.2, yaw: 0, pitch: -.035 })
    }
    if (typeof from === 'object') Object.assign(freeWalkPose, { x: from.x, z: from.z, yaw: from.yaw, pitch: from.pitch })
    const pin = useWaypoint.getState()
    if (pin.site && !pin.origin) pin.mark(pin.site, nearestSite(freeWalkPose.x, freeWalkPose.z, useFortress.getState().discovered))
    useShrineStore.getState().clearSelection()
    const path = pin.origin && pin.site && pathBetween(pin.origin, pin.site)
    const examining = typeof from === 'object' && path && from.examining === path ? path : null
    story.enterFree()
    set({ active: true, examining, talking: null, resident: null, running: false, visit: null, cruising: false, blocked: false, forward: 0, side: 0, turn: 0 })
  },
  close: (reason) => {
    const {active, visit} = get()
    if (reason === 'interrupted' && active) saveCheckpoint({ kind: 'free', ...freeWalkPose, examining: get().examining ?? undefined })
    else if (reason !== 'interrupted' && (active || visit)) clearCheckpoint()
    set({ active: false, examining: null, talking: null, resident: null, running: false, visit: null, target: null, cruising: false, blocked: false, forward: 0, side: 0, turn: 0 })
  },
  resume: () => {
    if (!get().visit) return
    set({ active: useObservatory.getState().sceneReady, visit: null, target: null, cruising: false, blocked: false, forward: 0, side: 0, turn: 0 })
    useObservatory.getState().close()
    useShrineStore.getState().clearSelection()
  },
  face: (dx, dy) => {
    if (!get().active) return
    freeWalkPose.yaw += Math.max(-.3, Math.min(.3, dx))
    freeWalkPose.pitch = Math.max(-.68, Math.min(.55, freeWalkPose.pitch + dy))
  },
  input: (forward, side, turn, running = false) => set((state) => {
    if (state.talking || state.examining) return state
    const cruising = state.cruising && !forward && !side
    const blocked = state.blocked && !forward && !side && !turn
    if (state.running === running && forward === state.forward && side === state.side && turn === state.turn && cruising === state.cruising && blocked === state.blocked) return state
    return { forward, side, turn, running, cruising, blocked }
  }),
  report: (target, yaw, resident) => {
    const compass = cardinals[(Math.round(yaw / (Math.PI / 4)) % 8 + 8) % 8]
    set((state) => state.target === target && state.compass === compass && state.resident === resident ? state : { target, compass, resident })
  },
  interact: () => {
    const { target, active } = get()
    if (!active || get().examining || get().talking) return
    if (!target) {
      const { resident, talk } = get()
      if (resident) talk(resident)
      return
    }
    if (target.kind === 'observatory' && !observatoryUnlocked(useExpedition.getState().answers)) return
    saveCheckpoint({ kind: 'free', ...freeWalkPose })
    set({ active: false, visit: target, target: null, cruising: false, blocked: false, forward: 0, side: 0, turn: 0 })
    const shrine = useShrineStore.getState()
    switch (target.kind) {
      case 'artifact': shrine.select(target.id); break
      case 'place': shrine.visitLandmark(target.id as LandmarkId); break
      case 'archive': shrine.openClan(); break
      case 'observatory': useObservatory.getState().open(); break
      case 'fortress': useFortress.getState().enter(); break
    }
  },
}))

// A visitor can also choose another site or the overview through the shrine HUD.
useShrineStore.subscribe((state, previous) => {
  if (previous.currentView !== 'inspecting') return
  const { visit, close } = useFreeWalk.getState()
  if (!visit) return
  if ((visit.kind === 'place' && state.activeLandmark !== visit.id)
    || (visit.kind === 'artifact' && state.selectedSibling !== visit.id)
    || (visit.kind === 'archive' && !state.clanOpen)) close()
})

export function useWalkReturn(kind: RoamSite['kind']) {
  return useFreeWalk((state) => state.visit?.kind === kind ? state.resume : null)
}

export function returnFromFortress() {
  useFortress.getState().leave()
  if (useObservatory.getState().sceneReady) useFreeWalk.getState().resume()
  else {
    useFreeWalk.getState().close()
    useExpedition.getState().returnToStory()
  }
}
