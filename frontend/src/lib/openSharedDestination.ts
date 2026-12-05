import { ECHO_ORDER } from '../data/echoes'
import { useEchoes } from '../store/useEchoes'
import { useShrineStore } from '../store/useShrineStore'
import { isConstellation, useObservatory } from '../store/useObservatory'
import { observatoryUnlocked, useExpedition } from '../store/useExpedition'
import { ENCOUNTER_IDS, type EncounterId } from '../data/expedition'

const query = new URLSearchParams(window.location.search)
const sky = query.get('ceu')
export const sharedSky = isConstellation(sky) ? sky : undefined

export function openSharedDestination() {
  if (sharedSky) {
    if (observatoryUnlocked(useExpedition.getState().answers)) useObservatory.getState().open(sharedSky)
    return
  }
  const echo = ECHO_ORDER.find((id) => id === query.get('eco'))
  const place = echo ?? ECHO_ORDER.find((id) => id === query.get('place'))
  const sibling = query.get('focus')
  if (place || ENCOUNTER_IDS.includes(sibling as EncounterId) || query.get('modo') === 'livre') {
    useExpedition.getState().enterFree()
  }
  if (place) useShrineStore.getState().visitLandmark(place)
  else if (sibling) useShrineStore.getState().select(sibling)
  if (echo) useEchoes.getState().open(echo)
}
