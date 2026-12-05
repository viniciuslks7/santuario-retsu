import { useEffect, useId, useRef, useState } from 'react'
import { CONSTELLATION_ORDER } from '../../data/constellations'
import { ENCOUNTERS, ENCOUNTER_IDS, type EncounterId } from '../../data/expedition'
import { INVESTIGATION_IDS, INVESTIGATIONS, isVerdict } from '../../data/investigations'
import { createExpeditionSave, currentExpeditionSlot, listExpeditionSaves, openExpeditionSave, progressKey } from '../../lib/expeditionSaves'
import './expedition-saves.css'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })
type Save = ReturnType<typeof listExpeditionSaves>[number]

function readProgress(base: string, slot: string): unknown {
  try { return JSON.parse(localStorage.getItem(progressKey(base, slot)) ?? 'null') } catch { return null }
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function hasAnswer(answers: ReturnType<typeof record>, id: EncounterId) {
  const answer = answers?.[id]
  return typeof answer === 'number' && Number.isInteger(answer) && Boolean(ENCOUNTERS[id].choices[answer])
}

function summarize(slot: string) {
  const game = record(readProgress('retsu-gamebook-v1', slot))
  const answers = record(game?.answers)
  const memories = ENCOUNTER_IDS.filter((id) => id !== 'chosen' && hasAnswer(answers, id)).length
  const active = ENCOUNTER_IDS.find((id) => id === game?.active)

  const investigation = record(readProgress('retsu-investigations-v1', slot))
  const settings = record(investigation?.values)
  const solved = investigation?.solved
  const pieces = Array.isArray(solved) ? INVESTIGATION_IDS.filter((id) => {
    const position = settings?.[id]
    const target = INVESTIGATIONS[id].target
    return solved.includes(id) && Array.isArray(position) && position.length === target.length &&
      target.every((value, index) => position[index] === value)
  }).length : 0

  const charts = readProgress('retsu-observatory-v1', slot)
  const stars = Array.isArray(charts) ? CONSTELLATION_ORDER.filter((id) => charts.includes(id)).length : 0
  const finished = isVerdict(investigation?.verdict) && pieces === INVESTIGATION_IDS.length &&
    stars === CONSTELLATION_ORDER.length && hasAnswer(answers, 'chosen')
  return { memories, pieces, stars, finished, active }
}

function SaveVolume({ save, busy, onOpen }: {
  save: Save
  busy: boolean
  onOpen: (id: string) => void
}) {
  const progress = summarize(save.id)
  const current = save.id === currentExpeditionSlot
  const date = save.createdAt === null ? null : new Date(save.createdAt)
  const status = progress.finished ? 'Desfecho registrado' : progress.active ? ENCOUNTERS[progress.active].name : 'Chegada aos Portões'

  return <li className="save-volume" data-save-id={save.id} aria-current={current ? 'true' : undefined}
    data-cover={progress.finished ? 'complete' : progress.memories > 0 ? 'travelled' : 'new'}>
    <div className="save-book" aria-hidden="true"><span>烈</span></div>
    <div className="save-volume-copy">
      <div className="save-volume-heading">
        <h3>{save.label}</h3>
        {date && <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>}
      </div>
      <p className="save-volume-state">{status}</p>
      <ul className="save-counts" aria-label="Progresso">
        <li>{progress.memories} de 9 lembranças</li>
        <li>{progress.pieces} de 3 peças</li>
        <li>{progress.stars} de 9 cartas</li>
      </ul>
    </div>
    {current ? <span className="save-current">Aberta</span> :
      <button className="save-open" disabled={busy} aria-label={'Continuar ' + save.label} onClick={() => onOpen(save.id)}>Continuar <span aria-hidden="true">↗</span></button>}
  </li>
}

export function ExpeditionSaves({ onClose }: { onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [volumes, setVolumes] = useState(listExpeditionSaves)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const titleId = useId()

  useEffect(() => {
    const element = modal.current
    if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement
    element?.showModal()
    const refresh = () => setVolumes(listExpeditionSaves())
    window.addEventListener('storage', refresh)
    return () => {
      element?.close()
      window.removeEventListener('storage', refresh)
    }
  }, [])

  function close() {
    modal.current?.close()
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
    onClose()
  }

  function open(id?: string) {
    setError('')
    const result = id ? openExpeditionSave(id) : createExpeditionSave()
    if (result === 'opening') setBusy(true)
    else if (result === 'current') close()
    else {
      setVolumes(listExpeditionSaves())
      setError(result === 'missing'
        ? 'Essa partida não está disponível nesta estante.'
        : 'O navegador recusou a gravação da estante. Você pode voltar à travessia ou tentar de novo.')
    }
  }

  return <dialog className="expedition-saves" ref={modal} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); close() }}
    onClick={(event) => { if (event.target === event.currentTarget) close() }}>
    <div className="save-shelf" aria-busy={busy}>
      <header className="save-shelf-header">
        <div><h2 id={titleId}>Estante de travessias</h2><p>Partidas guardadas neste navegador.</p></div>
        <button className="save-close" aria-label="Fechar estante" onClick={close}>×</button>
      </header>
      <ul className="save-volumes" aria-label="Partidas guardadas">
        {volumes.map((save) => <SaveVolume key={save.id} save={save} busy={busy} onOpen={open} />)}
      </ul>
      <footer className="save-shelf-footer">
        {error && <p className="save-error" role="alert">{error}</p>}
        <p>Experimente outro caminho em uma nova partida.</p>
        <button className="save-new" disabled={busy} onClick={() => open()}>
          {busy ? 'Abrindo travessia…' : 'Nova travessia'} <span aria-hidden="true">↗</span>
        </button>
      </footer>
    </div>
  </dialog>
}
