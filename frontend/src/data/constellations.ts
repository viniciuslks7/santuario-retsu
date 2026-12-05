export const CONSTELLATION_ORDER = [
  'heron', 'vessel', 'loom', 'seed', 'pendulum', 'crescent', 'bolt', 'hammer', 'chain',
] as const

export type ConstellationId = typeof CONSTELLATION_ORDER[number]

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
  seed: {
    name: 'O Broto de Pedra',
    shortName: 'Broto',
    color: '#c3dda2',
    stars: [
      { name: 'Raiz', x: 28, y: 77 },
      { name: 'Casca', x: 49, y: 66 },
      { name: 'Folha', x: 21, y: 35 },
      { name: 'Gema', x: 54, y: 43 },
      { name: 'Ponta', x: 80, y: 23 },
    ],
    clue: 'Suba da raiz à casca. Vire na folha, atravesse a gema e termine na ponta.',
    source: 'Verso de um desenho de Haruki',
    reading: 'Para saber de qual árvore vinha uma semente, Haruki esperava que ela se apresentasse. Os vasos do Leste tinham etiquetas em branco por causa disso.',
    discovery: 'O vaso mais cheio',
    story: [
      'Lia recebeu um daqueles vasos com um seixo no fundo. Começou a esvaziá-lo, mas Haruki pôs as duas mãos por cima da boca do vaso. Apontou um pedacinho verde agarrado à pedra.',
      'Ela regou só o seixo naquela tarde. Demorou dias até aceitar que o broto era musgo. Na etiqueta escreveu a data em que ele apareceu.',
    ],
  },
  pendulum: {
    name: 'O Pêndulo Imóvel',
    shortName: 'Pêndulo',
    color: '#aac8f4',
    stars: [
      { name: 'Eixo', x: 50, y: 19 },
      { name: 'Haste', x: 50, y: 45 },
      { name: 'Peso', x: 50, y: 72 },
      { name: 'Rastro', x: 76, y: 66 },
      { name: 'Limite', x: 86, y: 42 },
    ],
    clue: 'Do eixo desça pela haste até o peso. Siga o rastro do balanço e pare no limite.',
    source: 'Folha de aferição de Setsuna',
    reading: 'No relógio da muralha, o segundo que ninguém conseguia medir ocupava uma página inteira. Lia encontrou o resto do diário cheio de contas.',
    discovery: 'O segundo entre as mãos',
    story: [
      'Setsuna tirou a tampa do relógio e chamou Lia para segurar o pêndulo. A madeira rangeu. Do outro lado da muralha, alguém entoava a mesma nota havia tanto tempo que a voz começou a falhar.',
      'Quando o canto voltou, ele soltou o peso. Anotou o instante da retomada, deixou em branco a duração da pausa e pediu a Lia que fechasse a caixa.',
    ],
  },
  crescent: {
    name: 'A Meia-lua de Vidro',
    shortName: 'Meia-lua',
    color: '#f1a9a6',
    stars: [
      { name: 'Soleira', x: 68, y: 16 },
      { name: 'Umbral', x: 36, y: 23 },
      { name: 'Vidraça', x: 19, y: 49 },
      { name: 'Vão', x: 35, y: 76 },
      { name: 'Reflexo', x: 67, y: 83 },
    ],
    clue: 'Da soleira passe pelo umbral. Contorne a vidraça e o vão até alcançar o reflexo.',
    source: 'Risco de Lara num batente',
    reading: 'Na janela da enfermaria, Lara marcou a altura até onde podiam subir a cortina. As crianças ganharam o resto da parede para desenhar.',
    discovery: 'A janela de papel',
    story: [
      'Uma menina recortou uma lua torta e a colou no vão tapado. Lara passou três noites ajeitando o papel sempre que o vento levantava a beirada.',
      'Lia a viu arrancar a lua na manhã em que consertaram a janela. Imaginou que iria jogá-la fora. A lua reapareceu, sem um vinco, na tampa interna da caixa em que Lara guardava agulhas.',
    ],
  },
  bolt: {
    name: 'A Faísca da Clausura',
    shortName: 'Faísca',
    color: '#f1d981',
    stars: [
      { name: 'Teto', x: 78, y: 18 },
      { name: 'Queda', x: 46, y: 44 },
      { name: 'Desvio', x: 65, y: 54 },
      { name: 'Pavio', x: 34, y: 67 },
      { name: 'Cinza', x: 17, y: 84 },
    ],
    clue: 'Desça do teto até a queda. Passe pelo desvio, alcance o pavio e termine na cinza.',
    source: 'Marcas sob a porta de Raizō',
    reading: 'Quando o óleo acabava, Lia deixava uma lamparina limpa junto à porta mais funda do arquivo. Ninguém a vira buscar acesa.',
    discovery: 'A luz de dentro',
    story: [
      'Ela voltou de madrugada e achou a lamparina do lado de fora. A chama mal se erguia do pavio. Na parede, cinco marcas escuras faziam parecer fácil o caminho de uma faísca.',
      'Lia levou a chama até a enfermaria. Deixou outra lamparina, limpa, no mesmo ponto da escada. Da soleira veio o ruído breve de metal pousando sobre pedra.',
    ],
  },
  hammer: {
    name: 'O Malho das Ruínas',
    shortName: 'Malho',
    color: '#f4b27d',
    stars: [
      { name: 'Cabo', x: 19, y: 79 },
      { name: 'Punho', x: 41, y: 57 },
      { name: 'Sola', x: 51, y: 24 },
      { name: 'Quina', x: 71, y: 17 },
      { name: 'Cabeça', x: 86, y: 40 },
      { name: 'Encaixe', x: 75, y: 65 },
    ],
    clue: 'Do cabo passe pelo punho e pela sola. Vire na quina, contorne a cabeça e pare no encaixe.',
    source: 'Carvão num tijolo de Ranmaru',
    reading: 'Entre os escombros, Lia achou um malho desenhado sobre o lado inteiro de um tijolo. Na outra face, alguém havia testado o martelo de verdade.',
    discovery: 'O lado inteiro',
    story: [
      'Ranmaru descravou o tijolo e bateu com o dedo no lado riscado. Disse que a rua inteira tinha sido feita de pedaços assim. Depois apontou para baixo: a rachadura, escondida pela calçada, deixava um degrau pronto para tombar.',
      'Lia esperava que ele esmagasse o degrau. Ele calçou o canto com o tijolo. O desenho ficou virado para a terra e a passagem ficou firme até a próxima chuva.',
    ],
  },
  chain: {
    name: 'A Corrente Solta',
    shortName: 'Corrente',
    color: '#d2baf3',
    stars: [
      { name: 'Gancho', x: 17, y: 31 },
      { name: 'Argola', x: 34, y: 55 },
      { name: 'Elo', x: 55, y: 66 },
      { name: 'Volta', x: 75, y: 52 },
      { name: 'Ponta', x: 85, y: 24 },
    ],
    clue: 'Do gancho desça à argola e ao elo. Faça a volta e suba até a ponta livre.',
    source: 'Ferro achado na passagem de Kyōya',
    reading: 'A corrente abandonada rangia na porta, sem cadeado. Lia passou uma fita no primeiro elo para saber se alguém ainda usava a passagem.',
    discovery: 'O que a corrente soltou',
    story: [
      'Antes da manhã, a fita apareceu na outra extremidade. Kyōya estava sentado do lado de fora da passagem. Mostrou a Lia que dois elos inteiros tinham sido comidos por ferrugem, embora de longe a corrente parecesse firme.',
      'Ele soltou um dos elos com a mão e devolveu a fita. Lia a amarrou na parte da corrente que ainda segurava a porta aberta.',
    ],
  },
}
