import { create } from 'zustand'
import { MAP_POSITIONS, type MapSite } from '../lib/mapPosition'
import { progressKey } from '../lib/expeditionSaves'

const key = progressKey('retsu-waypoint-v1')
type Pin = { site: MapSite | null; origin: MapSite | null }
function read(): Pin {
  try {
    const value = localStorage.getItem(key)
    if (value && Object.hasOwn(MAP_POSITIONS, value)) return { site: value as MapSite, origin: null }
    const pin = JSON.parse(value ?? 'null')
    if (pin && Object.hasOwn(MAP_POSITIONS, pin.site) && Object.hasOwn(MAP_POSITIONS, pin.origin)) return pin
  } catch { /* Start unmarked if the stored pin is invalid. */ }
  return { site: null, origin: null }
}

interface WaypointState extends Pin {
  meters: number | null
  angle: number
  arrived: boolean
  mark: (site: MapSite | null, origin?: MapSite) => void
  obstructed: boolean
  report: (distance: number, bearing: number, arrived: boolean, obstructed?: boolean) => void
}

export const useWaypoint = create<WaypointState>((set) => ({
  ...read(), obstructed: false, meters: null, angle: 0, arrived: false,
  mark: (site, origin) => {
    set({ site, origin: origin ?? null, obstructed: false, meters: null, angle: 0, arrived: false })
    try {
      if (site) localStorage.setItem(key, origin ? JSON.stringify({ site, origin }) : site)
      else localStorage.removeItem(key)
    } catch { /* Keep guiding this visit when storage is unavailable. */ }
  },
  report: (distance, bearing, arrived, obstructed = false) => {
    const meters = Math.round(distance)
    const angle = ((Math.round(bearing * 180 / Math.PI / 5) * 5) % 360 + 360) % 360
    set((s) => s.meters === meters && s.angle === angle && s.arrived === arrived && s.obstructed === obstructed ? s : { meters, angle, arrived, obstructed })
  },
}))
