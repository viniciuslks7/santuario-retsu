import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useObservatory } from '../../store/useObservatory'
import { LENS_PICK_LAYER } from './telescope/optics'
import { GeometryAttachment } from './GeometryAttachment'
import { makeBufferGeometry } from '../../lib/makeBufferGeometry'

export interface StarLabelPlacement { x: number; y: number }

export function SkyTracePoint({ position, name, index, lit, tracing, finished, focused, color, hitRadius, label }: {
  position: THREE.Vector3
  name: string
  index: number
  lit: boolean
  tracing: boolean
  finished: boolean
  focused: boolean
  color: string
  hitRadius: number
  label: StarLabelPlacement
}) {
  const [hover, setHover] = useState(false)
  const pointing = hover || focused
  const reticle = useMemo(() => {
    const points: number[] = []
    const radius = pointing ? 12 : 8.7
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const start = Math.PI / 2 * quadrant + .19
      for (let step = 0; step < 7; step++) {
        for (const angle of [start + step * .13, start + (step + 1) * .13]) {
          points.push(Math.cos(angle) * radius, Math.sin(angle) * radius, .05)
        }
      }
    }
    return makeBufferGeometry(new Float32Array(points))
  }, [pointing])
  const interactive = !tracing || !finished
  return <group position={position} name={name}>
    {(pointing || lit && tracing) && <lineSegments renderOrder={5}>
      <GeometryAttachment geometry={reticle} />
      <lineBasicMaterial color={color} transparent opacity={pointing ? .86 : .54} toneMapped={false} fog={false} depthWrite={false} />
    </lineSegments>}
    {(tracing || pointing) && <Html wrapperClass="sky-catalogue-mark" zIndexRange={[3, 2]}>
      <span aria-hidden="true" data-star-anchor={index} className="sky-star-anchor" />
      <span aria-hidden="true" className="sky-star-note" data-lit={lit} data-focused={pointing}
        style={{ left: label.x, top: label.y }}>{name}</span>
    </Html>}
    {interactive && <mesh name={'Lente · ' + name} position-z={.1} onUpdate={(target) => target.layers.enable(LENS_PICK_LAYER)}
      onPointerOver={(event) => { event.stopPropagation(); setHover(true) }}
      onPointerOut={() => setHover(false)}
      onClick={(event) => {
        event.stopPropagation()
        if (event.delta >= 6) return
        const observatory = useObservatory.getState()
        if (tracing) observatory.traceStar(index)
        else observatory.focusStar(index)
      }}>
      <circleGeometry args={[hitRadius, 32]} />
      <meshBasicMaterial visible={false} />
    </mesh>}
  </group>
}
