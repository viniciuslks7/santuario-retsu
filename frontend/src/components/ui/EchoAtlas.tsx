import { useEffect, useRef } from 'react'
import { ECHOES } from '../../data/echoes'
import { WORLD_LOCATIONS } from '../../data/world'
import { duneHeight } from '../../lib/dunes'
import { useEchoes } from '../../store/useEchoes'
import { useObservatory } from '../../store/useObservatory'
import { useShrineStore, type LandmarkId } from '../../store/useShrineStore'
import './echo-atlas.css'

const pins = {
  gate: { x: 0, z: 22, label: 'Portões', symbol: '門' },
  archive: { x: -29, z: -19, label: 'Arquivo', symbol: '書' },
  oasis: { x: 30, z: 9, label: 'Jardins', symbol: '水' },
} satisfies Record<LandmarkId, { x: number; z: number; label: string; symbol: string }>

// Trace the same height field as the 3D dunes. Each level is one SVG path.
function contour(level: number) {
  const segments: string[] = []
  for (let z = -38; z < 38; z += 2) {
    for (let x = -52; x < 52; x += 2) {
      const corners = [[x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2]]
      const heights = corners.map(([px, pz]) => duneHeight(px, pz))
      const crossings: string[] = []
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4
        if ((heights[i] < level) === (heights[next] < level)) continue
        const t = (level - heights[i]) / (heights[next] - heights[i])
        const coord = corners[i].map((v, axis) => (v + (corners[next][axis] - v) * t).toFixed(2))
        crossings.push(coord.join(' '))
      }
      for (let i = 1; i < crossings.length; i += 2) segments.push('M' + crossings[i - 1] + 'L' + crossings[i])
    }
  }
  return segments.join('')
}
const contours = [-2.8, -2.2, -1.6, -1, -.55, -.18, .18, .55, 1, 1.6, 2.2, 2.8].map(contour)

export function EchoAtlas({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const solved = useEchoes((s) => s.solved)
  const active = useShrineStore((s) => s.activeLandmark)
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
    <div className="atlas-layout">
      <div className="atlas-terrain">
        <svg viewBox="-52 -38 104 76" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="atlas-grid" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#8fa59d" strokeWidth=".09" opacity=".35"/></pattern></defs>
          <rect x="-52" y="-38" width="104" height="76" fill="url(#atlas-grid)" />
          <g fill="none" stroke="#a5ba94" strokeWidth=".17" opacity=".57">{contours.map((d, i) => <path key={i} d={d}/>)}</g>
          <g fill="none" stroke="#dfc28a"><circle r="12.7" strokeWidth=".17"/><circle r="11.7" strokeWidth=".3" strokeDasharray=".18 1.2" /><circle r="2.5" strokeWidth=".3" /></g>
          <path d="M0 22 Q-17 19 -19 6 T-29 -19 Q-8 -27 13 -9 T30 9" fill="none" stroke="#f7daa7" strokeWidth=".4" strokeDasharray="1.3 1.1" />
        </svg>
        <span className="atlas-north" aria-hidden="true">N<i/></span>
        <span className="atlas-shrine">Santuário</span>
        <button className="atlas-pin atlas-sky-pin" aria-label="Abrir observatório no mapa" onClick={() => { onClose(); useObservatory.getState().open() }}>
          <b aria-hidden="true">✦</b><span>Observatório</span>
        </button>
        {WORLD_LOCATIONS.map(({ id, name }) => <button key={id} className="atlas-pin" data-solved={solved.includes(id)} style={{ left: (pins[id].x + 52) / 104 * 100 + '%', top: (pins[id].z + 38) / 76 * 100 + '%' }} aria-label={'Viajar para ' + name} onClick={() => travel(id)}>
          <b aria-hidden="true">{pins[id].symbol}</b><span>{pins[id].label}</span>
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
