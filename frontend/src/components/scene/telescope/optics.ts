import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useLensField } from '../../../lib/lensField'

const spectra = ['#ffe1af', '#ffefcf', '#fff6e7', '#e2eefb', '#d3e7ff', '#ffd2af']
export const LENS_PICK_LAYER = 7

export function starProfile(name: string, chartColor: string) {
  let hash = 31
  for (const char of name) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) >>> 0
  const color = new THREE.Color(spectra[hash % spectra.length]).lerp(new THREE.Color(chartColor), .22)
  return { color, strength: .56 + ((hash >>> 7) % 43) / 100, angle: .06 + ((hash >>> 13) % 11) * .012 }
}

export function useAperture() {
  const size = useThree((s) => s.size)
  const top = useLensField((s) => s.top)
  const bottom = useLensField((s) => s.bottom)
  const upper = Math.min(top || 64, size.height * .4)
  const lower = bottom > upper ? Math.min(size.height, bottom) : size.height * .72
  return { width: size.width, height: lower - upper, centerY: (upper + lower) / 2 }
}
