import { useEffect, useRef } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER, type ConstellationId } from '../../data/constellations'
import { ALIGNED_CHARTS, INSCRIPTION_DUST, INSCRIPTION_HEIGHT, INSCRIPTION_WIDTH } from '../../data/lyana'
import { useObservatory } from '../../store/useObservatory'
import { StarKeepsake } from './StarKeepsake'
import { useExpedition } from '../../store/useExpedition'
import { chamberRequirements, useInvestigations } from '../../store/useInvestigations'

export function LyanaInscription({ completed, backToChart }: {
  completed: readonly ConstellationId[]
  backToChart: () => void
}) {
  const sceneReady = useObservatory((s) => s.sceneReady)
  const answers = useExpedition((s) => s.answers)
  const pieces = useInvestigations((s) => s.solved)
  const finished = completed.length === CONSTELLATION_ORDER.length
  const passage = chamberRequirements(pieces, answers, completed.length)
  const chamberOpen = passage.parts === 0 && passage.stars === 0 && !passage.chosen
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])

  return <section className="star-alignment" aria-labelledby="inscription-title">
    <header className="star-alignment-heading">
      <div>
        <h3 id="inscription-title" tabIndex={-1} ref={heading}>{finished ? 'LYANA' : 'Sobreposição das cartas'}</h3>
        <p>{finished
          ? 'Os nove traçados sobrepostos guardavam o nome de uma mulher.'
          : 'Cada constelação registrada deixa um traço na mesma placa.'}</p>
      </div>
      <button type="button" onClick={backToChart}>Voltar aos traçados</button>
    </header>
    <figure className="lyana-figure">
      <svg viewBox={'0 0 ' + INSCRIPTION_WIDTH + ' ' + INSCRIPTION_HEIGHT} role="img"
        aria-label={finished ? 'O nome LYANA desenhado por nove traços de estrelas' : 'Placa com ' + completed.length + ' fragmentos estelares revelados'}>
        <rect x="4" y="5" width={INSCRIPTION_WIDTH - 8} height={INSCRIPTION_HEIGHT - 10} rx="1" className="lyana-frame" />
        <path d="M6 64H430M218 6V122M6 25H430M6 102H430" className="lyana-ruling" />
        <g className="lyana-dust">{INSCRIPTION_DUST.map(({ x, y, radius }, index) => <circle key={index} cx={x} cy={y} r={radius} />)}</g>
        {ALIGNED_CHARTS.filter(({ chart }) => completed.includes(chart)).map(({ chart, vertices }, index) => {
          const pattern = CONSTELLATIONS[chart]
          return <g key={chart} className="lyana-fragment" style={{ color: pattern.color, animationDelay: index * .075 + 's' }}>
            <title>{pattern.name + ' · ' + vertices.map(({ index }) => pattern.stars[index].name).join(', ')}</title>
            <polyline data-lyana-fragment={chart} points={vertices.map(({ x, y }) => x + ',' + y).join(' ')} />
            {vertices.map(({ index, x, y, marked }) => <circle key={index} cx={x} cy={y} r={marked ? 1.95 : 1.25}>
              <title>{pattern.stars[index].name}</title>
            </circle>)}
          </g>
        })}
      </svg>
      <figcaption>{completed.length} de {CONSTELLATION_ORDER.length} traços na placa</figcaption>
    </figure>
    {finished && <div className="star-coda">
      <p>Lia aproxima as nove cartas da luz. Algumas estrelas parecem mudar de lugar quando passam pela lente. Onde duas luzes se tocam, a emenda desaparece.</p>
      <p>“Que fique aqui, onde quem vier depois possa encontrar”, ela escreve no verso. Antes de descer, cobre a lente com a toalha que Tsumugi lhe emprestou.</p>
      <div className="star-coda-actions">
        {sceneReady && <button type="button" className="star-sky-action" onClick={() => useObservatory.getState().viewInscription()}>Ver LYANA no céu 3D</button>}
        <StarKeepsake />
        {chamberOpen && <button type="button" className="star-sky-action" onClick={() => {
          if (!useInvestigations.getState().open('chamber')) return
          useObservatory.getState().close()
          useExpedition.getState().start()
          useExpedition.getState().visitObservatory(false)
        }}>Ir à Câmara da Cartógrafa</button>}
      </div>
      {!chamberOpen && pieces.length > 0 && <p>A Câmara da Cartógrafa abre com as três peças investigadas e a lembrança de Chosen.</p>}
    </div>}
  </section>
}
