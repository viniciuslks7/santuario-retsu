import { registerInstances, WalkBatches } from './walkBatches'
import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'

type Vector = [number, number, number]

export interface SceneryPiece {
  position: Vector
  scale?: Vector
  rotation?: Vector
  color?: string
}

export function SceneryInstances({ pieces, children, color, castShadow, receiveShadow }: {
  pieces: SceneryPiece[]
  children: ReactNode
  color?: string
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  const ref = useRef<InstancedMesh>(null)
  const batches = useContext(WalkBatches)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const object = new Object3D()
    const tint = new Color()
    for (const [index, piece] of pieces.entries()) {
      object.position.set(...piece.position)
      object.scale.set(...(piece.scale ?? [1, 1, 1]))
      object.rotation.set(...(piece.rotation ?? [0, 0, 0]))
      object.updateMatrix()
      mesh.setMatrixAt(index, object.matrix)
      const pieceColor = piece.color ?? color
      if (pieceColor) mesh.setColorAt(index, tint.set(pieceColor))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    if (batches && pieces.length >= 8) return registerInstances(batches,mesh)
  }, [pieces, color, batches])

  return <instancedMesh ref={ref} args={[undefined, undefined, pieces.length]} castShadow={castShadow} receiveShadow={receiveShadow}>
    {children}
  </instancedMesh>
}
