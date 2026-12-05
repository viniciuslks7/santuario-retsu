import { useEffect, useRef, useState } from 'react'
import { ENCOUNTERS, EXPEDITION_REGIONS, type EncounterId } from '../../data/expedition'
import { siblings } from '../../data/catalog'
import { assetUrl } from '../../lib/assetUrl'
import { isSoundEnabled, setSoundEnabled } from '../../lib/audioContext'
import { setWindEnabled } from '../../lib/windAudio'
import { playStarNote } from '../../lib/starNotes'
import type { ConstellationId } from '../../store/useObservatory'
import { useObservatory } from '../../store/useObservatory'
import { discoveryCount, nextEncounter, observatoryUnlocked, useExpedition } from '../../store/useExpedition'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useShrineStore } from '../../store/useShrineStore'
import { ExpeditionMap } from './ExpeditionMap'

const character = Object.fromEntries(siblings.map((sibling) => [sibling.id, sibling]))

function Portrait({ id, studying }: { id: EncounterId; studying: boolean }) {
  const info = character[id]
  return <figure className="quest-portrait" data-studying={studying}>
    <img src={assetUrl('portraits/' + id + '.webp')} alt={'Retrato de ' + info.name} fetchPriority="high" />
    <figcaption>{info.weapon.name}<span>{info.weapon.type}</span></figcaption>
  </figure>
}

