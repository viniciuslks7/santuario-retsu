import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { assembleParts, seeded, type Point } from '../investigation/roomGeometry'

type Parts = Parameters<typeof assembleParts>[0][number][]

function shapeWood(parts: Parts, nodes: Point[], r0: number, r1: number, tint: string) {
  for (let i = 1; i < nodes.length; i++) {
    const a = new THREE.Vector3(...nodes[i - 1]), b = new THREE.Vector3(...nodes[i]), edge = b.clone().sub(a)
    const t0 = (i - 1) / (nodes.length - 1), t1 = i / (nodes.length - 1)
    const geom = new THREE.CylinderGeometry(THREE.MathUtils.lerp(r0, r1, t1), THREE.MathUtils.lerp(r0, r1, t0), edge.length() + .017, 8)
    geom.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), edge.normalize()))
    const p = a.lerp(b, .5)
    parts.push({ geometry: geom.translate(p.x, p.y, p.z), color: tint })
  }
}

function raisedGarden(compact: boolean) {
  const parts: Parts = []
  const random = seeded(295)
  const pot = new THREE.LatheGeometry([[.29, 0], [.39, .034], [.53, .17], [.54, .22], [.49, .23], [.48, .19]]
    .map(([r, y]) => new THREE.Vector2(r, y)), 20).scale(1, 1, .68)
  parts.push({ geometry: pot, color: '#476660' })
  parts.push({ geometry: new THREE.CylinderGeometry(.48, .49, .028, 20).scale(1, 1, .68), at: [0, .19, 0], color: '#514936' })
  shapeWood(parts, [[.09, .19, 0], [.22, .38, -.02], [.04, .60, .04], [.13, .85, .01], [-.11, 1.04, -.01], [-.18, 1.24, .03]], .081, .021, '#584d3c')
  const sprays: [Point, Point, Point, number][] = [
    [[.14, .40, 0], [.38, .51, .05], [.53, .59, .07], .39],
    [[.06, .61, .03], [-.31, .67, .09], [-.55, .80, .13], .47],
    [[.10, .80, .01], [.31, .86, -.04], [.45, .97, -.08], .35],
    [[.06, .83, .02], [-.17, .91, .08], [-.38, 1.02, .11], .39],
    [[-.12, 1.03, -.01], [-.25, 1.05, -.10], [-.32, 1.19, -.14], .30],
    [[-.12, 1.07, .02], [-.11, 1.20, .04], [-.15, 1.31, .03], .30],
  ]
  sprays.forEach(([from, join, end, width], idx) => {
    shapeWood(parts, [from, join, end], .038, .012, '#60523e')
    const lobes = compact ? 7 : 14
    for (let i = 0; i < lobes; i++) {
      const a = i / lobes * Math.PI * 2, r = random() ** .65 * width * .77
      const x = end[0] + Math.cos(a) * r, z = end[2] + Math.sin(a) * r * .66
      const y = end[1] + .033 * (1 - r / width) + random() * .041
      const leaf = new THREE.IcosahedronGeometry(1, 0).scale(width * (.29 + random() * .17), .049 + random() * .047, width * .28)
      parts.push({ geometry: leaf, at: [x, y, z], color: ['#4e694d', '#597854', '#67805a', '#435e4c'][(idx + i) % 4] })
    }
  })
  return assembleParts(parts)
}

function inkBrushes() {
  const still: Parts = []
  const cup = new THREE.LatheGeometry([[.115, 0], [.13, .035], [.10, .20], [.09, .26], [.098, .28], [.075, .28], [.073, .22]]
    .map(([r, y]) => new THREE.Vector2(r, y)), 18)
  still.push({ geometry: cup, color: '#53695f' })
  for (const y of [.05, .235]) still.push({ geometry: new THREE.TorusGeometry(.113 - y * .10, .009, 5, 18).rotateX(Math.PI / 2), at: [0, y, 0], color: '#c8aa77' })
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, x = .095 * Math.cos(a), z = .077 * Math.sin(a), y = .49 + i % 3 * .055
    shapeWood(still, [[0, .16, 0], [x, y, z]], .014, .012, '#ad8b5b')
    shapeWood(still, [[x, y, z], [x * 1.16, y + .022, z * 1.16], [x * 1.26, y + .082, z * 1.26]], .009, .004, '#463e32')
  }
  return assembleParts(still)
}

export function ScribeObjects({ compact }: { compact: boolean }) {
  const tree = useMemo(() => raisedGarden(compact), [compact]), ink = useMemo(() => inkBrushes(), [])
  useEffect(() => () => { tree.dispose(); ink.dispose() }, [tree, ink])
  return <>
    <mesh geometry={tree} position={[1.55, 1.131, -5.97]} rotation-y={-.12} scale={1.18}>
      <meshStandardMaterial vertexColors roughness={.84} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={ink} position={[2.02, 1.289, -.87]}>
      <meshStandardMaterial vertexColors roughness={.67} side={THREE.DoubleSide} />
    </mesh>
  </>
}
