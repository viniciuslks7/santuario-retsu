import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { assembleParts } from '../investigation/roomGeometry'

const sag = (u: number) => -.39 * (1 - (2 * u - 1) ** 2)

function braidedCord(compact: boolean) {
  const parts: Parameters<typeof assembleParts>[0][number][] = []
  const sampleCount = compact ? 91 : 161
  for (let strand = 0; strand < 3; strand++) {
    const path = Array.from({ length: sampleCount }, (_, i) => {
      const u = i / (sampleCount - 1), twist = u * Math.PI * 33 + strand * Math.PI * 2 / 3
      return new THREE.Vector3((u - .5) * 5.92, sag(u) + Math.cos(twist) * .036, Math.sin(twist) * .036)
    })
    parts.push({
      geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), sampleCount, .039, compact ? 4 : 6, false),
      color: ['#b3915c', '#c4a675', '#958359'][strand],
    })
  }
  for (const u of [.16, .33, .50, .67, .84]) {
    const x = (u - .5) * 5.92, y = sag(u)
    const tie = new THREE.TorusGeometry(.077, .015, 5, 10).rotateY(Math.PI / 2)
    parts.push({ geometry: tie, at: [x, y, 0], color: '#8b6945' })
    // Each folded strip is cut from one sheet; alternate folds catch the light differently.
    const path = new THREE.Shape()
    path.moveTo(-.04, 0); path.lineTo(.052, 0); path.lineTo(.03, -.105)
    path.lineTo(.112, -.08); path.lineTo(.085, -.191); path.lineTo(.17, -.16)
    path.lineTo(.118, -.30); path.lineTo(.029, -.273); path.lineTo(.07, -.204)
    path.lineTo(-.023, -.23); path.lineTo(.002, -.137); path.lineTo(-.078, -.158); path.closePath()
    parts.push({
      geometry: new THREE.ExtrudeGeometry(path, { depth: .009, bevelEnabled: false }),
      at: [x, y - .047, .01], rotation: [0, (u - .5) * .34, -.11], color: '#e5d4ab',
    })
  }
  return assembleParts(parts)
}

export function ThresholdCord({ compact, z }: { compact: boolean; z: number }) {
  const rope = useMemo(() => braidedCord(compact), [compact])
  useEffect(() => () => rope.dispose(), [rope])
  return <mesh position={[0, 5.61, z]} geometry={rope}>
    <meshStandardMaterial vertexColors roughness={.91} side={THREE.DoubleSide} />
  </mesh>
}