export function Gamebook({ skyDestination, onJournal }: { skyDestination?: ConstellationId; onJournal: () => void }) {
  const { started, active, answers, studying, overlook, start, meet, answer, study, turnWeapon, enterFree, visitObservatory } = useExpedition()
  const { reducedMotion, setReducedMotion, quality, setQuality } = useExperienceSettings()
  const [map, setMap] = useState(false)
  const [sound, setSound] = useState(isSoundEnabled)
  const [settings, setSettings] = useState(false)
  const sceneReady = useObservatory((s) => s.sceneReady)
  const count = discoveryCount(answers)
  const skyOpen = observatoryUnlocked(answers)
  const display = started && active ? active : null
  const entry = display && ENCOUNTERS[display]
  const answerIndex = display ? answers[display] : undefined
  const response = entry && answerIndex !== undefined ? entry.choices[answerIndex] : null
  const next = display && answerIndex !== undefined ? nextEncounter(display, answerIndex, answers) : undefined
  const finale = display === 'chosen' && Boolean(response)
  const setting = finale && answerIndex === 1 ? 'gate' : entry && entry.region
  const region = EXPEDITION_REGIONS.find(({ id }) => id === setting)
  const sceneTitle = useRef<HTMLHeadingElement>(null)
  const platformTitle = useRef<HTMLHeadingElement>(null)
  const speech = useRef<HTMLParagraphElement>(null)
  const mostRecentChoice = useRef(false)
  const script = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (overlook) platformTitle.current?.focus({ preventScroll: true })
    else if (display) sceneTitle.current?.focus({ preventScroll: true })
    if (script.current) script.current.scrollTop = 0
  }, [display, overlook])

  useEffect(() => {
    if (mostRecentChoice.current && response) {
      speech.current?.focus({ preventScroll: true })
      if (script.current) script.current.scrollTop = 0
      mostRecentChoice.current = false
    }
  }, [response])

  function travel(id: EncounterId) {
    setMap(false)
    meet(id)
    if (id === display) sceneTitle.current?.focus()
  }

  function openSky() {
    if (!skyOpen) return
    setMap(false)
    study(false)
    useObservatory.getState().open(skyDestination)
  }

  function headToSky() {
    setMap(false)
    visitObservatory(true)
  }

  function pick(index: number) {
    mostRecentChoice.current = true
    answer(index)
    playStarNote('heron', index + 2)
  }

  function toggleSound() {
    setSound(!sound)
    setSoundEnabled(!sound)
    setWindEnabled(!sound)
  }

  return <section className="quest" aria-label="Aventura do Clã Retsu" data-chapter={display || 'welcome'} data-region={region?.id}
    onKeyDown={(event) => {
      if (response || !entry || map || overlook || !(event.target instanceof HTMLElement) ||
          !event.target.closest('.quest-scroll') || event.ctrlKey || event.metaKey || event.altKey) return
      const index = event.key.toLowerCase().charCodeAt(0) - 97
      if (event.key.length === 1 && entry.choices[index]) pick(index)
    }}>
    <header className="quest-bar">
      <span className="quest-mark" aria-hidden="true">烈</span>
      <div className="quest-location">{overlook ? 'Observatório' : region?.name ?? 'Clã Retsu'}{display && <span>{count} de 9 lembranças</span>}</div>
      <div className="quest-controls">
        {display && <button onClick={() => setMap(true)} aria-haspopup="dialog">Mapa</button>}
        <button onClick={() => setSettings(!settings)} aria-expanded={settings}>Opções</button>
      </div>
    </header>
    {settings && <div className="quest-settings" aria-label="Opções da aventura">
      <label><input type="checkbox" checked={sound} onChange={toggleSound} /> Som</label>
      <label><input type="checkbox" checked={!reducedMotion} onChange={(event) => setReducedMotion(!event.target.checked)} /> Animações</label>
      <label htmlFor="quest-quality">Qualidade 3D</label>
      <select id="quest-quality" value={quality} onChange={(event) => setQuality(event.target.value === 'cinematic' ? 'cinematic' : 'balanced')}>
        <option value="balanced">Leve</option><option value="cinematic">Cinematográfica</option>
      </select>
    </div>}
    {overlook ? <section className="quest-opening quest-platform">
      <h1 ref={platformTitle} tabIndex={-1}>Observatório</h1>
      <p>Os anéis de bronze giram ao vento. Na mesa, nove cartas esperam a primeira estrela.</p>
      <button className="quest-primary" onClick={openSky}>Abrir a carta celeste <span aria-hidden="true">↗</span></button>
      <button className="quest-text-action" onClick={() => visitObservatory(false)}>Voltar à travessia</button>
    </section> : !display || !entry ? <section className="quest-opening">
      <p>Uma aventura do Clã Retsu</p>
      <h1>O nome que<br />o céu guardou</h1>
      <p>Você chega ao santuário com um mapa sem assinatura. A sentinela reconhece a letra.</p>
      {skyDestination && !skyOpen && <p className="quest-invitation">A carta deste link está no observatório. Reúna três lembranças para subir até lá.</p>}
      <button className="quest-primary" onClick={start}>
        {count || active ? 'Continuar travessia' : 'Chegar aos portões'} <span aria-hidden="true">↗</span>
      </button>
      {skyDestination && skyOpen && <button className="quest-text-action" onClick={openSky}>Abrir carta celeste</button>}
      {answers.chosen !== undefined && <button className="quest-text-action" onClick={enterFree}>Exploração livre</button>}
    </section> : <div className="quest-stage">
      <div className="quest-vista" key={display}>
        <Portrait id={display} studying={studying} />
        {studying && <div className="quest-weapon-view" role="status">
          <p>{character[display].weapon.name}</p>
          <button onClick={turnWeapon}>Girar arma</button>
          <button onClick={() => study(false)}>Voltar ao encontro</button>
        </div>}
        {skyOpen && !studying && <button className="quest-sky-entry" onClick={headToSky}>✦ <span>Observatório</span></button>}
      </div>
      <section className="quest-scroll" aria-labelledby="quest-scene-title">
        <div className="quest-speaker">
          <div>
            <p>{entry.title}</p>
            <h2 id="quest-scene-title" ref={sceneTitle} tabIndex={-1}>{entry.name}</h2>
          </div>
          <span className="quest-seal" aria-hidden="true">烈</span>
        </div>
        <div className="quest-script" ref={script} key={display}>
          <p className="quest-speech" ref={speech} tabIndex={-1}>{response?.reply ?? entry.intro}</p>
          {response && <p className="quest-keepsake"><span aria-hidden="true">◆</span> {response.keepsake}</p>}
          <div className="quest-choices">
            {!response && entry.choices.map((option, index) => <button key={option.label}
              data-answer={index} aria-keyshortcuts={String.fromCharCode(65 + index)} onClick={() => pick(index)}>
              <span aria-hidden="true">{String.fromCharCode(65 + index)}</span>{option.label}
            </button>)}
            {next && <button className="quest-primary" data-next={next} onClick={() => travel(next)}>
              Seguir até {ENCOUNTERS[next].name.split(' ')[0]} <span aria-hidden="true">↗</span>
            </button>}
            {response && sceneReady && !studying && <button onClick={() => study(true)}>Observar {character[display].weapon.name} em 3D</button>}
            {response && !next && !finale && <button onClick={() => setMap(true)}>Escolher outro caminho</button>}
            {finale && <>
              <button onClick={headToSky}>Voltar ao observatório</button>
              <button onClick={() => { useShrineStore.getState().clearSelection(); enterFree() }}>Exploração livre</button>
              <button onClick={onJournal}>Ler as crônicas</button>
            </>}
          </div>
        </div>
      </section>
    </div>}
    {map && <ExpeditionMap onClose={() => setMap(false)} onMeet={travel} onSky={headToSky} />}
  </section>
}
