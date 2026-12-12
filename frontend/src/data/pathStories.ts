import { MAP_POSITIONS, type MapSite } from '../lib/mapPosition'

type Token = 'dish' | 'paper' | 'bell' | 'glass' | 'ribbon' | 'lamp'
interface PathStory {
  ends: readonly [MapSite, MapSite]
  title: string
  token: Token
  prompt: string
  options: readonly [string, string]
  outcomes: readonly [string, string]
}

export const PATH_STORIES = {
  saucer: {
    ends: ['gate', 'oasis'], token: 'dish', title: 'O pires virado',
    prompt: 'O pires menor está de boca para baixo, junto ao fio d’água. Lia espera com as mãos nos joelhos.',
    options: ['Virar para colher água', 'Deixar como está'],
    outcomes: ['Uma ave se debruça sobre a água. Lia sussurra: “Bebe devagarinho. Cabe mais uma gota.”', 'Dois rastros finos contornam o pires na areia. “Olha”, diz Lia. “Ele veio ver se a gente ainda estava aqui.”'],
  },
  letter: {
    ends: ['gate', 'archive'], token: 'paper', title: 'A carta que voltou',
    prompt: 'Debaixo de uma pedra há uma carta sem selo. No verso, em letra de criança, lê-se “para quem ficar de guarda”.',
    options: ['Abrir na guarita', 'Dobrar para a próxima vigília'],
    outcomes: ['Por dentro só há um desenho da muralha, com uma janela acesa. Iwao deixa a carta aberta na troca da guarda.', 'Você refaz as dobras gastas. No turno seguinte aparece uma segunda carta, menor, encaixada na primeira.'],
  },
  pennant: {
    ends: ['gate', 'dune'], token: 'ribbon', title: 'A fita da volta',
    prompt: 'Uma fita cor de cobre se soltou da estaca na crista. Há um nó antigo em cada ponta.',
    options: ['Atar no alto', 'Marcar o chão'],
    outcomes: ['Lá do portão se vê a fita esticada para oeste. A patrulha sabe por onde o vento vai chegar.', 'Você prende a fita rente à areia. Até quem volta de cabeça baixa encontra a curva para casa.'],
  },
  watchbell: {
    ends: ['gate', 'observatory'], token: 'bell', title: 'O sino das duas vigílias',
    prompt: 'A corda do sino alcança o degrau. Uma inscrição pede que a última pessoa acordada dê notícia à primeira.',
    options: ['Tocar uma vez', 'Amarrar a corda'],
    outcomes: ['Uma nota atravessa a encosta. Do alto responde outra, mais fina, e Iwao enfim recolhe o banco.', 'O laço fica visível da torre. Ao amanhecer, quem desce solta a corda sem acordar o guarda que dorme.'],
  },
  herbarium: {
    ends: ['archive', 'oasis'], token: 'paper', title: 'A folha entre as páginas',
    prompt: 'Uma folha de salgueiro escapa de um caderno. Ainda há barro nas nervuras e uma data escrita a lápis.',
    options: ['Prensar a folha', 'Copiar as nervuras'],
    outcomes: ['O caderno se fecha sobre a folha. Quando se abre outra vez, a primavera tem uma data e um cheiro.', 'O traço fica no papel. A folha solta gira uma vez e segue pelo fio d’água.'],
  },
  rubbing: {
    ends: ['archive', 'dune'], token: 'paper', title: 'O nome sob a areia',
    prompt: 'O vento descobriu um nome gravado na pedra. Uma tira de papel e um carvão curto esperam sob a borda.',
    options: ['Decalcar o nome', 'Cobrir a inscrição'],
    outcomes: ['O carvão escurece o papel, menos onde passam as letras. A cópia cabe na mão de quem procura a família.', 'A tira cobre a pedra e a areia volta por cima. Um canto dobrado guarda o lugar para quem souber procurar.'],
  },
  correction: {
    ends: ['archive', 'observatory'], token: 'glass', title: 'A estrela fora da margem',
    prompt: 'Uma lente de leitura repousa sobre a carta. A olho nu parecem dois pontos. Sob o vidro, um deles tem cauda.',
    options: ['Cercar o cometa', 'Anotar a hora'],
    outcomes: ['Um círculo de tinta separa o viajante das estrelas fixas. Na margem alguém acrescenta “voltará?”.', 'Você registra a hora junto à lente. Na noite seguinte, o espaço entre os dois pontos já é maior.'],
  },
  wind: {
    ends: ['oasis', 'dune'], token: 'bell', title: 'O guizo do poço',
    prompt: 'Uma cabra deixou o guizo preso ao balde. Se o balde descer assim, o som vai correr até a crista.',
    options: ['Prender ao balde', 'Pendurar no junco'],
    outcomes: ['O bronze toca quando o balde alcança a água. Lá no alto, alguém levanta o cantil em agradecimento.', 'O junco balança e toca baixinho. A cabra volta pelo som e se deita junto ao poço.'],
  },
  reflection: {
    ends: ['oasis', 'observatory'], token: 'glass', title: 'A lua de bolso',
    prompt: 'Um espelho de cobre cabe na palma da mão. Do tanque dá para mandar o reflexo até a escada do céu.',
    options: ['Iluminar o degrau', 'Procurar a lua'],
    outcomes: ['Uma lasca de luz pousa no degrau partido. A próxima pessoa que sobe passa por cima da fenda.', 'A lua aparece no metal antes de sair de trás do junco. Lia espia sobre o seu ombro até vê-la em dobro.'],
  },
  nightlamp: {
    ends: ['dune', 'observatory'], token: 'lamp', title: 'A lanterna da crista',
    prompt: 'Na subida, a lanterna tem duas portinholas. Uma dá para a escada. A outra, para o vale escuro.',
    options: ['Alumiar a escada', 'Sinalizar ao vale'],
    outcomes: ['A luz desenha um degrau de cada vez. Pequenas pegadas aparecem na poeira diante de você.', 'O vale responde com três pontos de luz. Alguém do outro lado também estava contando as janelas.'],
  },
  doorbell: {
    ends: ['gate', 'fortress'], token: 'bell', title: 'O toque do mensageiro',
    prompt: 'O bronze junto à Biblioteca tem um risco só. Abaixo dele, duas marcas pequenas de quem batia sem alcançar.',
    options: ['Soar o bronze', 'Baixar o cordão'],
    outcomes: ['O som atravessa o vão da porta. Do corredor vem o ruído de um banco arrastado para receber visita.', 'O cordão agora termina na altura das marcas pequenas. Na próxima passagem há barro fresco na ponta.'],
  },
  bookmark: {
    ends: ['archive', 'fortress'], token: 'ribbon', title: 'O marcador sem livro',
    prompt: 'Uma fita vermelha sai pela frincha da porta. Tem o número de uma estante bordado na ponta.',
    options: ['Guardar a página', 'Marcar a entrada'],
    outcomes: ['A fita volta ao volume de empréstimos. Na página aberta, a última devolução tem a data de hoje.', 'Você dá um laço no puxador. O rapaz dos livros reconhece o número e entra sem precisar perguntar.'],
  },
  wick: {
    ends: ['oasis', 'fortress'], token: 'lamp', title: 'O pavio de junco',
    prompt: 'Há óleo no lampião do corredor, mas o pavio acabou. Um feixe seco dos Jardins repousa na soleira.',
    options: ['Trançar um pavio', 'Guardar para a ronda'],
    outcomes: ['A trança pega fogo devagar. Pela primeira vez dá para ler os títulos da prateleira mais baixa.', 'Os juncos ficam enrolados sob a alça. Ao cair da noite, a ronda encontra o pavio seco e pronto.'],
  },
  receipt: {
    ends: ['dune', 'fortress'], token: 'paper', title: 'O recibo da areia',
    prompt: 'Um recibo de empréstimo está preso à soleira por um punhado de areia. No lugar da assinatura há uma impressão de dedo.',
    options: ['Soprar a areia', 'Dobrar o recibo'],
    outcomes: ['A areia corre e aparece o título do livro: um atlas de lugares onde nunca chove.', 'A dobra guarda os grãos e a digital. O bibliotecário reconhece de qual duna veio a visita.'],
  },
  prism: {
    ends: ['observatory', 'fortress'], token: 'glass', title: 'A janela emprestada',
    prompt: 'Um caco de vidro azul está encaixado no batente. A fresta de sol atravessa o corredor até uma estante sem janela.',
    options: ['Virar para os livros', 'Apontar para o teto'],
    outcomes: ['As lombadas ganham uma faixa azul. Sob a luz, a tinta desbotada de um título volta a aparecer.', 'O teto ganha uma estrela de dia. O aprendiz se deita no chão para desenhar as cinco pontas.'],
  },
} as const satisfies Record<string, PathStory>

export type PathId = keyof typeof PATH_STORIES
export const pathIds = Object.keys(PATH_STORIES) as PathId[]

export function pathBetween(from: MapSite, to: MapSite) {
  return pathIds.find(id => {
    const [a, b] = PATH_STORIES[id].ends
    return (from === a && to === b) || (from === b && to === a)
  })
}

export function nearestSite(x: number, z: number, fortressKnown: boolean): MapSite {
  const sites = Object.keys(MAP_POSITIONS) as MapSite[]
  const distance = (site: MapSite) => Math.hypot(x - MAP_POSITIONS[site][0], z - MAP_POSITIONS[site][1])
  return sites.filter(site => site !== 'fortress' || fortressKnown).reduce((best, site) => distance(site) < distance(best) ? site : best)
}
