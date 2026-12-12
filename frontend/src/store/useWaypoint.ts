import { create } from 'zustand'
import { MAP_POSITIONS, type MapSite } from '../lib/mapPosition'
import { progressKey } from '../lib/expeditionSaves'

const key = progressKey('retsu-waypoint-v1')
function read(): MapSite | null {
  try {
    const value = localStorage.getItem(key)
    return value && Object.hasOwn(MAP_POSITIONS, value) ? value as MapSite : null
  } catch { return null }
}

interface WaypointState {
  site: MapSite | null
  meters: number | null
  angle: number
  arrived: boolean
  mark: (site: MapSite | null) => void
  obstructed: boolean
  report: (distance: number, bearing: number, arrived: boolean, obstructed?: boolean) => void
}

export const useWaypoint = create<WaypointState>((set) => ({
  site: read(), obstructed: false, meters: null, angle: 0, arrived: false,
  mark: (site) => {
    set({ site, obstructed: false, meters: null, angle: 0, arrived: false })
    try {
      if (site) localStorage.setItem(key, site)
      else localStorage.removeItem(key)
    } catch { /* Keep guiding this visit when storage is unavailable. */ }
  },
  report: (distance, bearing, arrived, obstructed = false) => {
    const meters = Math.round(distance)
    const angle = ((Math.round(bearing * 180 / Math.PI / 5) * 5) % 360 + 360) % 360
    set((s) => s.meters === meters && s.angle === angle && s.arrived === arrived && s.obstructed === obstructed ? s : { meters, angle, arrived, obstructed })
  },
}))
