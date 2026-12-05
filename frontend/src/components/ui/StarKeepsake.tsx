import { useMemo } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER } from '../../data/constellations'
import { ALIGNED_CHARTS, INSCRIPTION_DUST, INSCRIPTION_HEIGHT, INSCRIPTION_WIDTH } from '../../data/lyana'

const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function makePlate() {
  const panels = CONSTELLATION_ORDER.map((id, index) => {
    const { stars, color, name } = CONSTELLATIONS[id]
    const points = stars.map(({ x, y }) => [x * 1.95 + 32, y * 1.66 + 7])
    const dots = points.map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="5" fill="${color}" opacity=".18"/><circle cx="${x}" cy="${y}" r="2" fill="#fff6db"/>`,
    ).join('')
    const left = 60 + (index % 3) * 268
    const top = 177 + Math.floor(index / 3) * 220
    return `<g transform="translate(${left} ${top})">
      <ellipse cx="130" cy="90" rx="107" ry="82" fill="none" stroke="#627880"/>
      <ellipse cx="130" cy="90" rx="102" ry="78" fill="none" stroke="#53656a" stroke-dasharray="1 5"/>
      <path d="M23 90H237 M130 7V172" fill="none" stroke="#64757a" opacity=".64" stroke-dasharray="2 5"/>
      <polyline data-chart="${id}" points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6"/>
      ${dots}<text x="130" y="198" text-anchor="middle" fill="#f5e2bc" font-size="21">${escapeXml(name)}</text>
    </g>`
  }).join('')
  const inscription = ALIGNED_CHARTS.map(({ chart, vertices }) => `<g>
    <title>${escapeXml(CONSTELLATIONS[chart].name)}</title>
    <polyline data-lyana-fragment="${chart}" points="${vertices.map(({ x, y }) => x + ',' + y).join(' ')}" fill="none" stroke="${CONSTELLATIONS[chart].color}" stroke-width="1.4"/>
    ${vertices.map(({ index, x, y, marked }) => `<circle cx="${x}" cy="${y}" r="${marked ? 1.95 : 1.25}" fill="#fff5d6"><title>${escapeXml(CONSTELLATIONS[chart].stars[index].name)}</title></circle>`).join('')}
  </g>`).join('')
  const skyDust = INSCRIPTION_DUST.map(({ x, y, radius }) => `<circle cx="${x}" cy="${y}" r="${radius}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="916" height="1156" viewBox="0 0 916 1156" role="img" aria-labelledby="title desc">
    <title id="title">Carta celeste do Clã Retsu</title><desc id="desc">Nove constelações e seus traços alinhados em cinco letras: LYANA.</desc>
    <defs><radialGradient id="sky"><stop stop-color="#25404a"/><stop offset="1" stop-color="#101d29"/></radialGradient></defs>
    <rect width="916" height="1156" fill="url(#sky)"/>
    <rect x="22" y="22" width="872" height="1112" fill="none" stroke="#ad966d"/>
    <rect x="29" y="29" width="858" height="1098" fill="none" stroke="#ad966d" opacity=".37"/>
    <path d="M81 151H835M81 839H835" stroke="#a38e65" opacity=".76"/>
    <g text-anchor="middle"><text x="458" y="77" font-family="sans-serif" letter-spacing="4" font-size="13" fill="#d2bc91">OBSERVATÓRIO DO CLÃ RETSU</text>
    <text x="458" y="126" font-family="Georgia,serif" font-size="43" fill="#f7e8c9">Carta celeste do deserto</text></g>
    <g font-family="Georgia,serif">${panels}</g>
    <text x="458" y="879" text-anchor="middle" font-family="Georgia,serif" font-size="21" fill="#f5e2bc">A inscrição das nove constelações</text>
    <svg x="110" y="895" width="696" height="196" viewBox="0 0 ${INSCRIPTION_WIDTH} ${INSCRIPTION_HEIGHT}" aria-label="LYANA">
      <rect x="2" y="4" width="${INSCRIPTION_WIDTH - 4}" height="${INSCRIPTION_HEIGHT - 8}" fill="#101e2d" stroke="#95845e" stroke-width=".45"/>
      <path d="M3 25H433M3 72H433M3 102H433" stroke="#72838b" opacity=".5" stroke-width=".3" stroke-dasharray="1 2"/>
      <g fill="#d8dfd3" opacity=".4">${skyDust}</g>
      ${inscription}
    </svg>
    <text x="458" y="1109" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#b9c4bc">O Santuário do Deserto</text>
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function StarKeepsake() {
  const href = useMemo(() => makePlate(), [])
  return <a className="star-keepsake" download="carta-celeste-retsu.svg" href={href}>Baixar carta celeste</a>
}
