import type { AtlasGuidance } from './AtlasMarks'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot, events, extend, type ReconcilerRoot, type RootStore } from '@react-three/fiber'
import * as THREE from 'three'
import { ReliefAtlasScene } from '../scene/reliefAtlas/ReliefAtlasScene'
import type { AtlasSiteId } from '../scene/reliefAtlas/atlasGeometry'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import '../scene/reliefAtlas/relief-atlas.css'

const atlasObjects = {
  BoxGeometry: THREE.BoxGeometry,
  BufferAttribute: THREE.BufferAttribute,
  BufferGeometry: THREE.BufferGeometry,
  CircleGeometry: THREE.CircleGeometry,
  Color: THREE.Color,
  CylinderGeometry: THREE.CylinderGeometry,
  DirectionalLight: THREE.DirectionalLight,
  ExtrudeGeometry: THREE.ExtrudeGeometry,
  Group: THREE.Group,
  HemisphereLight: THREE.HemisphereLight,
  InstancedMesh: THREE.InstancedMesh,
  LineBasicMaterial: THREE.LineBasicMaterial,
  LineSegments: THREE.LineSegments,
  Mesh: THREE.Mesh,
  MeshBasicMaterial: THREE.MeshBasicMaterial,
  MeshStandardMaterial: THREE.MeshStandardMaterial,
  PlaneGeometry: THREE.PlaneGeometry,
  RingGeometry: THREE.RingGeometry,
  Sprite: THREE.Sprite,
  SpriteMaterial: THREE.SpriteMaterial,
}

class AtlasBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

function AtlasCanvas({ children, onFailure }: { children: ReactNode; onFailure: () => void }) {
  const surface = useRef<HTMLCanvasElement>(null)
  const store = useRef<RootStore | null>(null)
  const [sceneRoot, setSceneRoot] = useState<ReconcilerRoot<HTMLCanvasElement> | null>(null)

  useEffect(() => {
    const canvas = surface.current
    const frame = canvas?.parentElement
    if (!canvas || !frame) return
    if (typeof ResizeObserver === 'undefined') {
      onFailure()
      return
    }
    let root: ReconcilerRoot<HTMLCanvasElement> | undefined
    let closed = false
    const contextLost = (event: Event) => {
      event.preventDefault()
      onFailure()
    }
    // Observe the attached surface so a hidden atlas creates no WebGL context.
    const resize = new ResizeObserver(() => {
      const { width, height, top, left } = frame.getBoundingClientRect()
      if (!width || !height) return
      if (store.current) {
        store.current.getState().setSize(width, height, top, left)
        return
      }
      if (root) return
      extend(atlasObjects)
      root = createRoot(canvas)
      // The secondary surface can fail independently from the main scene.
      void root.configure({
        events, size: { width, height, top, left }, orthographic: true, frameloop: 'demand', dpr: 1,
        gl: { alpha: false, antialias: true },
        camera: { position: [35, 87, 90], near: .1, far: 350 },
      }).then((configured) => {
        if (!closed) setSceneRoot(configured)
      }).catch(() => {
        if (!closed) onFailure()
      })
    })
    resize.observe(frame)
    canvas.addEventListener('webglcontextlost', contextLost)
    return () => {
      closed = true
      resize.disconnect()
      canvas.removeEventListener('webglcontextlost', contextLost)
      root?.unmount()
      store.current = null
    }
  }, [onFailure])

  useEffect(() => {
    const frame = surface.current?.parentElement
    if (!sceneRoot || !frame) return
    store.current = sceneRoot.render(<AtlasBoundary onFailure={onFailure}>{children}</AtlasBoundary>)
    const { width, height, top, left } = frame.getBoundingClientRect()
    store.current.getState().setSize(width, height, top, left)
  }, [children, onFailure, sceneRoot])

  return <canvas aria-hidden="true" ref={surface} />
}

export function ReliefAtlas3D({ guidance, selected, locked, completed, onPick, onFailure, showFortress }: {
  guidance: AtlasGuidance
  selected: string
  locked: readonly string[]
  completed: readonly string[]
  onPick: (id: AtlasSiteId) => void
  onFailure: () => void
  showFortress: boolean
}) {
  const reducedMotion = useExperienceSettings((state) => state.reducedMotion)
  const largeText = useExperienceSettings((state) => state.largeText)
  return <div className="relief-atlas" aria-label="Relevo do santuário" role="group">
    <AtlasCanvas onFailure={onFailure}>
      <ReliefAtlasScene guidance={guidance} selected={selected} locked={locked} completed={completed}
        onPick={onPick} reducedMotion={reducedMotion} largeText={largeText} showFortress={showFortress} />
    </AtlasCanvas>
    <span className="relief-atlas-instructions">Arraste para girar</span>
    <div className="relief-atlas-legend">
      <span data-mark="ready">Disponível</span><span data-mark="locked">Fechado</span><span data-mark="completed">Concluído</span>
    </div>
  </div>
}
