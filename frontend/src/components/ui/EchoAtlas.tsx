import { WalkChart } from './WalkChart'
import { useFreeWalk } from '../../store/useFreeWalk'
import { AtlasMarks } from './AtlasMarks'
import { useEffect, useRef, useState } from 'react'
import { ECHOES } from '../../data/echoes'
import { WORLD_LOCATIONS } from '../../data/world'
import { useEchoes } from '../../store/useEchoes'
import { useObservatory } from '../../store/useObservatory'
import { useShrineStore, type LandmarkId } from '../../store/useShrineStore'
import { observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { MAP_POSITIONS, mapPosition } from '../../lib/mapPosition'
import { TerrainMap } from './TerrainMap'
import './echo-atlas.css'

const pins = {
  gate: { label: 'Portões', symbol: '門' },
  archive: { label: 'Arquivo', symbol: '書' },
  oasis: { label: 'Jardins', symbol: '水' },
} satisfies Record<LandmarkId, { label: string; symbol: string }>

export function EchoAtlas({ onClose }: { onClose: () => void }) {
  const [choosing, setChoosing] = useState(false)
  const ready = useObservatory((s) => s.sceneReady)
  const freeUnlocked = useExpedition((s) => s.answers.chosen !== undefined)
  const dialog = useRef<HTMLDialogElement>(null)
  const solved = useEchoes((s) => s.solved)
  const active = useShrineStore((s) => s.activeLandmark)
  const skyOpen = useExpedition((s) => observatoryUnlocked(s.answers))
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const travel = (id: LandmarkId) => {
    onClose()
    useShrineStore.getState().visitLandmark(id)
  }
  return <dialog ref={dialog} className="echo-atlas" aria-labelledby="atlas-title" onCancel={onClose}>
    <div className="atlas-header">
      <div><h2 id="atlas-title">Mapa dos ecos</h2><p>Escolha um lugar para seguir os passos de Lia.</p></div>
      <button className="atlas-close" onClick={onClose} aria-label="Fechar mapa">×</button>
    </div>
    {choosing && <WalkChart onClose={() => setChoosing(false)} onPick={() => { onClose(); useFreeWalk.getState().start() }} />}
    <div className="atlas-key"><span><AtlasMarks main={false} optional /> Eco por descobrir</span>{ready && freeUnlocked && <button className="echo-walk-picker" onClick={() => setChoosing(true)}>Marcar e caminhar</button>}</div>
    <div className="atlas-layout">
      <div className="atlas-terrain">
        <TerrainMap />
        <span className="atlas-north" aria-hidden="true">N<i/></span>
        <span className="atlas-shrine">Santuário</span>
        {skyOpen && <button className="atlas-pin atlas-sky-pin" style={mapPosition(MAP_POSITIONS.observatory)} aria-label="Abrir observatório no mapa" onClick={() => { onClose(); useObservatory.getState().open() }}>
          <b aria-hidden="true">✦</b><span>Observatório</span>
        </button>}
        {WORLD_LOCATIONS.map(({ id, name }) => <button key={id} className="atlas-pin" data-solved={solved.includes(id)} style={mapPosition(MAP_POSITIONS[id])} aria-label={'Viajar para ' + name} aria-description={solved.includes(id) ? 'Eco recuperado' : 'Eco por descobrir'} onClick={() => travel(id)}>
          <b aria-hidden="true">{pins[id].symbol}</b><span>{pins[id].label}</span><AtlasMarks main={false} optional={!solved.includes(id)} />
        </button>)}
      </div>
      <div className="atlas-log">
        <div><h3>O caminho das sementes</h3><p>Lia chegou com um cantil vazio. Da guarita ao jardim, três testemunhas guardaram partes diferentes da sua travessia.</p></div>
        <ol>{WORLD_LOCATIONS.map(({ id }) => <li key={id}>
          <button onClick={() => travel(id)}><span className="atlas-marker" aria-hidden="true">{solved.includes(id) ? '◆' : '◇'}</span><span>{ECHOES[id].title}<small>{pins[id].label}{active === id ? ' · Você está aqui' : ''}{solved.includes(id) ? ' · Recuperado' : ''}</small></span></button>
        </li>)}</ol>
        <p className="atlas-count">{solved.length} de 3 ecos recuperados</p>
      </div>
    </div>
  </dialog>
}
