import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float32BufferAttribute, Color, Group, Vector3 } from 'three'
import { seeded } from './investigation/roomGeometry'
import { Starlight } from './telescope/Starlight'

const spectra = ['#d0ddf1', '#b0ccf7', '#f8d8ab', '#a6aed8', '#eaede8']
const band = new Vector3(.568,-.625,.535)

export function DesertNightStars({ count, moon }: { count: number; moon: Vector3 }) {
  const canopy = useRef<Group>(null)
  const sky = useMemo(() => {
    const random = seeded(70421)
    const points = new Float32Array(count * 3)
    const star = new Vector3()
    const profiles = Array.from({ length: count }, (_, index) => {
      // Cluster a third of the pinpoints along the same arc as the sky wash.
      for (let attempt = 0; attempt < 7; attempt++) {
        const angle = random() * Math.PI * 2
        const height = .164 + random() * .836
        const horizontal = Math.sqrt(1 - height * height)
        star.set(Math.cos(angle) * horizontal, height, Math.sin(angle) * horizontal)
        if (index % 3 || Math.abs(star.dot(band)) < .098) break
      }
      if (star.dot(moon) > .9987) star.x *= -1
      star.multiplyScalar(300).toArray(points, index * 3)
      return {
        color: new Color(spectra[index % spectra.length]).multiplyScalar(.16 + random() ** 2 * .70),
        strength: .42 + random() ** 2.6 * .94,
        angle: random() * .7,
      }
    })
    return { positions: new Float32BufferAttribute(points, 3), profiles }
  }, [count, moon])
  useFrame(({ camera }) => canopy.current?.position.copy(camera.position))
  return <group ref={canopy}><Starlight positions={sky.positions} profiles={sky.profiles} diameter={5.2} /></group>
}
