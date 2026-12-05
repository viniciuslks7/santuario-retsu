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
import { useInvestigations } from './store/useInvestigations'
import { useTrail } from './store/useTrail'
import { useLiaEpilogue } from './store/useLiaEpilogue'
import { useScenery } from './store/useScenery'
import { SceneryView } from './components/ui/SceneryView'
import { returnFromFortress, useFreeWalk } from './store/useFreeWalk'
import { useFortress } from './store/useFortress'
import { FortressChapter } from './components/ui/FortressChapter'
import { FreeWalkView } from './components/ui/FreeWalkView'
import { SceneBoundary, SceneFallback, SceneLoading } from './components/ui/SceneFallback'
import { supportsScene } from './lib/webgl'
import './components/ui/gamebook.css'

const SceneStage = lazy(() => import('./components/scene/SceneStage'))
const Gamebook = lazy(() => import('./components/ui/Gamebook').then((m) => ({ default: m.Gamebook })))
const StarChart = lazy(() => import('./components/ui/StarChart').then((m) => ({ default: m.StarChart })))
const EchoAtlas = lazy(() => import('./components/ui/EchoAtlas').then((m) => ({ default: m.EchoAtlas })))

function App() {
  const free = useExpedition((s) => s.free)
  const started = useExpedition((s) => s.started)
  const studying = useExpedition((s) => s.studying)
  const panorama = useScenery((s) => s.active)
  const freeWalk = useFreeWalk((s) => s.active)
  const fortress = useFortress((s) => s.room)
  const field = useInvestigations((s) => s.active)
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const largeText = useExperienceSettings((s) => s.largeText)
  const inspecting = useShrineStore((s) => s.currentView === 'inspecting')
  const [journalOpen, setJournalOpen] = useState(false)
  const [atlasOpen, setAtlasOpen] = useState(false)
  const [storyReading, setStoryReading] = useState(false)
  const echoOpen = useEchoes((s) => s.active !== null)
  const chartOpen = useObservatory((s) => s.active)
  const viewing = useObservatory((s) => s.viewing)
  const tracing = useObservatory((s) => s.tracing)
  const [readingExpanded, setReadingExpanded] = useState(false)
  const [sceneSupported] = useState(supportsScene)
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
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if (useFortress.getState().room) {
        returnFromFortress()
        return
      }
      if (useScenery.getState().active) {
        useScenery.getState().close()
        return
      }
      if (useFreeWalk.getState().active) {
        useFreeWalk.getState().close()
        return
      }
      if (!useExpedition.getState().free && useLiaEpilogue.getState().active) {
        useLiaEpilogue.getState().leave()
        return
      }
      if (useTrail.getState().leg) {
        const trail = useTrail.getState()
        if (trail.inspecting) {
          trail.hideMark()
          document.querySelector<HTMLButtonElement>('.trail-next [aria-expanded]')?.focus({ preventScroll: true })
        } else trail.cancel()
        return
      }
      if (useObservatory.getState().viewing) {
        useObservatory.getState().open()
        return
      }
      if (useObservatory.getState().active) {
        if (useFreeWalk.getState().visit?.kind === 'observatory') useFreeWalk.getState().resume()
        else useObservatory.getState().close()
        return
      }
      if (useFreeWalk.getState().visit) {
        useFreeWalk.getState().resume()
        return
      }
      if (useExpedition.getState().studying) {
        useExpedition.getState().study(false)
        return
      }
      if (!useExpedition.getState().free && useInvestigations.getState().active) {
        useInvestigations.getState().leave()
        return
      }
      useShrineStore.getState().clearSelection()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  return <main className="experience-shell" data-gamebook={!free} data-field-site={started && !free ? field ?? undefined : undefined}
    data-weapon-study={studying && !free && !viewing} data-panorama={panorama} data-free-walk={freeWalk}
    data-inspecting={free && inspecting && !viewing} data-reduced={reducedMotion} data-large-text={largeText}
    data-reading-expanded={readingExpanded} data-sky-view={Boolean(viewing)} data-sky-tracing={tracing}>
    <div className="scene-viewport" aria-label={fortress ? 'Biblioteca do Fim em 3D' : 'Santuário 3D interativo'}>
      {sceneSupported ? <SceneBoundary onJournal={openJournal} onAtlas={openAtlas}>
        <Suspense fallback={<SceneLoading onJournal={openJournal} onAtlas={openAtlas} />}>
          <SceneStage onJournal={openJournal} onAtlas={openAtlas} reading={atlasOpen || echoOpen || journalOpen || chartOpen || storyReading} />
        </Suspense>
      </SceneBoundary> : <SceneFallback onJournal={openJournal} onAtlas={openAtlas} />}
    </div>
    {fortress ? <FortressChapter room={fortress} /> : free ? <>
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
    </> : <Suspense fallback={null}><Gamebook onJournal={openJournal} onReading={setStoryReading} skyDestination={sharedSky}
      obscured={atlasOpen || echoOpen || journalOpen || chartOpen || Boolean(viewing) || panorama || freeWalk} /></Suspense>}
    <Journal open={journalOpen} onClose={() => setJournalOpen(false)} />
    {atlasOpen && <Suspense fallback={null}><EchoAtlas onClose={() => setAtlasOpen(false)} /></Suspense>}
    <EchoJournal />
    {chartOpen && <Suspense fallback={null}><StarChart /></Suspense>}
    {viewing && <SkyView id={viewing} />}
    {panorama && <SceneryView />}
    {freeWalk && <FreeWalkView />}
  </main>
}
export default App
