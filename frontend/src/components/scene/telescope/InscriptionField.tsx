import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { CONSTELLATIONS, type ConstellationId } from '../../../data/constellations'
import { ALIGNED_CHARTS, INSCRIPTION_HEIGHT, INSCRIPTION_WIDTH } from '../../../data/lyana'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { useLensField } from '../../../lib/lensField'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { GeometryAttachment } from '../GeometryAttachment'
import { OpticalField } from './OpticalField'
import { Starlight } from './Starlight'
import { useAperture, starProfile } from './optics'

type Link = { a: number; b: number; color: THREE.Color }
const corners = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]
const ease = (t: number) => t * t * (3 - 2 * t)

// A coloured filament has a thin, continuous core and a broader envelope of
// scattered light. These are camera-facing triangles in the focal plane, so
// the width remains legible on devices that only support one-pixel GL lines.
function makeRibbons(links: Link[]) {
  const colors = links.flatMap(({ color }) => corners.flatMap(() => color.toArray()))
  const sides = links.flatMap(() => corners.map(([, side]) => side))
  const coordinates = new THREE.Float32BufferAttribute(links.length * 6 * 3, 3).setUsage(THREE.DynamicDrawUsage)
  return {
    links,
    coordinates,
    geometry: makeBufferGeometry(coordinates, {
      color: new THREE.Float32BufferAttribute(colors, 3),
      transverse: new THREE.Float32BufferAttribute(sides, 1),
    }),
    uniforms: { fade: { value: 1 } },
  }
}

function layRibbons(batch: ReturnType<typeof makeRibbons>, points: THREE.BufferAttribute, halfWidth: number) {
  batch.links.forEach(({ a, b }, edge) => {
    const ax = points.getX(a), ay = points.getY(a), bx = points.getX(b), by = points.getY(b)
    const inv = halfWidth / Math.max(.001, Math.hypot(bx - ax, by - ay))
    const nx = (ay - by) * inv, ny = (bx - ax) * inv
    corners.forEach(([end, side], corner) => {
      batch.coordinates.setXYZ(edge * 6 + corner, (end ? bx : ax) + side * nx, (end ? by : ay) + side * ny, -.01)
    })
  })
  batch.coordinates.needsUpdate = true
}

function LightRibbons({ batch, material }: { batch: ReturnType<typeof makeRibbons>; material: RefObject<THREE.ShaderMaterial | null> }) {
  return <mesh frustumCulled={false} renderOrder={3}>
    <GeometryAttachment geometry={batch.geometry} />
    <shaderMaterial ref={material} vertexColors uniforms={batch.uniforms} transparent depthWrite={false} toneMapped={false}
      blending={THREE.AdditiveBlending} side={THREE.DoubleSide} forceSinglePass
      vertexShader={`attribute float transverse; varying float t; varying vec3 tint;
        void main() { t = transverse; tint = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`}
      fragmentShader={`uniform float fade; varying float t; varying vec3 tint;
        void main() {
          float core = exp(-t * t * 24.);
          float aura = .26 * exp(-t * t * 3.5);
          gl_FragColor = vec4(mix(tint, vec3(1., .98, .92), core * .28), min(1., core + aura) * fade);
          #include <colorspace_fragment>
        }`} />
  </mesh>
}

