import { Html } from '@react-three/drei'
import { AtlasMarks, type AtlasGuidance } from '../../ui/AtlasMarks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MAP_POSITIONS } from '../../../lib/mapPosition'
import { type AtlasSiteId, ATLAS_SITE_IDS, SITE_LABELS, atlasZoom, siteSupport } from './atlasGeometry'

type Point = [number, number, number]
type SiteStatus = 'locked' | 'completed' | 'ready'

const MEDALLION: Record<SiteStatus, string> = {
  locked: '#7f9187',
  completed: '#80bca4',
  ready: '#d0ac72',
}
const STONE = '#6e7462'
const BRASS = '#c2a276'
const DARK = '#484d43'

/** Local chunks are baked into one static mesh per model. */
function sculpt(make: (tool: ReturnType<typeof miniatureTools>) => void) {
  const tool = miniatureTools()
  make(tool)
  return tool.finish()
}

function miniatureTools() {
  const parts: THREE.BufferGeometry[] = []
  const color = new THREE.Color()

  function cast(source: THREE.BufferGeometry, origin: Point, tint: string, rotation?: Point) {
    const part = source.index ? source.toNonIndexed() : source
    if (part !== source) source.dispose()
    if (rotation) {
      part.rotateX(rotation[0])
      part.rotateY(rotation[1])
      part.rotateZ(rotation[2])
    }
    part.translate(...origin)
    const colors = new Float32Array(part.getAttribute('position').count * 3)
    color.set(tint)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    parts.push(part)
  }

  return {
    cast,
    block(origin: Point, size: Point, tint: string, rotation?: Point) {
      cast(new THREE.BoxGeometry(...size), origin, tint, rotation)
    },
    post(origin: Point, r1: number, r2: number, height: number, tint: string, sides = 8) {
      cast(new THREE.CylinderGeometry(r1, r2, height, sides), origin, tint)
    },
    finish() {
      const shape = mergeGeometries(parts)
      for (const part of parts) part.dispose()
      return shape
    },
  }
}

function makeGate() {
  return sculpt(({ cast, block, post }) => {
    for (const side of [-1, 1]) {
      post([side * 2.11, .26, 0], .95, 1.11, .52, STONE, 6)
      block([side * 2.13, 2.30, 0], [.77, 4.2, .83], '#9a553a', [0, 0, side * .045])
      block([side * 2.20, 3.74, 0], [1.04, .22, .99], BRASS)
    }
    block([0, 3.66, 0], [5.73, .36, .71], '#92583d')
    block([0, 4.18, 0], [.55, .78, .70], BRASS)
    block([0, 4.63, .03], [6.58, .37, 1.22], DARK)
    block([0, 4.92, .03], [6.12, .20, .98], '#637163')
    for (const dir of [-1, 1]) {
      block([dir * 2.99, 4.99, .02], [1.11, .25, 1.06], '#728074', [0, 0, dir * .21])
    }
    block([0, 3.03, 0], [.09, .98, .09], BRASS)
    cast(new THREE.CylinderGeometry(.34, .51, .48, 10), [0, 2.59, 0], '#d6a362')
  })
}

function makeArchive() {
  return sculpt(({ block, cast, post }) => {
    block([0, .35, 0], [6.22, .71, 5.23], '#807357')
    for (let stair = 0; stair < 3; stair++) {
      block([0, .25 + stair * .25, 3.63 - stair * .40], [2.71, .43 + stair * .41, .55], '#8b7c64')
    }
    block([0, 1.85, -.18], [4.91, 2.83, 3.74], '#715642')
    block([0, 1.64, 1.76], [1.23, 2.01, .22], '#34423a')
    for (const x of [-2.16, -1.34, 1.34, 2.16]) {
      block([x, 1.73, 1.77], [.21, 3.06, .27], '#c39a67')
    }
    for (const row of [-1.82, 1.82]) for (const level of [1.47, 2, 2.52]) {
      block([row, level, 1.71], [.54, .23, .41], '#b5a387')
    }
    for (const [size, y] of [[6.37, 3.24], [4.83, 4.33], [3.06, 5.26]]) {
      cast(new THREE.CylinderGeometry(size * .27, size * .70, .72, 4), [0, y, -.15], '#52695b', [0, Math.PI / 4, 0])
      block([0, y - .34, -.15], [size * 1.02, .14, size * 1.02], '#364e46')
      block([0, y + .64, -.15], [size * .49, .62, size * .49], '#836b53')
    }
    post([0, 6.07, -.15], .08, .41, .64, BRASS, 5)
  })
}

