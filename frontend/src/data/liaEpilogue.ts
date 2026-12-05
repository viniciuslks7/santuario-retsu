import type { Verdict } from './investigations'

export type LiaStage = 'watch' | 'rest' | 'map'
export type LiaChoice = 0 | 1
export const LIA_STAGES: readonly LiaStage[] = ['watch', 'rest', 'map']
export const LIA_EPILOGUE_TITLE = 'O caminho que ficou'

interface LiaScene {
  title: string
  position: string
  choices: readonly [{ label: string; line: string }, { label: string; line: string }]
}

export const LIA_SCENES: Record<LiaStage, LiaScene> = {
  watch: {
    title: 'A lanterna de fora',
    position: 'Posto da estrada',
    choices: [
      {
        label: 'Baixar a lanterna até o primeiro marco',
        line: 'Você encaixa o vidro no gancho de baixo. A luz cabe entre as pedras. De dentro da trilha vem uma voz: «Daqui dá para ver». Era a altura que Iwao procurava naquela noite.',
      },
      {
        label: 'Levar luz até quem ainda está na trilha',
        line: 'Você percorre a curva levando uma chama protegida na mão. Acende os faróis um por um. Quem vinha no escuro alcança a terceira marca e espera até os passos atrás se aproximarem.',
      },
    ],
  },
  rest: {
    title: 'Uma caneca à beira da estrada',
    position: 'Bica da estrada',
    choices: [
      {
        label: 'Encher as duas canecas na bica',
        line: 'Você vira as canecas e põe a menor na beira da pedra. Alguém bebe devagar. Só depois de devolver a louça pergunta em que direção fica o próximo posto.',
      },
      {
        label: 'Passar a água para a tina do lado de fora',
        line: 'A água desce pela canaleta e bate na madeira. Uma mula chega antes das mãos que a guiam. Quem viaja com ela pode atravessar o portão com as duas mãos livres.',
      },
    ],
  },
  map: {
    title: 'A próxima margem',
    position: 'Mesa dos viajantes',
    choices: [
      {
        label: 'Fixar a cópia na mesa e deixar espaço na margem',
        line: 'Você estende a cópia com duas pedras. No canto, escreve o nome de Lyana. Logo abaixo, deixa papel suficiente para alguém marcar onde acaba a sombra ao meio-dia.',
      },
      {
        label: 'Entregar a cópia a quem vai seguir viagem',
        line: 'Você enrola a folha sem apertar a dobra. A pessoa que vai embora guarda a cópia junto ao cantil e promete desenhar uma segunda maneira de chegar aqui.',
      },
    ],
  },
}

export function liaOpening(stage: LiaStage, verdict: Verdict, decisions: readonly LiaChoice[]) {
  if (stage === 'watch') return verdict === 'share'
    ? 'Lia volta à estrada com a cópia que viu presa do lado de fora da guarita. Reconhece na assinatura o nome que leu nas cartas do observatório. No lugar de Lia, você escolhe onde fica a primeira luz.'
    : 'Lia sai da mapoteca com uma cópia dobrada como Tsumugi lhe ensinou. A lanterna ainda está no gancho alto do posto. No lugar de Lia, você escolhe como fazer a luz chegar à estrada.'
  if (stage === 'rest') return decisions[0] === 0
    ? 'As primeiras pessoas chegam pelo risco iluminado. A água bate no fundo da bica. Junto da pedra há duas canecas, e a canaleta velha ainda alcança a tina.'
    : 'Os passos que você reuniu na trilha chegam juntos. Na bica, um viajante segura as rédeas com uma mão. A outra procura onde deixar o cantil.'
  return decisions[1] === 0
    ? 'A mesa recebe marcas circulares de água antes de receber o mapa. Você seca o lugar com a manga e abre a dobra que preserva a margem.'
    : 'A mula descansa junto à tina enquanto a estrada começa a clarear. Na mesa, a folha de Lyana tem a primeira curva desenhada e lugar para uma segunda.'
}

export function liaLastLine(decisions: readonly LiaChoice[]) {
  return decisions[2] === 0
    ? 'Quando Lia volta à mesa, encontra um traço novo na margem. A tinta ainda está úmida.'
    : 'Mais adiante, uma luz se abre onde antes o mapa terminava.'
}
