import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Hud } from './components/ui/Hud'
import { LoreOverlay } from './components/ui/LoreOverlay'
import { ClanOverlay } from './components/ui/ClanOverlay'
import { LocationOverlay } from './components/ui/LocationOverlay'
import { Journal } from './components/ui/Journal'
import { EchoJournal } from './components/ui/EchoJournal'
import { fetchSiblingIndex } from './lib/api'
import { openSharedDestination, sharedSky } from './lib/openSharedDestination'
import { startTheme, stopTheme } from './lib/themeMusic'
import { isSoundEnabled } from './lib/audioContext'
import { useExperienceSettings } from './store/useExperienceSettings'
import { useShrineStore } from './store/useShrineStore'
import { useEchoes } from './store/useEchoes'
import { useObservatory } from './store/useObservatory'
import { SkyView } from './components/ui/SkyView'
import { useExpedition } from './store/useExpedition'
import './components/ui/gamebook.css'

const SceneStage = lazy(() => import('./components/scene/SceneStage'))
const Gamebook = lazy(() => import('./components/ui/Gamebook').then((m) => ({ default: m.Gamebook })))
const StarChart = lazy(() => import('./components/ui/StarChart').then((m) => ({ default: m.StarChart })))
const EchoAtlas = lazy(() => import('./components/ui/EchoAtlas').then((m) => ({ default: m.EchoAtlas })))

function App() {
  const free = useExpedition((s) => s.free)
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const inspecting = useShrineStore((s) => s.currentView === 'inspecting')
  const [journalOpen, setJournalOpen] = useState(false)
  const [atlasOpen, setAtlasOpen] = useState(false)
  const echoOpen = useEchoes((s) => s.active !== null)
  const chartOpen = useObservatory((s) => s.active)
  const viewing = useObservatory((s) => s.viewing)
  const [readingExpanded, setReadingExpanded] = useState(false)
  const openJournal = useCallback(() => setJournalOpen(true), [])
  const openAtlas = useCallback(() => setAtlasOpen(true), [])
  useEffect(openSharedDestination, [])
  useEffect(() => {
    fetchSiblingIndex().then((siblings) => useShrineStore.getState().setSiblingIndex(siblings)).catch((err) => console.warn('Índice indisponível:', err))
  }, [])
  useEffect(() => {
    const unsub = useShrineStore.subscribe((state, prev) => {
      if (state.selectedSibling === prev.selectedSibling) return
      if (state.selectedSibling && isSoundEnabled()) startTheme(state.selectedSibling)
      else stopTheme()
    })
    return () => { unsub(); stopTheme() }
  }, [])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useObservatory.getState().viewing) {
        useObservatory.getState().open()
        return
      }
      if (e.key === 'Escape' && useExpedition.getState().studying && !document.querySelector('dialog[open]')) {
        useExpedition.getState().study(false)
        return
      }
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) useShrineStore.getState().clearSelection()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  return <main className="experience-shell" data-gamebook={!free} data-inspecting={free && inspecting && !viewing} data-reduced={reducedMotion} data-reading-expanded={readingExpanded} data-sky-view={Boolean(viewing)}>
    <div className="scene-viewport" aria-label="Santuário 3D interativo">
      <Suspense fallback={<div className="scene-status scene-loading"><span className="clan-seal">烈</span><h2>Além das dunas, uma história.</h2><p>Preparando sua expedição…</p></div>}>
        <SceneStage onJournal={openJournal} onAtlas={openAtlas} reading={atlasOpen || echoOpen || journalOpen || chartOpen} />
      </Suspense>
    </div>
    {free ? <>
      <div className="scene-shade" />
      <Hud onJournal={openJournal} onAtlas={openAtlas} />
      {inspecting && <button className="reader-toggle" aria-pressed={readingExpanded} onClick={() => setReadingExpanded(!readingExpanded)}>{readingExpanded ? 'Ver cena 3D ↗' : 'Ampliar leitura ↗'}</button>}
      <LoreOverlay onJournal={openJournal} />
      <ClanOverlay onJournal={openJournal} />
      <LocationOverlay onJournal={openJournal} />
      <button className="quest-return" onClick={() => {
        useShrineStore.getState().clearSelection()
        useExpedition.getState().returnToStory()
      }}>Voltar à travessia</button>
    </> : <Suspense fallback={null}><Gamebook onJournal={openJournal} skyDestination={sharedSky} /></Suspense>}
    <Journal open={journalOpen} onClose={() => setJournalOpen(false)} />
    {atlasOpen && <Suspense fallback={null}><EchoAtlas onClose={() => setAtlasOpen(false)} /></Suspense>}
    <EchoJournal />
    {chartOpen && <Suspense fallback={null}><StarChart /></Suspense>}
    {viewing && <SkyView id={viewing} />}
  </main>
}
export default App
