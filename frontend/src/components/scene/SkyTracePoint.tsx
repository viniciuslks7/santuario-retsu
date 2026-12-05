import { useEffect, useMemo, useState } from 'react'
import { Billboard } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three'
import { useObservatory } from '../../store/useObservatory'

function labelTexture(label: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) return null
  context.font = '500 40px Georgia'
  const width = Math.min(364, context.measureText(label).width + 42)
  const left = (canvas.width - width) / 2
  context.fillStyle = '#10232ee6'
  context.strokeStyle = '#ad9c76b9'
  context.lineWidth = 2
  context.fillRect(left, 1, width, 62)
  context.strokeRect(left, 1, width, 62)
  context.fillStyle = '#fff2d3'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(label, canvas.width / 2, 33, width - 20)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function SkyTracePoint({ position, name, index, lit, finished, color }: {
  position: Vector3
  name: string
  index: number
  lit: boolean
  finished: boolean
  color: string
}) {
  const texture = useMemo(() => labelTexture(name), [name])
  const [hover, setHover] = useState(false)
  useEffect(() => () => texture?.dispose(), [texture])

  return <Billboard position={position}
    onPointerOver={finished ? undefined : (event) => { event.stopPropagation(); setHover(true) }}
    onPointerOut={() => setHover(false)}
    onClick={finished ? undefined : (event) => {
      event.stopPropagation()
      if (event.delta < 6) useObservatory.getState().traceStar(index)
    }}>
    <mesh>
      <ringGeometry args={[hover ? 1.09 : .79, hover ? 1.24 : .92, 28]} />
      <meshBasicMaterial color={lit || hover ? color : '#d5d9d6'}
        toneMapped={false} transparent opacity={lit || hover ? .9 : .57} fog={false} depthWrite={false} />
    </mesh>
    {texture && <mesh position-y={-2.45} renderOrder={3}>
      <planeGeometry args={[11.4, 2.34]} />
      <meshBasicMaterial map={texture} toneMapped={false} transparent depthWrite={false} fog={false} opacity={lit && !hover ? .79 : 1} />
    </mesh>}
    {!finished && <mesh position-y={-.5}>
      <circleGeometry args={[2.55, 16]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>}
  </Billboard>
}