function makeOasis() {
  return sculpt(({ block, cast, post }) => {
    cast(new THREE.CylinderGeometry(2.9, 3.25, .56, 16), [0, .28, 0], '#a29269')
    cast(new THREE.CylinderGeometry(2.54, 2.64, .40, 16), [0, .61, 0], '#526e5e')
    cast(new THREE.TorusGeometry(2.52, .15, 5, 30), [0, .82, 0], '#bfac79', [Math.PI / 2, 0, 0])
    cast(new THREE.CylinderGeometry(2.36, 2.47, .11, 20), [0, .82, 0], '#66aeaa')
    for (const [x, z, tall] of [[-2.65, -.42, 3.7], [1.97, -1.63, 4.72], [.83, -2.62, 3.52]]) {
      post([x, tall * .43, z], .133, .24, tall * .87, '#8e6b4b', 6)
      for (let leaf = 0; leaf < 7; leaf++) {
        const rotation = leaf * Math.PI * 2 / 7
        const length = 1.49 - leaf % 3 * .17
        const shape = new THREE.ConeGeometry(.38, length, 5, 1)
        shape.rotateZ(Math.PI / 2)
        cast(shape, [x + Math.cos(rotation) * .55, tall, z + Math.sin(rotation) * .55], leaf % 2 ? '#709769' : '#537d61', [0, -rotation, .19])
      }
    }
    for (const [x, z] of [[-1.5, 1.48], [-.53, 1.72], [1.39, .92]]) {
      block([x, .916, z], [.45, .08, .36], '#9fd1c0', [0, .45 + x, 0])
    }
  })
}

function makeDune() {
  return sculpt(({ cast, post, block }) => {
    post([0, .15, 0], 2.52, 3.29, .31, '#a28d61', 10)
    const peaks = [[-.92, .6, -.27, 1.42], [.82, .65, .22, 1.19], [.14, .9, -.65, 1.74], [.31, .43, 1.28, .83]]
    for (const [x, y, z, size] of peaks) {
      cast(new THREE.DodecahedronGeometry(size, 0), [x, y, z], '#7a7463', [x * .32, z, z * .36])
    }
    block([.25, 2.69, 0], [.81, 3.30, .26], '#a8aca1', [0, -.2, -.19])
    block([.25, 2.63, .16], [.24, 3.12, .066], '#5d675f', [0, -.2, -.19])
    block([.03, 4.28, 0], [1.42, .25, .42], '#846347', [0, -.2, -.19])
    block([-.05, 4.72, .055], [.36, .74, .38], '#4b4540', [0, -.2, -.19])
    block([-.12, 5.11, .06], [.43, .20, .44], '#9a8059', [0, -.2, -.19])
  })
}

function makeObservatory() {
  return sculpt(({ cast, post }) => {
    post([0, .24, 0], 2.85, 3.18, .44, STONE, 12)
    post([0, .66, 0], 2.25, 2.55, .40, '#7b806e', 12)
    post([0, .95, 0], 1.81, 2.18, .21, '#aaa281', 12)
    post([0, 1.63, 0], .50, .91, 1.19, '#678171', 8)
    cast(new THREE.TorusGeometry(1.98, .17, 7, 28), [0, 3.55, 0], '#c4a06c', [0, .29, 0])
    cast(new THREE.TorusGeometry(1.88, .13, 7, 28), [0, 3.55, 0], '#7a998c', [1.11, -.51, .52])
    cast(new THREE.TorusGeometry(1.74, .11, 7, 28), [0, 3.55, 0], '#d6b67d', [.62, 1.0, -.33])
    cast(new THREE.CylinderGeometry(.29, .43, 2.42, 9), [0, 3.55, 0], '#907545', [1.0, .03, -.18])
    cast(new THREE.IcosahedronGeometry(.40, 0), [.30, 4.18, 1.05], '#b4d4b5')
  })
}

