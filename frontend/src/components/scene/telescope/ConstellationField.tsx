import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CONSTELLATIONS, type ConstellationId } from '../../../data/constellations'
import { SKY_DIRECTIONS, STAR_DISTANCE } from '../../../lib/skyDirections'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { traceCount, useObservatory } from '../../../store/useObservatory'
import { SkyTracePoint, type StarLabelPlacement } from '../SkyTracePoint'
import { GeometryAttachment } from '../GeometryAttachment'
import { OpticalField } from './OpticalField'
import { Starlight } from './Starlight'
import { useAperture, starProfile } from './optics'

const labelSides = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]

function placeLabels(points: THREE.Vector3[], names: string[], width: number, height: number) {
  const occupied = points.map((p) => ({ x: p.x, y: -p.y, w: 22, h: 22 }))
  return points.map((point, i): StarLabelPlacement => {
    const w = names[i].length * 8 + 10, h = 19
    let best = { x: 0, y: 18 }
    let least = Infinity
    for (const [dx, dy] of labelSides) {
      const shift = { x: dx * (w / 2 + 12), y: dy * (h / 2 + 12) }
      const x = point.x + shift.x, y = -point.y + shift.y
      let overlap = Math.max(0, Math.abs(x) + w / 2 - width / 2) * h +
        Math.max(0, Math.abs(y) + h / 2 - height / 2) * w
      for (const rect of occupied) {
        overlap += Math.max(0, (w + rect.w) / 2 - Math.abs(x - rect.x)) *
          Math.max(0, (h + rect.h) / 2 - Math.abs(y - rect.y))
      }
      if (overlap < least) { least = overlap; best = shift }
      if (overlap === 0) break
    }
    occupied.push({ x: point.x + best.x, y: -point.y + best.y, w, h })
    return best
  })
}

export function ConstellationField({ id, lens = false, tracing = false }: {
  id: ConstellationId
  lens?: boolean
  tracing?: boolean
}) {
  const chart = CONSTELLATIONS[id]
  const count = useObservatory((s) => tracing ? traceCount(s, id) : chart.stars.length)
  const focused = useObservatory((s) => !tracing && s.viewing === id ? s.starIndex : -1)
  const { width, height } = useAperture()
  const apertureW = lens ? Math.max(60, Math.min(width - 66, width * .79, 780)) : 28
  const apertureH = lens ? Math.max(40, Math.min(height - 45, height * .79, 420)) : 28
  const drawing = useMemo(() => {
    const plate = chart.stars.map(({ x, y }) => new THREE.Vector2(x, -y * .85))
    const bounds = new THREE.Box2().setFromPoints(plate)
    const origin = bounds.getCenter(new THREE.Vector2())
    const extent = bounds.getSize(new THREE.Vector2())
    const scale = Math.min(apertureW / extent.x, apertureH / extent.y)
    const dir = new THREE.Vector3(...SKY_DIRECTIONS[id])
    const right = dir.clone().cross(new THREE.Vector3(0, 1, 0)).normalize()
    const up = right.clone().cross(dir)
    const positions = plate.map((p) => {
      const x = (p.x - origin.x) * scale, y = (p.y - origin.y) * scale
      return lens ? new THREE.Vector3(x, y, 0) : dir.clone().multiplyScalar(STAR_DISTANCE).addScaledVector(right, x).addScaledVector(up, y)
    })
    return {
      positions,
      attribute: new THREE.Float32BufferAttribute(positions.flatMap((p) => p.toArray()), 3),
      edges: makeBufferGeometry(new Float32Array(positions.slice(1).flatMap((p, i) => [...positions[i].toArray(), ...p.toArray()]))),
      profiles: chart.stars.map((star) => starProfile(id + star.name, chart.color)),
      radii: positions.map((p, i) => Math.min(25, ...positions.filter((_, index) => index !== i).map((q) => p.distanceTo(q) * .49))),
    }
  }, [id, chart, lens, apertureW, apertureH])
  const labels = useMemo(() => lens ? placeLabels(drawing.positions, chart.stars.map((s) => s.name), width, height) : [],
    [lens, drawing, chart, width, height])
  useLayoutEffect(() => {
    drawing.edges.setDrawRange(0, Math.max(0, 2 * (count - 1)))
  }, [drawing.edges, count])
  const constellation = <group name={chart.name}>
    {lens && drawing.positions.map((point, index) => <SkyTracePoint key={chart.stars[index].name}
      position={point} name={chart.stars[index].name} index={index} lit={index < count} tracing={tracing}
      finished={count === chart.stars.length} focused={focused === index} color={chart.color} hitRadius={drawing.radii[index]} label={labels[index]} />)}
    <lineSegments renderOrder={2}>
      <GeometryAttachment geometry={drawing.edges} />
      <lineBasicMaterial color={chart.color} transparent opacity={lens ? .8 : .69} fog={false} depthWrite={false} toneMapped={false} />
    </lineSegments>
    <Starlight positions={drawing.attribute} profiles={drawing.profiles} diameter={lens ? 43 : 18} />
  </group>
  return lens ? <OpticalField id={id}>{constellation}</OpticalField> : constellation
}
