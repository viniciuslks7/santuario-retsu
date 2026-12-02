import { ECHO_ORDER } from '../data/echoes'
import { useEchoes } from '../store/useEchoes'
import { useShrineStore } from '../store/useShrineStore'
import { isConstellation, useObservatory } from '../store/useObservatory'

export function openSharedDestination() {
  const query = new URLSearchParams(window.location.search)
  const sky = query.get('ceu')
  if (isConstellation(sky)) {
    useObservatory.getState().open(sky)
    return
  }
  const echo = ECHO_ORDER.find((id) => id === query.get('eco'))
  const place = echo ?? ECHO_ORDER.find((id) => id === query.get('place'))
  const sibling = query.get('focus')
  if (place) useShrineStore.getState().visitLandmark(place)
  else if (sibling) useShrineStore.getState().select(sibling)
  if (echo) useEchoes.getState().open(echo)
}
