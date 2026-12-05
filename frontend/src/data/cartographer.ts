import type { Verdict } from './investigations'

export const CHAMBER_TITLE = 'Câmara da Cartógrafa'
export const CHAMBER_INTRO = 'A Chapa da Vigília encaixa na lente. A Folha em Branco mostra onde copiar. A Régua da Água mantém a tábua reta. Entre as três peças, o nome que se lia no céu agora tem lugar no papel.'
export const CHAMBER_LETTER = [
  'Deixo aqui uma rota que começa do lado de fora. Quem chegar cansado vai ver o farol baixo, beber antes de subir e deixar o nome sem entregar a própria história inteira.',
  'Se o mapa servir só para voltar para casa, sempre vai faltar um caminho. Deixei a margem aberta para quem precisar atravessar mais longe.',
]

export const CHAMBER_VERDICTS: Record<Verdict, {
  choice: string
  title: string
  outcome: string
  afterword: string
}> = {
  share: {
    choice: 'Levar uma cópia para os viajantes',
    title: 'A luz além dos portões',
    outcome: 'Você deixa a folha original no suporte e ergue a cópia até o vidro. O mecanismo abre as pétalas de bronze. A luz encontra o santuário, atravessa a muralha e alcança a primeira duna.',
    afterword: 'Na manhã seguinte, alguém prende o mapa do lado de fora da guarita. Ao cair da tarde, aparecem riscos novos junto à indicação da nascente. São passos de pessoas voltando para buscar outras.',
  },
  archive: {
    choice: 'Guardar o original e abrir a mesa de cópia',
    title: 'A margem que ficou aberta',
    outcome: 'Você encaixa a placa na mapoteca. As gavetas se abrem, uma após a outra. De volta à mesa, a primeira folha recebe o nome de Lyana e uma linha nova para quem consultar o arquivo.',
    afterword: 'Quando Lia encontra a mapoteca, há uma caneca limpa junto ao livro de entrada. Ela abre o mapa na mesma dobra ensinada por Tsumugi e reconhece a letra nas nove cartas que trouxe.',
  },
}

export function endingMemory(opening: number | undefined, farewell: number | undefined) {
  if (farewell === 1) return 'Chosen volta à guarita antes de você. Lembra-se de pedir que deixem a porta aberta.'
  if (opening === 1) return 'Nos Jardins, Mizuki vira uma caneca para fora. O nó de Iwao fica amarrado à alça.'
  return 'Na muralha, Setsuna desloca a lanterna para o risco mais baixo. Iwao confere a altura sem dizer palavra.'
}
