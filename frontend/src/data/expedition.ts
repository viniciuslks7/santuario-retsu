export type EncounterId =
  | 'iwao' | 'setsuna' | 'lara'
  | 'tsumugi' | 'raizo' | 'kyoya'
  | 'mizuki' | 'haruki' | 'ranmaru'
  | 'chosen'

export type ExpeditionRegionId = 'gate' | 'archive' | 'oasis' | 'dune'

interface EncounterChoice {
  label: string
  reply: string
  keepsake: string
}

interface Encounter {
  name: string
  title: string
  region: ExpeditionRegionId
  intro: string
  choices: readonly EncounterChoice[]
}

interface ExpeditionRegion {
  id: ExpeditionRegionId
  name: string
  caption: string
  encounters: EncounterId[]
}

export const EXPEDITION_REGIONS: ExpeditionRegion[] = [
  {
    id: 'gate',
    name: 'Portões da Última Vigília',
    caption: 'Uma carta de cobre chegou à guarita sem remetente.',
    encounters: ['iwao', 'setsuna', 'lara'],
  },
  {
    id: 'archive',
    name: 'Arquivo das Vozes',
    caption: 'Sob as estantes, ainda há sinais de quem chegou sem registro.',
    encounters: ['tsumugi', 'raizo', 'kyoya'],
  },
  {
    id: 'oasis',
    name: 'Jardins de Mizuki',
    caption: 'À beira da água, os caminhos passam de mão em mão.',
    encounters: ['mizuki', 'haruki', 'ranmaru'],
  },
  {
    id: 'dune',
    name: 'Além do círculo',
    caption: 'Uma última viajante espera onde termina a sombra da muralha.',
    encounters: ['chosen'],
  },
]

export const ENCOUNTER_IDS = EXPEDITION_REGIONS.flatMap(({ encounters }) => encounters)

