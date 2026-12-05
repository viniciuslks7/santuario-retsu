import { useEffect } from 'react'
import type { BufferGeometry } from 'three'

/** Keep the attributes attached until Three has released the whole geometry. */
export function GeometryAttachment({ geometry }: { geometry: BufferGeometry }) {
  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive attach="geometry" object={geometry} />
}
