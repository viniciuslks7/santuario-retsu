import type { ConstellationId } from '../store/useObservatory'

interface ChartStar {
  name: string
  x: number
  y: number
}

interface Constellation {
  name: string
  shortName: string
  color: string
  stars: ChartStar[]
  clue: string
  source: string
  reading: string
  discovery: string
  story: string[]
}

export const CONSTELLATION_ORDER: ConstellationId[] = ['heron', 'vessel', 'loom']

// Percentages of the sky plate, measured from its top left. The observatory
// projects this same sequence onto the sky in the 3D scene.
export const CONSTELLATIONS: Record<ConstellationId, Constellation> = {
  heron: {
    name: 'A Garça da Vigília',
    shortName: 'Garça',
    color: '#f3cc91',
    stars: [
      { name: 'Cauda', x: 16, y: 65 },
      { name: 'Peito', x: 39, y: 60 },
      { name: 'Asa', x: 29, y: 20 },
      { name: 'Ombro', x: 57, y: 47 },
      { name: 'Olho', x: 70, y: 25 },
      { name: 'Bico', x: 86, y: 41 },
    ],
    clue: 'Da cauda ao peito, suba à asa. Desça ao ombro e siga pelo olho até a ponta do bico.',
    source: 'Caderno de Iwao',
    reading: 'Na guarita havia dois modos de anunciar a manhã. O oficial era tocar o sino. O de Iwao era abrir o portão quando o bico da garça tocasse o desfiladeiro.',
    discovery: 'O turno de quem voltava',
    story: [
      'Certa noite o sino rachou com o frio. Iwao abriu o portão cedo assim mesmo. Na areia, uma mulher esperava com a bota do filho na mão. A tira tinha arrebentado na última duna. Ele foi buscar linha enquanto os dois dormiam no banco da guarda.',
      'No livro de ocorrências ficou só o desenho de uma garça. Abaixo, em letra menor, alguém anotou o tamanho do pé do menino.',
    ],
  },
  vessel: {
    name: 'O Cântaro da Chuva',
    shortName: 'Cântaro',
    color: '#9de6df',
    stars: [
      { name: 'Lábio', x: 32, y: 23 },
      { name: 'Colo', x: 34, y: 43 },
      { name: 'Bojo', x: 19, y: 60 },
      { name: 'Base', x: 42, y: 78 },
      { name: 'Fundo', x: 64, y: 73 },
      { name: 'Alça', x: 82, y: 43 },
      { name: 'Boca', x: 64, y: 23 },
    ],
    clue: 'Do lábio, desça pelo colo e pelo bojo. Passe pela base e pelo fundo. Suba pela alça até a boca.',
    source: 'Margem do almanaque de Mizuki',
    reading: 'Mizuki riscava uma estrela no almanaque a cada noite de chuva. Sobrou uma página quase branca e foi nela que Lia desenhou a vasilha do quintal.',
    discovery: 'A marca de dentro',
    story: [
      'O cântaro tinha um risco pelo lado de dentro. Lia pensou que fosse uma rachadura, até ver Mizuki encher a vasilha exatamente até ali. Era água para duas mudas. O que passasse daquele risco fazia falta na cozinha.',
      'Quando Lia ganhou seu próprio pote, pediu à ceramista que fizesse dois riscos. Um para o feijão. O outro, bem mais embaixo, para o gato que bebericava no pires da janela.',
    ],
  },
  loom: {
    name: 'O Tear das Horas',
    shortName: 'Tear',
    color: '#d9b7ee',
    stars: [
      { name: 'Fuso', x: 15, y: 65 },
      { name: 'Liço', x: 29, y: 22 },
      { name: 'Pente', x: 46, y: 72 },
      { name: 'Trama', x: 58, y: 28 },
      { name: 'Nó', x: 72, y: 75 },
      { name: 'Fio', x: 85, y: 36 },
    ],
    clue: 'O fuso chama o liço e o pente aperta a trama. Só depois do nó se corta o fio.',
    source: 'Uma fita presa ao tear de Tsumugi',
    reading: 'Tsumugi media a duração da vigília pela fita que conseguia tecer. Nos dias em que suas mãos voltavam pequenas, ela precisava arrastar o banco para perto do pedal.',
    discovery: 'Uma bainha fora de esquadro',
    story: [
      'Haruki apareceu com um pedaço de madeira e perguntou qual era a altura certa. Tsumugi apoiou o calcanhar no pedal. Ele cortou um calço daquela medida. Nem perguntou quanto tempo o calço serviria.',
      'Naquela noite saiu do tear uma toalha com a bainha torta. Os dois estrearam a peça com uma panela quente no meio. Quando a ceramista pediu outra igual, Tsumugi respondeu que a parte torta só sabia fazer de surpresa.',
    ],
  },
}
