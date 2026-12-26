import { Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { Parts } from '../paintedParts'

// Bake a separate copy, leaving the GLTF cache immutable.
export function carryWeapon(source: Object3D) {
  const parts = new Parts()
  source.updateMatrixWorld(true)
  source.traverse(node => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return
    const geo = node.geometry.clone().applyMatrix4(node.matrixWorld)
    if (!geo.attributes.normal) geo.computeVertexNormals()
    parts.add(geo, node.material.color)
  })
  const geometry = parts.merge()
  geometry.center()
  geometry.computeBoundingBox()
  const height = geometry.boundingBox!.getSize(new Vector3()).y
  const scale = 1.55 / height
  return geometry.scale(scale, scale, scale)
}
