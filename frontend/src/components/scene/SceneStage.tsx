import { Component, Suspense, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import { Experience } from './Experience'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useObservatory } from '../../store/useObservatory'
import { observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { assetUrl } from '../../lib/assetUrl'

interface ReadingActions {
  onJournal: () => void
  onAtlas: () => void
}
function SceneFallback({ onJournal, onAtlas }: ReadingActions) {
  const gamebook = useExpedition((s) => !s.free)
  const skyOpen = useExpedition((s) => observatoryUnlocked(s.answers))
  if (gamebook) return <div className="quest-scene-fallback" aria-hidden="true" style={{
    backgroundImage: 'linear-gradient(#141c2033,#121b207d),url("' + assetUrl('sanctuary-fallback.webp') + '")',
  }} />
  return <div className="scene-status"><span className="clan-seal" aria-hidden="true">烈</span>
    <h2>O deserto aguarda.</h2><p>Não foi possível iniciar a cena 3D. Você pode seguir a trilha de Lia pelo mapa ou ler as crônicas.</p>
    <button className="explore-button" onClick={onAtlas}>Explorar o mapa dos ecos</button>
    <button className="text-action mt-4" onClick={onJournal}>Ler as crônicas sem 3D</button>
    {skyOpen && <button className="text-action mt-4" onClick={() => useObservatory.getState().open()}>Abrir o observatório</button>}
    <button className="intro-secondary" onClick={() => window.location.reload()}>Tentar o 3D novamente</button>
  </div>
}

class SceneBoundary extends Component<ReadingActions & { children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { useShrineStore.getState().setAnimating(false) }
  render() { return this.state.failed ? <SceneFallback onJournal={this.props.onJournal} onAtlas={this.props.onAtlas} /> : this.props.children }
}

function SceneReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
    useObservatory.getState().setSceneReady(true)
    return () => useObservatory.getState().setSceneReady(false)
  }, [onReady])
  return null
}

function LoadingScene() {
  const progress = useProgress((s) => s.progress)
  return <div className="scene-status scene-loading" role="status"><span className="clan-seal" aria-hidden="true">烈</span><h2>O deserto está despertando.</h2><p>Preparando as lâminas e suas histórias…</p><div className="loading-track" aria-hidden="true"><span style={{ width: `${Math.max(progress, 5)}%` }} /></div></div>
}


export default function SceneStage({ onJournal, onAtlas, reading }: ReadingActions & { reading: boolean }) {
  const quality = useExperienceSettings((s) => s.quality)
  const [ready, setReady] = useState(false)
  const [contextLost, setContextLost] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)
  const onReady = useCallback(() => setReady(true), [])
  const [supported] = useState(() => {
    try {
      const context = document.createElement('canvas').getContext('webgl2')
      context?.getExtension('WEBGL_lose_context')?.loseContext()
      return Boolean(context)
    } catch { return false }
  })
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return <SceneBoundary onJournal={onJournal} onAtlas={onAtlas}>
    {!supported || contextLost ? <SceneFallback onJournal={onJournal} onAtlas={onAtlas} /> : <Canvas
      shadows={quality === 'cinematic'} frameloop={visible && !(ready && reading) ? 'always' : 'never'}
      camera={{ position: [0, 11, 28], fov: 45, near: 0.1, far: 600 }}
      dpr={quality === 'cinematic' ? [1, 1.5] : 1}
      fallback={<p>O navegador precisa de WebGL 2 para exibir a cena.</p>}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          useShrineStore.getState().setAnimating(false)
          setContextLost(true)
        }, { once: true })
      }}
      onPointerMissed={() => useShrineStore.getState().clearSelection()}>
      <Suspense fallback={null}><Experience /><SceneReady onReady={onReady} /></Suspense>
    </Canvas>}
    {!ready && supported && !contextLost && <LoadingScene />}
  </SceneBoundary>
}
