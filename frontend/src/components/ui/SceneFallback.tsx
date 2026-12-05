import { Component, type ReactNode } from 'react'
import { ENCOUNTERS } from '../../data/expedition'
import { assetUrl } from '../../lib/assetUrl'
import { observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { useInvestigations } from '../../store/useInvestigations'
import { liaStage, useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useObservatory } from '../../store/useObservatory'
import { useShrineStore } from '../../store/useShrineStore'
import { useFortress } from '../../store/useFortress'
import { FORTRESS_ROOMS } from '../../data/fortress'

export interface ReadingActions {
  onJournal: () => void
  onAtlas: () => void
}

export function SceneLoading({ onJournal, onAtlas, progress }: ReadingActions & { progress?: number }) {
  const gamebook = useExpedition((state) => !state.free)
  return <>
    {gamebook && <SceneFallback onJournal={onJournal} onAtlas={onAtlas} />}
    <div className={gamebook ? 'scene-loading scene-load-hint' : 'scene-status scene-loading'} role="status">
      {!gamebook && <span className="clan-seal" aria-hidden="true">烈</span>}
      <p>Preparando o cenário 3D…</p>
      {progress !== undefined && <div className="loading-track" aria-hidden="true"><span style={{ width: `${Math.max(progress, 5)}%` }} /></div>}
    </div>
  </>
}

export function SceneFallback({ onJournal, onAtlas }: ReadingActions) {
  const gamebook = useExpedition((s) => !s.free)
  const started = useExpedition((s) => s.started)
  const region = useExpedition((s) => {
    if (!s.started) return null
    if (s.overlook) return 'observatory'
    if (!s.active) return null
    return s.active === 'chosen' && s.answers.chosen === 1 ? 'gate' : ENCOUNTERS[s.active].region
  })
  const skyOpen = useExpedition((s) => observatoryUnlocked(s.answers))
  const active = useInvestigations((s) => s.active)
  const solved = useInvestigations((s) => active !== null && active !== 'chamber' && s.solved.includes(active))
  const verdict = useInvestigations((s) => s.verdict)
  const assembled = useInvestigations((s) => s.assembly.length === 3)
  const lia = useLiaEpilogue((s) => s.active ? liaStage(s.stageIndex) : null)
  const fortress = useFortress((s) => s.room)
  const fortressOpened = useFortress((s) => s.opened)
  if (fortress) return <div className="fortress-scene-fallback" aria-hidden="true" style={{
    backgroundImage: 'linear-gradient(180deg, #16202315, #1321236b),url("' +
      assetUrl('stages/biblioteca-' + fortress + (fortressOpened > FORTRESS_ROOMS.indexOf(fortress) ? '-opened' : '') + '.webp') + '")',
  }} />
  if (gamebook) {
    const site = started ? active : null
    const backdrop = lia && started ? 'stages/lia-' + lia + '.webp'
      : site === 'chamber' ? 'chamber' + (verdict ? '-' + verdict : assembled ? '-assembled' : '') + '.webp'
      : site ? 'stages/' + site + (solved ? '-solved' : '') + '.webp'
      : region ? 'stages/region-' + region + '.webp' : 'sanctuary-fallback.webp'
    return <div className="quest-scene-fallback" data-stage={Boolean(site || (lia && started))} data-region={region ?? undefined} aria-hidden="true" style={{
      backgroundImage: 'linear-gradient(#141c2025,#121b2070),url("' + assetUrl(backdrop) + '")',
    }} />
  }
  return <div className="scene-status"><span className="clan-seal" aria-hidden="true">烈</span>
    <h2>O deserto aguarda.</h2><p>Não foi possível iniciar a cena 3D. Você pode seguir a trilha de Lia pelo mapa ou ler as crônicas.</p>
    <button className="explore-button" onClick={onAtlas}>Explorar o mapa dos ecos</button>
    <button className="text-action mt-4" onClick={onJournal}>Ler as crônicas sem 3D</button>
    {skyOpen && <button className="text-action mt-4" onClick={() => useObservatory.getState().open()}>Abrir o observatório</button>}
    <button className="intro-secondary" onClick={() => window.location.reload()}>Tentar o 3D novamente</button>
  </div>
}

export class SceneBoundary extends Component<ReadingActions & { children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() {
    useShrineStore.getState().setAnimating(false)
    useObservatory.getState().setSceneReady(false)
  }
  render() { return this.state.failed ? <SceneFallback onJournal={this.props.onJournal} onAtlas={this.props.onAtlas} /> : this.props.children }
}
