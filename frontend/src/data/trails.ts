import type { EncounterId, ExpeditionRegionId } from './expedition'

export type TrailStop = ExpeditionRegionId | 'observatory'
export type TrailDestination = { kind: 'meet'; id: EncounterId } | { kind: 'observatory' }
export type TrailPoint = readonly [x: number, z: number]

const stops: readonly TrailStop[] = ['gate', 'oasis', 'dune', 'observatory', 'archive']

export const TRAIL_MARKS: Record<TrailStop, { title: string; note: string; position: TrailPoint; lookAt: TrailPoint }> = {
  gate: {
    title: 'A altura do degrau',
    note: 'A última pedra antes dos portões tem uma saliência que cabe sob o calcanhar. Iwao inspeciona a margem do degrau abaixo da marca que fez para as botas dele.',
    position: [2, 30.5], lookAt: [0, 22],
  },
  oasis: {
    title: 'O pires virado',
    note: 'Dois círculos de louça ficam sobre uma rocha. A louça menor tem o fundo para cima, pronta para virar com a primeira gota de chuva.',
    position: [22, 16.8], lookAt: [30, 9],
  },
  dune: {
    title: 'O caminho no avesso',
    note: 'Sob uma placa de partida, alguém rabiscou duas pegadas voltadas para casa. Nas noites com vento forte, o risco do regresso é o único que a areia deixa à vista.',
    position: [20.8, -10.2], lookAt: [26, -17],
  },
  observatory: {
    title: 'A caixa do vidro',
    note: 'A embalagem da lente guarda um trecho de tecido com marcas de fuligem. As pessoas que subiam para ver o céu limpavam o vidro com a ponta do que sobrava da bandeira.',
    position: [1.2, -16.4], lookAt: [-3, -21],
  },
  archive: {
    title: 'A lombada na pedra',
    note: 'Uma pedra achatada segura o papel quando o vento atravessa as estantes. Alguém arredondou a borda para ela nunca marcar a página.',
    position: [-20.2, -12.4], lookAt: [-29, -19],
  },
}

// Intermediary points keep both directions outside the shrine's pedestals,
// awnings and waterways. Each set leads to the next stop clockwise.
const bends: Record<TrailStop, readonly TrailPoint[]> = {
  gate: [[9, 29.8], [15.7, 25.6]],
  oasis: [[21, 9], [22.3, 2.5], [23, -4.8]],
  dune: [[16.2, -13.8], [10.7, -16.5], [6, -17.6]],
  observatory: [[-5, -14.2], [-11, -14.8], [-16.6, -14.5]],
  archive: [[-18.8, -4.5], [-17.8, 5.2], [-16.5, 14], [-12.5, 23.7], [-6.7, 28.6]],
}

function around(from: TrailStop, to: TrailStop, direction: 1 | -1) {
  const points: TrailPoint[] = [TRAIL_MARKS[from].position]
  const destination = stops.indexOf(to)
  let cursor = stops.indexOf(from)
  while (cursor !== destination) {
    const next = (cursor + direction + stops.length) % stops.length
    if (direction === 1) points.push(...bends[stops[cursor]])
    else points.push(...bends[stops[next]].slice().reverse())
    points.push(TRAIL_MARKS[stops[next]].position)
    cursor = next
  }
  return points
}

function distance(points: readonly TrailPoint[]) {
  return points.reduce((sum, [x, z], index) => {
    if (index === 0) return sum
    const [prevX, prevZ] = points[index - 1]
    return sum + Math.hypot(x - prevX, z - prevZ)
  }, 0)
}

export function trailRoute(from: TrailStop, to: TrailStop) {
  const clockwise = around(from, to, 1)
  const counterclockwise = around(from, to, -1)
  return distance(clockwise) <= distance(counterclockwise) ? clockwise : counterclockwise
}
