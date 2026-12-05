import { useMemo } from 'react'
import { Float32BufferAttribute, Color } from 'three'
import { seeded } from './investigation/roomGeometry'
import { Starlight } from './telescope/Starlight'

const spectra = ['#d0ddf1', '#b0ccf7', '#f8d8ab', '#a6aed8', '#eaede8']

export function DesertNightStars({ count }: { count: number }) {
  const sky = useMemo(() => {
    const random = seeded(70421)
    const points = new Float32Array(count * 3)
    const profiles = Array.from({ length: count }, (_, index) => {
      const angle = random() * Math.PI * 2
      const height = random() * .99
      const horizontal = Math.sqrt(1 - height * height)
      const radius = 259 + random() * 25
      points[index * 3] = Math.cos(angle) * horizontal * radius
      points[index * 3 + 1] = radius * height
      points[index * 3 + 2] = Math.sin(angle) * horizontal * radius
      return {
        color: new Color(spectra[index % spectra.length]).multiplyScalar(.12 + random() ** 2 * .71),
        strength: .36 + random() ** 2.3 * .83,
        angle: random() * .7,
      }
    })
    return { positions: new Float32BufferAttribute(points, 3), profiles }
  }, [count])
  return <Starlight positions={sky.positions} profiles={sky.profiles} diameter={5.2} />
}
