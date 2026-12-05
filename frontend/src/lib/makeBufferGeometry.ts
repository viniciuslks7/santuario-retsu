import { BufferAttribute, BufferGeometry } from 'three'

export function makeBufferGeometry(
  positions: Float32Array | BufferAttribute,
  attributes: Readonly<Record<string, BufferAttribute>> = {},
  indices?: Uint16Array | Uint32Array,
) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', positions instanceof BufferAttribute ? positions : new BufferAttribute(positions, 3))
  for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute)
  if (indices) geometry.setIndex(new BufferAttribute(indices, 1))
  return geometry
}