function alignCharts(width: number, height: number) {
  const scale = Math.min(width * .94 / INSCRIPTION_WIDTH, height * .64 / INSCRIPTION_HEIGHT, 2.35)
  const wordW = INSCRIPTION_WIDTH * scale, wordH = INSCRIPTION_HEIGHT * scale
  const sourceW = Math.min(width * .87, 940)
  const sourceY = Math.min(height * .28, wordH * .75)
  const miniature = Math.min(sourceW / 6.7, sourceY * .95, 98) / 100
  const origins: number[] = [], targets: number[] = [], chartIndices: number[] = []
  const originalLinks: Link[] = [], alignedLinks: Link[] = []
  const profiles: ReturnType<typeof starProfile>[] = []
  const labels: { id: ConstellationId; position: [number, number, number] }[] = []
  ALIGNED_CHARTS.forEach(({ chart: id, vertices }, fragment) => {
    const chart = CONSTELLATIONS[id]
    const count = chart.stars.length
    const first = profiles.length
    const top = fragment % 2 === 0
    const col = Math.floor(fragment / 2), rowCount = top ? 5 : 4
    const cx = ((col + .5) / rowCount - .5) * sourceW, cy = (top ? 1 : -1) * sourceY
    labels.push({ id, position: [cx, cy - miniature * 34 - 12, 0] })
    const color = new THREE.Color(chart.color)
    for (let i = 0; i < count; i++) {
      const star = chart.stars[i]
      const mark = vertices.find((p) => p.index === i)!
      origins.push(cx + (star.x - 50) * miniature, cy + (50 - star.y) * miniature * .85)
      targets.push(mark.x * scale - wordW / 2, wordH / 2 - mark.y * scale)
      chartIndices.push(fragment)
      profiles.push(starProfile(id + star.name, chart.color))
      if (i > 0) originalLinks.push({ a: first + i - 1, b: first + i, color })
    }
    vertices.slice(1).forEach((mark, i) => alignedLinks.push({ a: first + vertices[i].index, b: first + mark.index, color }))
  })
  return {
    origins, targets, chartIndices, profiles, labels,
    positions: new THREE.Float32BufferAttribute(profiles.length * 3, 3).setUsage(THREE.DynamicDrawUsage),
    sources: makeRibbons(originalLinks), inscription: makeRibbons(alignedLinks),
    starDiameter: THREE.MathUtils.clamp(wordW * .048, 16, 35),
    stroke: THREE.MathUtils.clamp(wordW * .008, 2.5, 4.8),
    lastTime: -1,
  }
}

export function InscriptionField({ id }: { id: ConstellationId }) {
  const reduced = useExperienceSettings((s) => s.reducedMotion)
  const separated = useLensField((s) => s.separated)
  const { width, height } = useAperture()
  const plate = useMemo(() => alignCharts(width, height), [width, height])
  const elapsed = useRef(0)
  const sourceMaterial = useRef<THREE.ShaderMaterial>(null)
  const nameMaterial = useRef<THREE.ShaderMaterial>(null)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => { invalidate() }, [separated, reduced, plate, invalidate])
  useFrame((state, dt) => {
    const target = separated ? 0 : 3.6
    const step = Math.min(dt, .09)
    const time = reduced ? target : THREE.MathUtils.clamp(elapsed.current + (separated ? -step : step), 0, 3.6)
    elapsed.current = time
    if (plate.lastTime === time) return
    plate.lastTime = time
    for (let i = 0; i < plate.profiles.length; i++) {
      const t = ease(THREE.MathUtils.clamp((time - .42 - plate.chartIndices[i] * .12) / 1.5, 0, 1))
      const x = THREE.MathUtils.lerp(plate.origins[i * 2], plate.targets[i * 2], t)
      const y = THREE.MathUtils.lerp(plate.origins[i * 2 + 1], plate.targets[i * 2 + 1], t)
      plate.positions.setXYZ(i, x, y, 0)
    }
    plate.positions.needsUpdate = true
    const sourceLight = .76 * (1 - ease(THREE.MathUtils.clamp((time - .42) / .85, 0, 1)))
    const nameLight = ease(THREE.MathUtils.clamp((time - 1.12) / 1.5, 0, 1))
    if (sourceMaterial.current) sourceMaterial.current.uniforms.fade.value = sourceLight
    if (nameMaterial.current) nameMaterial.current.uniforms.fade.value = nameLight
    if (sourceLight > 0) layRibbons(plate.sources, plate.positions, 2.1)
    if (nameLight > 0) layRibbons(plate.inscription, plate.positions, plate.stroke)
    if (time !== target) state.invalidate()
  })
  return <OpticalField id={id}><group name="LYANA · alinhamento das nove constelações">
    <LightRibbons batch={plate.sources} material={sourceMaterial} />
    <LightRibbons batch={plate.inscription} material={nameMaterial} />
    <Starlight positions={plate.positions} profiles={plate.profiles} diameter={plate.starDiameter} />
    {separated && plate.labels.map((label) => <Html key={label.id} center position={label.position}
      wrapperClass="sky-catalogue-mark" zIndexRange={[3, 2]}>
      <span aria-hidden="true" className="sky-plate-name">{CONSTELLATIONS[label.id].shortName}</span>
    </Html>)}
  </group></OpticalField>
}