export const ENCOUNTERS: Record<EncounterId, Encounter> = {
  iwao: {
    name: 'Iwao Retsu',
    title: 'O sentinela da muralha',
    region: 'gate',
    intro: 'Iwao apoia o Pilar de Ferro na pedra e ergue uma chapa de cobre com nove marcas. «A cartógrafa sumiu na ventania. Deixou um risco na muralha e um fio azul no Jardim. Escolha por onde começar.»',
    choices: [
      {
        label: 'Subir a muralha para procurar o risco',
        reply: '«Encontre Setsuna perto do batente. Ele sabe a hora em que o risco aparece.» Iwao entrega o registro da vigília. Ao lado da chegada da cartógrafa, alguém desenhou uma porta aberta.',
        keepsake: 'Registro da vigília',
      },
      {
        label: 'Seguir a linha azul até os Jardins',
        reply: '«Mizuki se lembra de quem pede água.» Iwao desfaz o laço da chapa e entrega a linha. O nó de três voltas é o mesmo que guia os viajantes até a cisterna.',
        keepsake: 'Nó da cisterna',
      },
    ],
  },
  setsuna: {
    name: 'Setsuna Retsu',
    title: 'O cronometrista do fim',
    region: 'gate',
    intro: 'No alto da muralha, Setsuna mede a sombra do batente com a bainha do Corte Anterior. «A cartógrafa chegou depois da hora. A marca que deixou aqui só aparece um instante antes do amanhecer.»',
    choices: [
      {
        label: 'Esperar com Setsuna até a sombra mudar',
        reply: 'A luz alcança o batente e revela dois riscos de alturas diferentes. «Corrigiu a medida para quem carrega uma criança nos ombros. Meu cálculo só servia para quem chegava sozinho.»',
        keepsake: 'Medida do batente',
      },
      {
        label: 'Perguntar se ele consegue recuperar aquele instante',
        reply: 'Setsuna pousa o polegar na guarda da katana. «Posso fazer um corte chegar cedo. O instante que ela perdeu só voltou quando Iwao abriu a porta de novo.» Ele entrega a você o registro da segunda abertura.',
        keepsake: 'Registro da segunda abertura',
      },
    ],
  },
  lara: {
    name: 'Lara Retsu',
    title: 'A sinfonia escarlate',
    region: 'gate',
    intro: 'Você percebe Lara pelo reflexo da Minazuki Sanguínea numa janela. Ela estende um lençol sobre o vidro. «A mulher do mapa passou por aqui na noite do cerco. Reconheci a voz dela antes de ver seu rosto.»',
    choices: [
      {
        label: 'Ajudar Lara a cobrir a janela',
        reply: 'Lara prende o pano no prego mais baixo para que as crianças da guarita possam tirar e pôr a cortina sozinhas. «Ela apagou as tochas de propósito. Depois ensinou todo mundo a seguir um risco de giz sem acender a luz.»',
        keepsake: 'Giz da passagem',
      },
      {
        label: 'Perguntar o que a cartógrafa dizia no escuro',
        reply: '«Mandava encostar a mão na parede e cantar baixo para os outros seguirem.» Lara marca o ritmo na bainha. A última pausa dá tempo para alguém recuperar o fôlego.',
        keepsake: 'Compasso da passagem',
      },
    ],
  },
  tsumugi: {
    name: 'Tsumugi Retsu',
    title: 'A tecelã de memórias',
    region: 'archive',
    intro: 'O banco de Tsumugi tem um calço novo. O Fuso da Tecelã gira junto à chapa de cobre. «Posso preencher a parte apagada com uma lembrança bem bonita. Também posso costurar a borda para o que sobrou não se perder.»',
    choices: [
      {
        label: 'Pedir que preserve a parte apagada',
        reply: '«Assim ainda cabe o que a gente descobrir amanhã.» Tsumugi contorna a lacuna com linha violeta e deixa a ponta solta para que você continue a costura.',
        keepsake: 'Bainha de memória',
      },
      {
        label: 'Pedir que conte uma lembrança em voz alta',
        reply: 'Tsumugi repousa o fuso no colo. «Ela me ensinou a abrir um mapa com uma mão quando a outra estivesse ocupada com alguém.» Tsumugi dobra a folha na sua frente, só o bastante para que caiba no bolso.',
        keepsake: 'Dobra da cartógrafa',
      },
    ],
  },
  raizo: {
    name: 'Raizō Retsu',
    title: 'A tempestade enclausurada',
    region: 'archive',
    intro: 'Na galeria mais baixa, você distingue Raizō pela fresta da clausura. Ele afia a Amarelo-Raio sobre pedra magnética. A cada estalo, um grão de cobre gira sobre a bancada e aponta para a escada.',
    choices: [
      {
        label: 'Pousar a chapa de cobre junto à fresta',
        reply: 'A afiação cessa. Raizō empurra sob a porta a agulha de um instrumento desfeito. Quando você a aproxima do cobre, ela se alinha ao risco gravado pela cartógrafa.',
        keepsake: 'Agulha da galeria',
      },
      {
        label: 'Deixar uma lamparina acesa e recuar',
        reply: 'Da clausura, Raizō marca três batidas. Na última, a lâmpada ilumina um recorte no assoalho que aponta para a escada, longe dos degraus quebrados.',
        keepsake: 'Sinal da escada',
      },
    ],
  },
  kyoya: {
    name: 'Kyōya Retsu',
    title: 'O irmão da corrente',
    region: 'archive',
    intro: 'Do lado de fora do Arquivo, a corrente da Liturgia Rasgada desce por uma claraboia. Kyōya se apoia no parapeito com meia página na mão. «Eles iam trancar isto com os tratados. Tirei enquanto ainda tinha luz para ler.»',
    choices: [
      {
        label: 'Perguntar por que salvou essa página',
        reply: '«Tem um caminho que passa por fora da Biblioteca inteira. Dá para ir embora sem pedir licença a ninguém.» Com a ponta da foice, Kyōya empurra a metade que mostra a saída.',
        keepsake: 'Saída sem portão',
      },
      {
        label: 'Oferecer ajuda para copiar a parte que restou',
        reply: 'Kyōya prende o papel com a corrente até você terminar. «Faça a curva mais larga. Quando a gente atravessou, meu irmão precisou virar de lado com o porrete.»',
        keepsake: 'Curva dos irmãos',
      },
    ],
  },
  mizuki: {
    name: 'Mizuki Retsu',
    title: 'A guardiã dos jardins',
    region: 'oasis',
    intro: 'Mizuki inclina o Cântaro do Oásis. A água corre até a cisterna por sulcos desenhados na pedra. «Ela mediu o jardim contando canecas. Queria que a trilha terminasse num lugar onde desse para descansar.»',
    choices: [
      {
        label: 'Virar a próxima caneca para quem chegar',
        reply: 'Mizuki enche duas e deixa a menor à beira da trilha. «Ela deixou as distâncias no fundo. Você só consegue ler depois de matar a sede.»',
        keepsake: 'Caneca dos viajantes',
      },
      {
        label: 'Acompanhar o caminho da água entre as pedras',
        reply: 'Mizuki abre com o dedo o sulco que conduz água ao canteiro de Lia. «Foi a primeira parte do mapa que a chuva tentou apagar. Por isso fizemos fundo o bastante para ela própria seguir o desenho.»',
        keepsake: 'Sulco do canteiro',
      },
    ],
  },
  haruki: {
    name: 'Haruki Retsu',
    title: 'O guardião da Adormecida',
    region: 'oasis',
    intro: 'Haruki se agacha diante de um ninho vazio. A nodachi continua selada em suas costas, envolta em teias. «Olha! Ela desenhou o que esse passarinho vê quando sai daqui.»',
    choices: [
      {
        label: 'Olhar na direção que o ninho aponta',
        reply: 'Haruki aponta uma nesga de céu entre a figueira e a muralha. «Aqui até alguém do meu tamanho enxerga a primeira estrela. Ela se ajoelhava para escolher os lugares do mapa.»',
        keepsake: 'Janela entre galhos',
      },
      {
        label: 'Recolher os gravetos caídos junto com Haruki',
        reply: 'Haruki usa os gravetos para refazer um trecho da trilha na terra. Ao ver o seu olhar na bainha, dá de ombros. «A espada fica dormindo. Ainda precisamos de sombra aqui.»',
        keepsake: 'Trilha de gravetos',
      },
    ],
  },
  ranmaru: {
    name: 'Ranmaru Retsu',
    title: 'O peso da heresia',
    region: 'oasis',
    intro: 'Ranmaru larga o Dogma Partido no lado seco da ponte. Os pulsos trazem a marca das Joias arrancadas. «Você é mais um que saiu para procurar uma mulher porque encontrou um papel?»',
    choices: [
      {
        label: 'Perguntar se ele também seguiu o mapa',
        reply: '«Segui quando Kyōya torceu o pé. Ela tinha riscado uma passagem que a gente podia atravessar devagar.» Ranmaru deixa na sua mão o pino de ferro que marcava a curva na ponte.',
        keepsake: 'Pino da ponte',
      },
      {
        label: 'Oferecer água e esperar que ele decida falar',
        reply: 'Ranmaru bebe e recoloca uma pedra que havia deslocado com o porrete. «Ela passava um risco na altura do joelho. Disse que, se eu pegasse o caminho de volta de noite, meu irmão ia saber onde me esperar.»',
        keepsake: 'Marca do reencontro',
      },
    ],
  },
  chosen: {
    name: 'Chosen',
    title: 'A décima irmã',
    region: 'dune',
    intro: 'Chosen está sentada junto à Sem-Nome, fora do círculo. Tem areia no cabelo e um punhado de cobre gasto na mão. «Quando ela foi embora, me pediu para esperar aqui. Disse que quem soubesse o caminho viria andando, sem precisar que abrissem os portões.»',
    choices: [
      {
        label: 'Pedir licença para sentar junto à lâmina',
        reply: 'Chosen alisa a areia ao seu lado e põe o cobre entre vocês. «Eu achei que ela tinha desenhado um caminho para quem quisesse ir embora. Agora acho que desenhou também para quem quisesse ficar.» Vocês aguardam até o céu escurecer, e Chosen pronuncia o próprio nome baixinho, só para ouvir como soa quando ninguém está chamando para lutar.',
        keepsake: 'Assento nas dunas',
      },
      {
        label: 'Convidar Chosen para andar até a guarita',
        reply: 'Chosen deixa a Sem-Nome fincada e volta pela trilha com você. Na guarita, Iwao começa a conferir as armas. Ela passa por ele e põe duas canecas na mesa, uma para cada viajante. «Deixe a porta aberta mais um pouco», pede. Quando o sentinela pergunta quem falta, Chosen aponta para a estrada por onde vocês voltaram.',
        keepsake: 'Volta à guarita',
      },
    ],
  },
}
