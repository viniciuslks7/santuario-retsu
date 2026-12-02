import type { LandmarkId } from '../store/useShrineStore'

interface EchoAnswer {
  label: string
  hint?: string
}

interface Echo {
  title: string
  source: string
  scene: string
  testimony: string
  question: string
  answers: EchoAnswer[]
  correct: number
  revelation: string
  keepsake: string
}

export const ECHO_ORDER: LandmarkId[] = ['gate', 'archive', 'oasis']

export const ECHOES: Record<LandmarkId, Echo> = {
  gate: {
    title: 'O cantil que fazia barulho',
    source: 'Caderno da vigília · anotação de Iwao',
    scene: 'O sino da guarita ainda vibrava quando Lia apareceu com um cantil. Disse a Iwao que trazia comida para depois. Ele virou o cantil sobre a palma. Nem uma gota. O ruído vinha da alça, onde alguém costurara um pedaço de pano com linha azul.',
    testimony: '«Ela deixou que eu tirasse a rolha, mas cobriu a costura com os dedos. Tive que prometer que devolveria até o último grão.»',
    question: 'Como encontrar o que Lia trouxe sem estragar o cantil?',
    answers: [
      { label: 'Desenroscar a rolha', hint: 'Iwao já abriu o cantil. O barulho continuou depois que ele o esvaziou.' },
      { label: 'Soltar o pano da alça' },
      { label: 'Raspar a base', hint: 'A base está inteira. Repare na parte que Lia cobriu com a mão.' },
    ],
    correct: 1,
    revelation: 'O pano se abre numa trouxa do tamanho de um polegar. São sementes de feijão rajado. Iwao faz um nó mais fácil de soltar e devolve a alça. No livro da guarda, risca «cantil vazio» e escreve «mantimento».',
    keepsake: 'Linha azul',
  },
  archive: {
    title: 'Uma folha fora do índice',
    source: 'Arquivo das Vozes · nota da copista',
    scene: 'Quando Lia pediu a receita do feijão da mãe, a copista trouxe três papéis de uma cozinha desfeita. Um tinha o selo da despensa. Outro, a conta do sal. No terceiro faltava o cabeçalho, mas a margem estava toda cheia de luas pequenas.',
    testimony: '«Minha mãe desenhava uma lua para cada noite de molho. Eu ainda não lia. As luas eu sabia contar.»',
    question: 'Qual papel a copista deve guardar junto às sementes?',
    answers: [
      { label: 'A conta do sal', hint: 'O preço sobreviveu, mas Lia está procurando um jeito de medir o tempo.' },
      { label: 'O inventário da despensa', hint: 'O selo identifica a cozinha. A mãe de Lia deixou uma marca que a filha sabia ler.' },
      { label: 'A folha sem título' },
    ],
    correct: 2,
    revelation: 'Lia reconhece a caligrafia pelo crescente torto da última lua. A copista pergunta de quem é a receita. «De Nara.» Escreve o nome onde faltava o título e deixa espaço para Lia desenhar a próxima lua.',
    keepsake: 'Receita de Nara',
  },
  oasis: {
    title: 'Antes que a sombra encurte',
    source: 'Jardins de Mizuki · registro do primeiro plantio',
    scene: 'Uma gota escorre pela flor de lótus e cai no tanque. Mizuki oferece três canteiros. O da figueira passa o dia na sombra. O da ponte só vê sol à tarde. Ao lado da cisterna, a luz da manhã aquece a terra até a sombra do muro chegar. Lia desata a linha azul da alça.',
    testimony: '«Minha mãe me acordava para molhar a terra quando o sol acabava de nascer. Depois do almoço, ali já dava para sentar descalça.»',
    question: 'Onde plantar para repetir o ritmo do quintal de Nara?',
    answers: [
      { label: 'O canteiro junto à cisterna' },
      { label: 'O canteiro sob a figueira', hint: 'Na lembrança de Lia, as sementes recebiam luz pela manhã.' },
      { label: 'O canteiro da ponte', hint: 'O sol da tarde esquentaria o chão justo quando Lia costumava andar descalça.' },
    ],
    correct: 0,
    revelation: 'Mizuki ajoelha e abre três covas com o indicador. Lia decide plantar só metade. Dobra o pano com o que sobrou, porque talvez chegue outra pessoa precisando começar um quintal.',
    keepsake: 'Feijão rajado',
  },
}