function makeFortress() {
  return sculpt(({ block, cast, post }) => {
    cast(new THREE.ConeGeometry(3.7, 3.9, 7), [0, 3.96, -.52], '#414b44', [Math.PI, .2, 0])
    post([0, 5.42, -.52], 3.66, 2.71, .73, '#616552', 8)
    for (const [x, z, height] of [[0, -.73, 3.18], [-2.03, -.37, 1.90], [2.04, -.35, 2.07]]) {
      const y = 5.64 + height / 2
      block([x, y, z], [1.61, height, 1.31], '#956e50')
      for (let row = 0; row < 3; row++) {
        block([x, 5.94 + row * height * .26, z + .69], [.68, .14, .10], '#dfb574')
      }
      cast(new THREE.CylinderGeometry(.44, 1.45, .56, 4), [x, 5.70 + height, z], '#457466', [0, Math.PI / 4, 0])
      post([x, 6.22 + height, z], .053, .18, .52, BRASS, 5)
    }
    for (const side of [-1, 1]) {
      block([side * .74, .65, 1.84], [.31, 1.27, .56], STONE)
      post([side * 1.63, .35, 2.31], .17, .25, .63, '#c19859', 5)
    }
    block([0, 1.39, 1.84], [1.78, .31, .58], STONE)
  })
}

const prototypes: Record<AtlasSiteId, () => THREE.BufferGeometry> = {
  gate: makeGate,
  archive: makeArchive,
  oasis: makeOasis,
  dune: makeDune,
  observatory: makeObservatory,
  fortress: makeFortress,
}

