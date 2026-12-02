import { useMemo } from 'react'
import { CONSTELLATIONS, CONSTELLATION_ORDER } from '../../data/constellations'

const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function makePlate() {
  const panels = CONSTELLATION_ORDER.map((id, index) => {
    const { stars, color, name, source } = CONSTELLATIONS[id]
    const points = stars.map(({ x, y }) => [x * 2.8 + 24, y * 2.38 + 30])
    const dots = points.map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="7" fill="${color}" opacity=".18"/><circle cx="${x}" cy="${y}" r="2.8" fill="#fff6db"/>`,
    ).join('')
    return `<g transform="translate(${60 + index * 365} 215)">
      <circle cx="160" cy="145" r="143" fill="none" stroke="#627880"/>
      <circle cx="160" cy="145" r="139" fill="none" stroke="#53656a" stroke-dasharray="1 7"/>
      <path d="M17 145H303 M160 2V288" fill="none" stroke="#394b50" stroke-dasharray="3 6"/>
      <polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>
      ${dots}<text x="160" y="338" text-anchor="middle" fill="#f5e2bc" font-size="26">${escapeXml(name)}</text>
      <text x="160" y="370" text-anchor="middle" fill="#b6c6c4" font-size="16">${escapeXml(source)}</text>
    </g>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="700" viewBox="0 0 1170 700" role="img" aria-labelledby="title desc">
    <title id="title">Carta celeste do Clã Retsu</title><desc id="desc">Os traçados da Garça da Vigília, do Cântaro da Chuva e do Tear das Horas.</desc>
    <defs><radialGradient id="sky"><stop stop-color="#233d45"/><stop offset="1" stop-color="#0c1a26"/></radialGradient></defs>
    <rect width="1170" height="700" fill="url(#sky)"/><rect x="23" y="23" width="1124" height="654" fill="none" stroke="#ad966d"/>
    <g text-anchor="middle"><text x="585" y="84" font-family="sans-serif" letter-spacing="5" font-size="15" fill="#d2bc91">OBSERVATÓRIO DO CLÃ RETSU</text>
    <text x="585" y="151" font-family="Georgia,serif" font-size="54" fill="#f7e8c9">Carta celeste do deserto</text></g>
    <g font-family="Georgia,serif">${panels}</g>
    <path d="M76 619H1094" stroke="#7a7769"/><text x="585" y="653" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#b9c4bc">O Santuário do Deserto · Arquivo das três constelações</text>
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function StarKeepsake() {
  const href = useMemo(() => makePlate(), [])
  return <a className="star-keepsake" download="carta-celeste-retsu.svg" href={href}>Baixar carta celeste</a>
}