function labelTexture(site: AtlasSiteId, state: SiteStatus) {
  const canvas = document.createElement('canvas')
  canvas.width = 520
  canvas.height = 113
  const context = canvas.getContext('2d')
  if (context) {
    context.font = '500 59px Georgia'
    const label = SITE_LABELS[site]
    const width = Math.min(501, context.measureText(label).width + 120)
    const x = (520 - width) / 2
    context.fillStyle = '#182c27f7'
    context.fillRect(x, 6, width, 100)
    context.strokeStyle = MEDALLION[state]
    context.lineWidth = 4
    context.strokeRect(x + 2, 8, width - 4, 96)
    context.fillStyle = '#f1dab1'
    context.textBaseline = 'middle'
    context.textAlign = 'center'
    context.fillText(label, 260, 58, width - 33)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function Miniature({ site, main, optional, pinned, state, selected, showLabel, onPick, largeText }: {
  site: AtlasSiteId
  main: boolean
  optional: boolean
  pinned: boolean
  state: SiteStatus
  selected: boolean
  showLabel: boolean
  largeText: boolean
  onPick: (id: AtlasSiteId) => void
}) {
  const canvas = useThree((context) => context.gl.domElement)
  const portal = useMemo(() => canvas.parentElement ? { current: canvas.parentElement } : undefined, [canvas])
  const zoom = useThree(({ size }) => atlasZoom(size.width, size.height))
  const press = useRef<{ id: number; x: number; y: number; dragged: boolean; touch: boolean } | null>(null)
  const [hovered, setHovered] = useState(false)
  const silhouette = useMemo(() => prototypes[site](), [site])
  const label = useMemo(() => labelTexture(site, state), [site, state])
  useEffect(() => () => silhouette.dispose(), [silhouette])
  useEffect(() => () => label.dispose(), [label])
  useEffect(() => () => { canvas.style.cursor = 'grab' }, [canvas])

  const [x, z] = MAP_POSITIONS[site]
  const { altitude: y, support } = siteSupport(x, z)
  const hitWidth = THREE.MathUtils.clamp(35 / zoom, 11.4, 16.8)
  const labelScale = (largeText ? 1.24 : 1) / zoom
  const stoneTint = state === 'locked' ? '#a2b4aa' : '#ffffff'
  const stamp = selected ? '#f5d89d' : MEDALLION[state]

  return <group name={SITE_LABELS[site]} position={[x, y, z]}
    onPointerOver={(event) => { event.stopPropagation(); setHovered(true); canvas.style.cursor = 'pointer' }}
    onPointerOut={() => { setHovered(false); canvas.style.cursor = 'grab' }}
    onClick={(event) => {
      if (event.delta >= 5) return
      event.stopPropagation()
      onPick(site)
    }}>
    <mesh position-y={-support / 2}>
      <cylinderGeometry args={[4.59, 4.98, support, 16]} />
      <meshStandardMaterial color={state === 'locked' ? '#536c61' : '#535f50'} roughness={.87} />
    </mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={.048}>
      <ringGeometry args={[4.03, 4.47, 32]} />
      <meshStandardMaterial color={stamp} metalness={.37} roughness={.56} emissive={stamp}
        emissiveIntensity={selected || hovered ? .36 : state === 'completed' ? .14 : .035} />
    </mesh>
    <mesh geometry={silhouette}>
      <meshStandardMaterial vertexColors color={stoneTint} roughness={.79} metalness={.17} />
    </mesh>
    <mesh position={[0, 4.4, 0]} visible={false}><boxGeometry args={[hitWidth, 10.5, hitWidth]} /></mesh>
    {(main || optional || pinned) && <Html center portal={portal} position={[0, 1.1, 0]} zIndexRange={[6, 2]}>
      <button type="button" className="relief-mark" data-site={site} aria-label={SITE_LABELS[site]}
        aria-description={[pinned && 'Seu destino', main && 'Próximo objetivo', optional && 'Descoberta opcional'].filter(Boolean).join('. ')}
        onPointerDown={(event) => {
          press.current = event.isPrimary && event.button === 0
            ? { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false, touch: event.pointerType === 'touch' }
            : null
        }}
        onPointerMove={(event) => {
          const start = press.current
          if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 5) start.dragged = true
        }}
        onPointerCancel={() => { press.current = null }}
        onPointerUp={(event) => {
          const start = press.current
          if (start?.id !== event.pointerId || !start.touch || start.dragged) return
          if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) onPick(site)
        }}
        onClick={(event) => {
          event.stopPropagation()
          const start = press.current
          press.current = null
          if (!event.detail || (start && !start.touch && !start.dragged && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5)) onPick(site)
        }}>
        <AtlasMarks main={main} optional={optional} pinned={pinned} />
      </button>
    </Html>}
    {(showLabel || hovered) && <sprite position={[0, 9.4 + 4.8 * labelScale, 0]} scale={[119 * labelScale, 26 * labelScale, 1]} renderOrder={12}>
      <spriteMaterial map={label} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>}
  </group>
}

export function AtlasMiniatures({ guidance, selected, locked, completed, onPick, largeText, showFortress }: {
  guidance: AtlasGuidance
  selected: string
  locked: readonly string[]
  completed: readonly string[]
  largeText: boolean
  onPick: (id: AtlasSiteId) => void
  showFortress: boolean
}) {
  const sites = showFortress ? [...ATLAS_SITE_IDS, 'fortress' as const] : ATLAS_SITE_IDS
  return <>{sites.map((site) => <Miniature key={site} site={site} main={site === guidance.objective} optional={guidance.optional.includes(site)} pinned={site === guidance.waypoint}
    showLabel={site === (guidance.objective ?? selected)} selected={selected === site} largeText={largeText}
    state={locked.includes(site) ? 'locked' : completed.includes(site) ? 'completed' : 'ready'} onPick={onPick} />)}</>
}
