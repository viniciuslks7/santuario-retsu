import type { EncounterId } from './expedition'

interface DialogueOption {
  label: string
  reply: string
  connection?: { encounter: EncounterId; answer: 0 | 1; reply: string }
}

export interface DialogueQuestion {
  id: string
  prompt: string
  opening: string
  options: readonly DialogueOption[]
}

// References use the saved answer of the original encounter. Stable question
// IDs let the player resume the longer conversations without replaying them.
export const ENCOUNTER_DIALOGUES: Record<EncounterId, readonly DialogueQuestion[]> = {
  iwao: [
    {
      id: 'fissura',
      prompt: 'Perguntar pela fissura',
      opening: 'Iwao encosta o Pilar de Ferro numa coluna. A ponta da espada cai exatamente num rebaixo da pedra. «Aqui era uma ponte inteira. De manhã tive de levantar o primeiro bloco sozinho.»',
      options: [
        {
          label: 'Ajudar a firmar o degrau solto',
          reply: 'Iwao empurra a pedra até seu lado e espera você tirar a mão antes de baixar o peso. «Deixe a face lisa para cima. Chega gente aqui sem sola na bota.»',
          connection: {
            encounter: 'ranmaru', answer: 0,
            reply: 'Iwao reconhece o pino de ferro que Ranmaru lhe deu. «Os dois cruzaram por aqui. Achei que ninguém tivesse guardado isso.» Ele encaixa o pino, pega o outro lado do degrau e espera o seu sinal para baixá-lo.',
          },
        },
        {
          label: 'Perguntar por que a fissura ficou aberta',
          reply: '«A pedra nova ia tapar o escoamento. Foi o que ela me mostrou.» Iwao vira o Pilar para que você veja a junta entre as lajes. O risco da cartógrafa curva ali, junto com a água.',
        },
      ],
    },
    {
      id: 'vigia',
      prompt: 'Ouvir como começa a vigília',
      opening: 'Do lado de dentro da guarita há três ganchos e um banco baixo. Iwao pendura a capa no primeiro. «Lá de fora, o arco faz sombra até no homem que chega antes do sol.»',
      options: [
        {
          label: 'Sentar no banco e olhar para o arco',
          reply: 'Da altura do banco, a muralha inteira some atrás do arco. Iwao assente. «Por isso o sinal tem de chegar no chão. De cima já dá para ver a fortaleza.»',
          connection: {
            encounter: 'setsuna', answer: 0,
            reply: 'Você olha do banco e encontra os dois riscos que Setsuna esperou com você. Iwao aponta para o mais baixo. «Esse é meu. Depois que ela fez o dela, medi de novo com o menino de pé.»',
          },
        },
        {
          label: 'Passar um pano nas lanternas da guarda',
          reply: 'Em duas lanternas o pano sai preto. Na terceira, sai cor de cobre. Iwao gira o aro até enxergar a marca. «Essa aqui era dela. Quando precisava limpar o vidro, fazia questão de voltar a lente para onde havia encontrado.»',
        },
      ],
    },
    {
      id: 'prateleira',
      prompt: 'Reparar na prateleira rebaixada',
      opening: 'Por trás do registro da vigília, duas linhas mais claras conservam a altura antiga da madeira. Iwao percebe seu olhar e estende a mão para o trinco, como se estivesse prestes a encerrar o assunto.',
      options: [
        {
          label: 'Perguntar se a madeira empenou',
          reply: '«Eu baixei. Viu um prego fora do lugar?» Você encontra as três cabeças em linha. Ele deixa o trinco em paz. «Tsumugi vem buscar o próprio livro. Agora alcança sem pedir.»',
        },
        {
          label: 'Colocar o registro na parte de baixo',
          reply: 'Iwao empurra o livro um dedo para o fundo, só até a lombada parar de avançar da borda. «Pronto. Assim ninguém leva o peso todo no pé se o vento bater.»',
          connection: {
            encounter: 'tsumugi', answer: 0,
            reply: 'A ponta da linha violeta fica para fora do registro quando você o guarda. Iwao abre espaço na madeira com a unha. «Deixe a ponta aparecendo. Ela sabe se alguém resolveu terminar o serviço por ela.»',
          },
        },
      ],
    },
    {
      id: 'assinatura',
      prompt: 'Procurar a assinatura no registro',
      opening: 'Na página da noite da ventania, Iwao aponta a coluna que deveria ter o nome da cartógrafa. O papel está inteiro. A tinta mais escura registra só o tamanho das botas de dois viajantes.',
      options: [
        {
          label: 'Perguntar por que o espaço ficou vazio',
          reply: '«Usei a linha para encomendar as solas. Quando voltei do sapateiro, ela já tinha descido.» Iwao deixa a página aberta. «Se trouxer um nome, ainda cabe do lado.»',
        },
        {
          label: 'Copiar as medidas na margem do mapa',
          reply: 'Iwao gira o registro na direção da luz. «Uma é do menino. A outra é da mãe dele.» Corrige o último número sem precisar aproximar o rosto do papel.',
        },
      ],
    },
  ],
  setsuna: [
    {
      id: 'relogio',
      prompt: 'Pedir para ver o relógio parado',
      opening: 'Setsuna tira a tampa do relógio. O peso está no lugar. Entre os dentes da engrenagem há uma lasca de madeira que alguém cortou para caber ali.',
      options: [
        {
          label: 'Perguntar o que ele esperava ouvir',
          reply: '«Uma pessoa do outro lado da muralha tentava cantar para a guarda. Ficou sem fôlego. Parei o relógio até ouvir o começo da frase outra vez.» Ele repõe a tampa antes de soltar o pêndulo.',
          connection: {
            encounter: 'lara', answer: 1,
            reply: 'Quando você repete o compasso de Lara, Setsuna segura o peso na mesma pausa. «Era esse o chamado. Ouvi antes de ver a primeira mão do outro lado.»',
          },
        },
        {
          label: 'Ajudar a fechar a tampa sem adiantar os ponteiros',
          reply: 'Ele acompanha seu polegar e redobra a dobra da luva para segurar o canto. «A cartógrafa fez o mesmo. O horário do novo começo está anotado na folha que ela levou.»',
        },
      ],
    },
    {
      id: 'bainha',
      prompt: 'Perguntar pelo Corte Anterior',
      opening: 'Ele deita a bainha sobre a mesa e afasta o tinteiro antes de responder. «Uma lâmina chega a um instante anterior. O resto do dia ainda tem de acontecer.»',
      options: [
        {
          label: 'Perguntar por que ele mantém a lâmina embainhada',
          reply: '«Nem toda coisa atrasada precisa de um corte.» Ele volta o tinteiro para junto do papel. «Às vezes a pessoa precisa que alguém espere.»',
        },
        {
          label: 'Perguntar se ele pode recuperar o tempo de Tsumugi',
          reply: 'Setsuna aperta duas vezes o fecho da bainha. «Ela pediu uma ajuda na escada. Essa está no meu alcance.»',
          connection: {
            encounter: 'tsumugi', answer: 1,
            reply: 'Você mostra a dobra que Tsumugi ensinou. Setsuna pratica com a mão livre até as bordas coincidirem. «Ela sempre deixa uma mão sobrando. Amanhã ofereço a minha antes que chegue ao primeiro degrau.»',
          },
        },
      ],
    },
    {
      id: 'dois-copos',
      prompt: 'Olhar os dois copos na muralha',
      opening: 'Os copos são iguais, mas o da beira tem a boca amassada. Setsuna pega o de dentro. Do outro você só percebe o vapor por um instante.',
      options: [
        {
          label: 'Levar o copo amassado mais perto de Iwao',
          reply: '«Deixe onde estava. Ele acha de costas.» Setsuna vira a alça para o caminho da ronda. Durante muito tempo ninguém precisou mudar aquele lugar.',
        },
        {
          label: 'Perguntar se costumam fazer a ronda juntos',
          reply: '«Ele ouve o batente ceder. Eu ouço a pausa entre um passo e o outro.» Setsuna segura o copo nas duas mãos. «Entre nós dá para perceber quem vem carregado.»',
        },
      ],
    },
    {
      id: 'afericao',
      prompt: 'Conferir uma medida do mapa',
      opening: 'Setsuna mede do batente à extremidade da sombra e anota três distâncias. A menor vem de alguém que permaneceu agachado durante a contagem.',
      options: [
        {
          label: 'Usar a medida mais curta',
          reply: 'Ele dobra o papel para encaixar a marca. «Da próxima vez, traga alguém que nunca viu a muralha. Quero saber se esse caminho basta para quem não conhece o primeiro degrau.»',
        },
        {
          label: 'Manter as três medidas anotadas',
          reply: '«Ponho a letra pequena no risco alto.» Setsuna ocupa o verso com os números restantes. Na frente sobra espaço para desenhar quem chega com os braços ocupados.',
          connection: {
            encounter: 'haruki', answer: 0,
            reply: 'Você desenha a janela entre galhos que Haruki mostrou. Setsuna inclina a página até olhar do ponto mais baixo. «Se ele alcança a estrela daqui, o erro estava na altura da minha régua.»',
          },
        },
      ],
    },
  ],
  lara: [
    {
      id: 'lua-de-papel',
      prompt: 'Olhar o que há na caixa de agulhas',
      opening: 'Lara abre a caixa para buscar linha. Na tampa, uma lua de papel traz um círculo a lápis que ninguém conseguiu acertar com a tesoura.',
      options: [
        {
          label: 'Segurar a tampa para ela',
          reply: 'Ela passa a linha pela agulha sem tirar os olhos do papel. «Na enfermaria, uma menina cortou essa lua para a janela. Ainda tem pó no verso.» Lara fecha a caixa com as duas mãos.',
        },
        {
          label: 'Perguntar se pode copiar a lua no mapa',
          reply: 'Lara lhe dá um pedaço de papel velho. «Tente de um fôlego só, como ela fez.» Quando sobra uma quina, ela aprova com um aceno e guarda a tesoura.',
          connection: {
            encounter: 'haruki', answer: 1,
            reply: 'Você escolhe um graveto como régua. Lara deixa você usá-lo até o segundo arco e depois o tira. «A criança virou o papel aqui. Se endireitar o resto, perde a parte dela.»',
          },
        },
      ],
    },
    {
      id: 'degrau',
      prompt: 'Seguir os passos de Lara',
      opening: 'Lara sobe um degrau e espera. Você ouve o pano da própria manga na parede. Ela volta só o suficiente para apontar a tábua sob seus pés.',
      options: [
        {
          label: 'Repetir o passo e ouvir a madeira',
          reply: 'A tábua range de novo. Lara deixa você terminar de subir. «Na próxima vez que andar aqui com sono, ponha uma mão no corrimão. A madeira pode avisar que chegou ao degrau quebrado.»',
        },
        {
          label: 'Perguntar quando o silêncio ajuda',
          reply: '«Quando alguém precisa parar de ouvir a guerra por um instante.» Lara empurra a porta da enfermaria só até caber o ruído manso da água na bacia.',
          connection: {
            encounter: 'mizuki', answer: 0,
            reply: 'Lara reconhece a caneca menor que Mizuki deixou na trilha. «Ponha na bacia. Vai fazer barulho, e quem estiver acordado vai saber que chegou água.»',
          },
        },
      ],
    },
    {
      id: 'minazuki',
      prompt: 'Perguntar pela Minazuki Sanguínea',
      opening: 'Sob o pano do punho, o vermelho da Minazuki Sanguínea acompanha a luz que entra de lado. Lara deixa a mão pousada sobre a bainha.',
      options: [
        {
          label: 'Perguntar o que pesa depois de um cerco',
          reply: '«Às vezes me chamam para agradecer antes de saber se a enfermaria dormiu.» Lara alisa o lençol perto da janela. «De manhã, eu prefiro que me procurem para ajudar com a roupa de cama.»',
        },
        {
          label: 'Perguntar como sabe a hora de baixar a espada',
          reply: 'Lara encosta a ponta da bainha no chão. «Se estiver olhando só para o que vem de fora, posso passar a noite inteira de pé. Alguém aqui dentro precisa poder me chamar pelo nome.»',
        },
      ],
    },
    {
      id: 'parede',
      prompt: 'Refazer o caminho sem as tochas',
      opening: 'As marcas de giz da passagem estão quase gastas. Lara passa a manga por cima de uma pedra lisa. Lá embaixo, outro risco ainda áspero indica a curva.',
      options: [
        {
          label: 'Percorrer o corredor com a mão na pedra',
          reply: 'O primeiro risco áspero aparece antes do degrau. O segundo existe dos dois lados do muro. «A cartógrafa marcou a volta também. Pensou em quem ia sair para buscar os outros.»',
        },
        {
          label: 'Marcar a curva para alguém mais baixo',
          reply: 'Lara abaixa o pano da janela e fica ao seu lado. «Faça um risco curto onde o chão é bom. Quem quiser seguir a voz de perto vai ter onde encostar o pé.»',
          connection: {
            encounter: 'setsuna', answer: 0,
            reply: 'Você usa a medida baixa de Setsuna. Lara deixa a unha no ponto em que a linha termina. «Era essa altura que faltava. A menina do recorte chegou sozinha a essa curva.»',
          },
        },
      ],
    },
  ],
  tsumugi: [
    {
      id: 'ponta-solta',
      prompt: 'Olhar a ponta solta do fuso',
      opening: 'Tsumugi passa o fuso de uma mão para a outra. O fio se estende por cima das letras sem colar na chapa. Ela deixa a ponta sobre a mesa, ao seu alcance.',
      options: [
        {
          label: 'Pedir que explique o que acontece ao puxar',
          reply: '«Se for sua lembrança, você escolhe se quer dar mais linha.» Ela recolhe o fuso para o próprio colo. «Também pode pedir que eu pare. Mesmo depois de começar.»',
        },
        {
          label: 'Prender a linha no papel com um clipe',
          reply: 'Ela examina o improviso e usa as duas mãos para girar o fuso. «Assim ainda dá para trocar o papel inteiro.» Por um momento parece aliviada de poder olhar só para o fio.',
        },
      ],
    },
    {
      id: 'calco',
      prompt: 'Examinar o calço do tear',
      opening: 'Tsumugi encosta o pé no pedal. O calço tem duas marcas de serra e uma medida escrita com a caligrafia angulosa da guarita.',
      options: [
        {
          label: 'Perguntar quem escreveu a medida',
          reply: '«Iwao riscou a altura da última vez. Haruki cortou de novo quando eu pedi.» Tsumugi usa o pedal para trazer o tecido mais perto. «Desta vez eu estava aqui para dizer onde doía.»',
        },
        {
          label: 'Ajudar a firmar o banco',
          reply: 'Ela senta e o banco para de oscilar. «Sente aqui um pouco quando eu levantar. Quero saber como ficou para alguém mais alto.»',
          connection: {
            encounter: 'haruki', answer: 0,
            reply: 'Você conta que Haruki mostrou uma estrela da altura do ninho. Tsumugi aproxima o banco de uma fresta na parede. «Vamos ver o que essa altura revela sem estragar onde meus pés alcançam.»',
          },
        },
      ],
    },
    {
      id: 'caderno-de-curas',
      prompt: 'Abrir o caderno de curas',
      opening: 'A capa do caderno se abre sozinha na página em que falta uma coluna. Tsumugi apoia o dorso do fuso sobre o rasgo para você não prender o dedo.',
      options: [
        {
          label: 'Perguntar o que costumava estar na coluna',
          reply: '«Os anos que eu perdia depois da Gênese. As pessoas começaram a ler só aquele lado da página.» Ela vira a folha. «Aqui ainda estão os nomes de quem chegou em casa.»',
        },
        {
          label: 'Ler um dos nomes em voz alta',
          reply: 'Ela endireita o caderno ao ouvir o sobrenome. «Ele queria lembrar como a mãe chamava para o jantar. Quando voltou a reconhecer a própria voz, ficou mais fácil perguntar aos vizinhos.»',
          connection: {
            encounter: 'lara', answer: 1,
            reply: 'Você deixa no sobrenome a pausa do compasso que Lara ensinou. Tsumugi espera com as mãos quietas. «Foi nesse silêncio que ele respirou antes de falar. Lara ficou atrás da porta até a gente chamar.»',
          },
        },
      ],
    },
    {
      id: 'margem',
      prompt: 'Pedir ajuda com a margem do mapa',
      opening: 'Ela compara o mapa com uma página de costura. Nas pontas vazias, só os furos da agulha seguem de um lado até o outro.',
      options: [
        {
          label: 'Deixar espaço para escrever depois',
          reply: 'Tsumugi protege a borda com uma tira fina e deixa o centro solto. «A mulher que fez o mapa sabia que a gente ia andar por lugares que ela nunca pisou. Abre aqui no meio.»',
        },
        {
          label: 'Costurar as bordas sem fechar a dobra',
          reply: 'Ela faz o nó por baixo. O papel abre com uma mão, sem perder o fio. «Quem chegar carregando alguém ainda vai conseguir saber para que lado fica a guarita.»',
          connection: {
            encounter: 'kyoya', answer: 1,
            reply: 'Tsumugi põe a curva larga que você copiou com Kyōya do lado de fora da dobra. «Agora dá para descobrir como o irmão passa sem precisar abrir o mapa todo.»',
          },
        },
      ],
    },
  ],
  raizo: [
    {
      id: 'oleo',
      prompt: 'Recuperar a lamparina da escada',
      opening: 'Junto à fresta, a lamparina está acesa com uma chama pequena. O óleo ainda alcança o risco de quando você chegou. Do outro lado, a Amarelo-Raio ressoa contra a bancada.',
      options: [
        {
          label: 'Levar a chama até o patamar superior',
          reply: 'No primeiro degrau, a chama se dobra na direção da escada boa. Quando você alcança o corrimão, a afiação recomeça. Um gancho vazio na parede tem exatamente a largura da alça.',
        },
        {
          label: 'Deixar outra lamparina limpa perto da porta',
          reply: 'A lamparina se move pela largura de um dedo. Raizō puxa a nova pela base e devolve a velha pelo bico, sem deixar a chama chegar à madeira.',
        },
      ],
    },
    {
      id: 'viga',
      prompt: 'Investigar o ruído na viga',
      opening: 'Os pregos vibram quando a lâmina encosta na pedra. Um deles ficou espetado durante uma ronda. A tábua ao lado mantém o risco de onde a cartógrafa media o corredor.',
      options: [
        {
          label: 'Afastar a lamparina da viga',
          reply: 'A luz muda e revela um calço preso atrás dos pregos. Três estalos vêm da clausura. O terceiro coincide com a queda de uma lasca que já estava solta.',
          connection: {
            encounter: 'iwao', answer: 0,
            reply: 'No registro de Iwao, o mesmo calço aparece sob a palavra manutenção. Você muda a lanterna de lado e vê o ano riscado na madeira. Do outro lado, a pedra da Amarelo-Raio para de raspar.',
          },
        },
        {
          label: 'Marcar o ponto para a próxima ronda',
          reply: 'Você desenha uma seta no assoalho. A fresta escurece quando Raizō se aproxima. Depois surge um pedaço de giz mais grosso, por baixo da porta.',
        },
      ],
    },
    {
      id: 'agulha',
      prompt: 'Examinar a agulha sem tocar na porta',
      opening: 'Há uma agulha de cobre na bancada do lado de fora, pousada sobre um disco de ardósia. Quando a Amarelo-Raio muda de ângulo, a ponta gira e para perto de um sulco.',
      options: [
        {
          label: 'Acompanhar o movimento sem segurar o disco',
          reply: 'A agulha encontra o sulco e volta pelo mesmo caminho. A cada volta, Raizō espera mais um pouco antes de mover a lâmina. Dá para desenhar o percurso sem manter o disco fixo.',
        },
        {
          label: 'Copiar no mapa os dois pontos em que ela parou',
          reply: 'Você risca dois traços. Do outro lado vem um estalo curto. A ponta se detém uma terceira vez no vão entre as marcas, tempo suficiente para anotar o meio.',
        },
      ],
    },
    {
      id: 'caneca',
      prompt: 'Deixar água no corredor',
      opening: 'O chão ao redor da porta tem uma rodela sem pó, da largura de um copo. A Amarelo-Raio volta ao descanso. O zumbido afina até caber no silêncio da escada.',
      options: [
        {
          label: 'Pousar a água no círculo de pedra',
          reply: 'A superfície fica imóvel. Quando você passa de volta, o copo está vazio no mesmo círculo, com os dedos da alça voltados para o caminho.',
          connection: {
            encounter: 'mizuki', answer: 0,
            reply: 'A caneca de Mizuki cabe sem sobrar um dedo. Mais tarde Raizō devolve a vasilha com um seixo dentro, para ela não tombar vazia no caminho de volta.',
          },
        },
        {
          label: 'Pôr a água na escada e dar espaço',
          reply: 'Você sobe sem esperar resposta. Lá em cima, vem um toque de cerâmica no piso. Antes que a afiação volte, a sombra da caneca alcança a porta.',
        },
      ],
    },
  ],
  kyoya: [
    {
      id: 'elo-oco',
      prompt: 'Inspecionar um elo da Liturgia Rasgada',
      opening: 'Kyōya recolhe a corrente até o gancho bater no parapeito. Um dos elos tem o lado de dentro áspero. Ele o separa com a ponta da foice para você ver.',
      options: [
        {
          label: 'Perguntar como achou a ferrugem',
          reply: '«O elo canta mais baixo quando já está oco.» Ele deixa a corrente descer dois palmos e a recolhe devagar. «Ouvi só quando precisei voltar por aqui no escuro.»',
        },
        {
          label: 'Ajudar a testar a folga do gancho',
          reply: 'O gancho oscila, mas aguenta. Kyōya lhe entrega a ponta livre. «Viu? Agora você sabe onde segurar se eu precisar usar as duas mãos.»',
          connection: {
            encounter: 'ranmaru', answer: 0,
            reply: 'Você reconhece a largura do pino que Ranmaru tirou da ponte. Kyōya faz o gancho passar pela peça. «Eu me apoiei aqui quando torci o pé. Ele anotou a saída no lugar onde eu tinha largado a corrente.»',
          },
        },
      ],
    },
    {
      id: 'livro-da-ponte',
      prompt: 'Olhar a página que ele carrega',
      opening: 'Na frente da folha, a cartógrafa desenhou um desvio. O verso é um trecho de manual com o começo de uma frase que Kyōya conhece de cor.',
      options: [
        {
          label: 'Perguntar por que lembra do manual',
          reply: '«A gente repetia até o mestre cansar de ouvir. Ranmaru errava de propósito para eu ter tempo de aprender o final.» Ele dobra a folha deixando o mapa por fora.',
        },
        {
          label: 'Copiar o desvio sem levar o original',
          reply: 'Kyōya segura a beira da folha com o pulso. «Pode deixar essa parte sem tinta. É onde a gente precisou abrir passagem à mão.» Ele arrasta a corrente para que você tenha luz.',
          connection: {
            encounter: 'tsumugi', answer: 0,
            reply: 'A linha que Tsumugi deixou na borda segura sua cópia. Kyōya aponta a parte em branco. «Deixe vazio aí também. Se alguém passar depois, vai ter onde escrever como conseguiu.»',
          },
        },
      ],
    },
    {
      id: 'vigia-da-fresta',
      prompt: 'Acompanhar Kyōya até a fresta',
      opening: 'Kyōya mede a abertura entre duas colunas com o antebraço. O Dogma Partido riscou o lado de fora. Do outro lado, a cartógrafa anotou a mesma largura sem usar a régua.',
      options: [
        {
          label: 'Examinar o risco do Dogma Partido',
          reply: '«Meu irmão anda na frente quando acha que cabe.» Kyōya vira o próprio ombro para passar. «Na volta eu apontei a curva. Ele precisou carregar o porrete atravessado.»',
        },
        {
          label: 'Avisar que há uma pedra frouxa no meio',
          reply: 'Ele coloca o pé antes da pedra e passa a corrente entre as colunas. Ninguém precisa atravessar para testar a passagem. «Agora pode desenhar onde ela realmente abre.»',
          connection: {
            encounter: 'ranmaru', answer: 1,
            reply: 'Você mostra a marca baixa que Ranmaru guardou. Kyōya prende a corrente na fresta daquela altura. «Ele ainda lembra onde eu fico esperando.» Quando recolhe a ponta, fica olhando a curva por mais um instante.',
          },
        },
      ],
    },
    {
      id: 'nome-fora',
      prompt: 'Perguntar quem usava a saída do Arquivo',
      opening: 'Ao passar a corrente, Kyōya descobre uma lista de nomes riscados num pilar. As linhas parecem organizadas como as do Arquivo, mas a última termina no meio da altura dele.',
      options: [
        {
          label: 'Perguntar o que significam os riscos',
          reply: '«Gente do lado de fora que subiu para buscar alguém.» Kyōya limpa um dos nomes com a manga. «A cartógrafa escrevia aqui quando ia levar uma cópia do mapa para outras mãos.»',
        },
        {
          label: 'Deixar um espaço para quem ainda vai subir',
          reply: 'Kyōya apanha um giz, pensa e devolve. «Melhor deixar o giz embaixo. Se alguém vier com um nome, consegue alcançar sem pedir licença.»',
        },
      ],
    },
  ],
  mizuki: [
    {
      id: 'medida-do-cantaro',
      prompt: 'Olhar a medida dentro do Cântaro',
      opening: 'Mizuki inclina a urna até você ver um risco na cerâmica. A água que alcança esse ponto é pouca para o volume do Cântaro do Oásis inteiro.',
      options: [
        {
          label: 'Perguntar como sabe quanto reservar',
          reply: '«A cozinha usa mais água quando chega uma caravana. De resto, conto as mesas.» Mizuki enche até a marca. «A cartógrafa mediu o caminho daqui contando onde dava para reabastecer.»',
        },
        {
          label: 'Aprender a encher sem passar da marca',
          reply: 'Mizuki espera você apoiar a urna na borda da cisterna. Quando chega ao risco, indica que incline para trás. «Agora enche duas mudas. Se alguém pedir para beber, ainda temos margem no outro cântaro.»',
          connection: {
            encounter: 'iwao', answer: 1,
            reply: 'Mizuki solta uma das voltas do nó que Iwao lhe entregou. A ponta alcança o risco da urna. «Era a medida da água para quem chegava até aqui pela linha azul. Guarde o nó onde possa tirar com a mão molhada.»',
          },
        },
      ],
    },
    {
      id: 'canteiro-de-lia',
      prompt: 'Acompanhar Mizuki até o canteiro de Lia',
      opening: 'Ao abrir um sulco com os dedos, Mizuki encontra uma pedra redonda com um lado coberto de musgo. «Lia pediu uma data para escrever na etiqueta. Ainda estamos esperando a próxima folha.»',
      options: [
        {
          label: 'Regar só o seixo',
          reply: 'A água se espalha no musgo e quase nada chega à terra. Mizuki abaixa a mão para conter a enxurrada. «Até Lia aceitar que isso era um broto, regamos muito vaso vazio.»',
          connection: {
            encounter: 'haruki', answer: 0,
            reply: 'Você busca a nesga de céu que Haruki mostrou. Dali a pedra ganha um lado iluminado. Mizuki a vira com dois dedos. «Ele achou um lugar para esse musgo em que nem precisa mudar o vaso.»',
          },
        },
        {
          label: 'Deixar a etiqueta perto da borda',
          reply: 'Mizuki traz um caco de telha para segurar a etiqueta longe da umidade. «A cartógrafa anotou o caminho da água. Lia quer anotar o que cresceu. Uma precisa da margem da outra.»',
        },
      ],
    },
    {
      id: 'comporta',
      prompt: 'Perguntar para onde vai a água da nascente',
      opening: 'Sob o piso, o som de água some por um instante numa curva fechada. Mizuki bate de leve na tampa e o ruído volta mais perto de seus pés.',
      options: [
        {
          label: 'Descer os dedos pela canaleta aberta',
          reply: 'Você acompanha a descida até a canaleta virar sob a pedra. «Uma saída é para dentro. A outra passa por baixo da muralha.» Mizuki recolhe um caroço preso na boca do canal.',
        },
        {
          label: 'Descobrir qual canal alcança quem está fora',
          reply: 'Mizuki larga uma folha no fio da água. Ela só reaparece do outro lado da soleira. «A cartógrafa queria um ponto de água que ninguém precisasse atravessar o portão para alcançar.»',
          connection: {
            encounter: 'kyoya', answer: 0,
            reply: 'Sua cópia da saída de Kyōya coincide com a canaleta que some sob a pedra. Mizuki põe a folha na água. «Ele achou caminho para voltar também. Até do lado de fora, essa boca serve a qualquer viajante.»',
          },
        },
      ],
    },
    {
      id: 'jarra-sem-juramento',
      prompt: 'Virar a jarra perto da ponte',
      opening: 'A jarra baixa aparece sempre na mesma pedra, num trecho com espaço para pousar uma arma comprida. Mizuki enche a jarra e afasta a própria urna.',
      options: [
        {
          label: 'Perguntar para quem foi deixada',
          reply: '«Chosen gosta de achar água sem ter de interromper uma conversa.» Mizuki gira a alça para o lado da areia. «Se alguém chegar antes, pode beber. A gente enche de novo.»',
        },
        {
          label: 'Levar outra jarra para depois da curva',
          reply: '«Pegue a que tem duas alças. Quando o caminho estiver pesado, dá para dividir.» Mizuki para junto à ponte para decidir com você até onde vale descer.',
          connection: {
            encounter: 'chosen', answer: 1,
            reply: 'Você conta que Chosen voltou à guarita com duas canecas. Mizuki lhe entrega a jarra e ajeita a alça mais firme. «Agora ela tem onde encher as duas antes de subir.»',
          },
        },
      ],
    },
  ],
  haruki: [
    {
      id: 'teia',
      prompt: 'Olhar a teia na bainha da Adormecida',
      opening: 'Haruki vira as costas só para mostrar de perto. A bainha está selada. Um fio desce do cabo até o capuz dele e sobe de novo com o vento.',
      options: [
        {
          label: 'Ajudar a tirar areia sem romper o fio',
          reply: 'Ele segura as duas pontas enquanto você sopra. «Pronto. Agora pode passar alguém por baixo.» Haruki espera a aranha chegar na parte de trás da bainha antes de se virar.',
        },
        {
          label: 'Perguntar como usa a espada com teia',
          reply: '«Eu levo a espada. Ela leva a teia.» Haruki abaixa o ombro para caber sob o galho. «Se o cabo prendesse aqui todo dia, eu mudava de caminho.»',
        },
      ],
    },
    {
      id: 'capuz',
      prompt: 'Tentar encontrar a estrela do ninho',
      opening: 'O ninho fica mais baixo do que parecia de pé. Haruki se ajoelha até encostar os cotovelos na pedra e mostra onde a figueira abre no alto.',
      options: [
        {
          label: 'Ajoelhar junto e esperar o vento',
          reply: 'Quando duas folhas se separam, sobra um rasgo breve de céu. Haruki sussurra para guardar o lugar. «Se o galho mexer, espera. A estrela vai continuar ali.»',
          connection: {
            encounter: 'setsuna', answer: 0,
            reply: 'Você marca a altura dos dois riscos de Setsuna. Haruki aponta o de baixo e tira a mão depressa para não encobrir a nesga. «Quando ele vier medir, fala para trazer joelheira.»',
          },
        },
        {
          label: 'Desenhar o galho como a cartógrafa viu',
          reply: 'Haruki segura o papel por baixo. «Deixa a ponta torta. É ela que a gente vai achar de noite.» No mapa, o galho cabe de um jeito que o ninho inteiro jamais caberia.',
        },
      ],
    },
    {
      id: 'sementes-do-leste',
      prompt: 'Examinar os vasos que vieram do Leste',
      opening: 'As etiquetas dos vasos estão em branco. Haruki arranca duas folhas mortas da borda e põe as duas de volta, viradas para o chão.',
      options: [
        {
          label: 'Perguntar o que vai crescer',
          reply: '«Se crescer, eu te mostro. Se a gente adivinhar agora, pode acabar chamando a planta errada a vida inteira.» Ele afasta a terra de uma bolinha verde que ainda não abriu.',
        },
        {
          label: 'Ajudar a alinhar os vasos perto da água',
          reply: 'O vaso mais pesado tem um seixo protegido no fundo. Haruki pede que você carregue com o dedo tapando o furo. Assim chegam ao canteiro com o musgo ainda molhado.',
          connection: {
            encounter: 'mizuki', answer: 1,
            reply: 'Você leva o vaso pelo sulco que Mizuki abriu para Lia. Haruki encontra logo o ponto menos fundo. «Vamos regar aqui. Do outro lado a água já vai onde precisa.»',
          },
        },
      ],
    },
    {
      id: 'banco-de-madeira',
      prompt: 'Ver para que serve o calço de madeira',
      opening: 'Haruki tem um pedaço de madeira no colo. No lugar onde deixaria a lâmina, ele desenhou uma medida pequena com carvão.',
      options: [
        {
          label: 'Perguntar para quem é o calço',
          reply: '«Tsumugi. Eu deixava o banco igual ao de todo mundo. Aí ela me mostrou que ficava na ponta do pé para alcançar.» Ele põe a peça ao lado da marca. «Essa vez foi ela que riscou.»',
        },
        {
          label: 'Levar o calço até o Arquivo com ele',
          reply: 'Ele entrega a madeira, testa a ponta do fio da teia e escolhe o caminho mais largo. «Passa primeiro. Se na volta tiver alguém no degrau, eu sei por onde desviar.»',
          connection: {
            encounter: 'tsumugi', answer: 1,
            reply: 'Você dobra a folha com uma mão como Tsumugi mostrou. Haruki põe o calço por baixo do papel para a unha não amassar a borda. «Agora dá para levar o mapa e segurar no corrimão.»',
          },
        },
      ],
    },
  ],
  ranmaru: [
    {
      id: 'escombros',
      prompt: 'Examinar a cabeça do Dogma Partido',
      opening: 'Para apoiar o kanabō, Ranmaru escolhe a quina em que a forja deixou uma face lisa. Os pedaços reaproveitados ainda têm furos de encaixes antigos.',
      options: [
        {
          label: 'Perguntar de onde veio o ferro',
          reply: '«Uma travessa de ponte, duas dobradiças e o que sobrou de um poste.» Ele bate no lado achatado. «Esse pedaço estava bom para segurar peso. Ficou assim.»',
        },
        {
          label: 'Ajudar a encontrar um apoio para a arma',
          reply: 'Ranmaru examina o tijolo que você pegou e vira o lado inteiro para baixo. «Se tiver de mudar, tira o peso primeiro. Tem gente que só descobre quando o chão vem junto.»',
        },
      ],
    },
    {
      id: 'volta-pela-ponte',
      prompt: 'Perguntar como os irmãos voltaram pela ponte',
      opening: 'Ranmaru aponta uma curva que parece pequena vista de longe. O desgaste na pedra sobe até a altura do cabo de sua arma.',
      options: [
        {
          label: 'Perguntar como ele carregou o irmão',
          reply: '«Kyōya segurou no meu ombro. Eu carreguei o peso que deu.» Ranmaru refaz o passo mais curto embaixo da ponte. «Na curva, tinha um risco indicando que depois dela dava para parar.»',
          connection: {
            encounter: 'kyoya', answer: 1,
            reply: 'Você abre a cópia da curva que Kyōya lhe pediu para alargar. Ranmaru põe a mão por cima da linha. «Foi aqui. Ele ainda teve tempo de achar que meu porrete ocupava espaço de dois.»',
          },
        },
        {
          label: 'Procurar uma maneira de cruzar sem carregar tudo',
          reply: 'Ranmaru deixa o porrete na ponta seca e passa sem ele. Demora para voltar. «Se a gente tiver de tirar mais alguém daqui, me lembra de deixar espaço nas mãos.»',
        },
      ],
    },
    {
      id: 'pulso',
      prompt: 'Perguntar pelo gesto no pulso',
      opening: 'Ao ouvir a água da cisterna bater na pedra, Ranmaru esfrega os pulsos onde antes estavam as Joias. Para assim que percebe seu olhar.',
      options: [
        {
          label: 'Perguntar de que som ele se lembrou',
          reply: '«Na Biblioteca tinha uma tubulação ruidosa atrás do quarto. Meu irmão dormia cedo. Ele vinha deitar do meu lado quando a parede começava a tremer.» Ranmaru afasta o polegar da cicatriz.',
        },
        {
          label: 'Sentar sem insistir na pergunta',
          reply: 'Ranmaru deixa o antebraço apoiado na pedra e ouve a água até a onda passar. «Se for marcar um ponto bom para descanso, põe esse. Ninguém precisa ver da torre.»',
          connection: {
            encounter: 'mizuki', answer: 1,
            reply: 'Você aponta o sulco que Mizuki abriu. Ranmaru olha onde a água reaparece e deixa a mão cair sem esfregar a cicatriz. «Esse barulho termina antes das estantes. Marca aqui para descansar.»',
          },
        },
      ],
    },
    {
      id: 'desenho-no-tijolo',
      prompt: 'Pedir para ver o tijolo riscado',
      opening: 'Ranmaru tira um tijolo solto debaixo do degrau. De um lado há carvão. Do outro, a marca de um teste de força que quebrou um canto.',
      options: [
        {
          label: 'Copiar o desenho antes de recolocar a peça',
          reply: 'Ranmaru mantém o tijolo de lado até você copiar o risco. Depois baixa a parte pintada para a terra. «A chuva pode levar o carvão. Agora o desenho tem outra casa.»',
        },
        {
          label: 'Calçar o degrau com o lado firme',
          reply: 'Ele testa o degrau com a bota. A pedra para de tombar. «A cartógrafa deixava um risco onde dava para firmar o pé. Dá para fazer o mesmo hoje.»',
          connection: {
            encounter: 'lara', answer: 0,
            reply: 'Você usa o giz da passagem para marcar o apoio recém-firmado. Ranmaru encosta o polegar na marca. «Alguém mais baixo vai sentir o degrau inteiro antes de ver a cara de quem o pôs aqui.»',
          },
        },
      ],
    },
  ],
  chosen: [
    {
      id: 'a-sem-nome',
      prompt: 'Perguntar onde Chosen deixa a Sem-Nome',
      opening: 'Há grãos de areia agarrados ao couro da mão de Chosen. Ela esfrega o polegar no indicador como quem ainda está sentindo a textura do punho.',
      options: [
        {
          label: 'Perguntar se alguém já tentou dar nome à espada',
          reply: '«Tentaram. Sempre botavam o que esperavam que ela fizesse.» Chosen abre a mão. «A minha escolha foi deixar o lugar vazio.»',
        },
        {
          label: 'Perguntar se ela gosta de caminhar sem a espada',
          reply: '«No começo volto para buscar antes de sair da sombra. Se alguém me espera mais adiante, às vezes consigo chegar de mãos vazias.»',
          connection: {
            encounter: 'chosen', answer: 1,
            reply: 'Chosen olha para as duas canecas que trouxe à guarita. «Dá para caminhar com outras coisas nas mãos. Acho que Iwao ainda está esperando eu voltar para buscar a espada.»',
          },
        },
      ],
    },
    {
      id: 'arte-de-chamar',
      prompt: 'Perguntar quem ensinou seu nome aos viajantes',
      opening: 'Chosen desenha o som do próprio nome batendo os dedos sobre o cobre, uma vez de cada lado. «O primeiro que me chamou tinha a boca cheia de pó. Mesmo assim entendi.»',
      options: [
        {
          label: 'Repetir o nome como ela falou',
          reply: 'Chosen repete mais baixo para conferir. Depois espera você dizer o seu. «Se eu chamar da próxima vez, olha para trás mesmo que não veja a espada.»',
          connection: {
            encounter: 'chosen', answer: 0,
            reply: 'Ela reconhece o mesmo jeito que você a ouviu chamar de si na duna. «Da outra vez eu falei para ver se conseguia ouvir. Agora quero saber se você escuta quando virar a esquina.»',
          },
        },
        {
          label: 'Perguntar se a cartógrafa ouviu esse nome',
          reply: '«Antes da primeira dobra. Ela perguntou se podia anotar perto de um lugar em que eu quisesse voltar.» Chosen vira o cobre para o lado sem riscos. «Escolhi um trecho fora do portão.»',
        },
      ],
    },
    {
      id: 'fora-do-circulo',
      prompt: 'Olhar o lado de fora do círculo',
      opening: 'Chosen estende a mão como se quisesse localizar a largura da sombra da muralha. «Eles medem até aqui. Mais adiante tem uma parte da estrada que só aparece cedo.»',
      options: [
        {
          label: 'Perguntar o que ainda falta no mapa',
          reply: '«Um lugar em que dê para esperar sem ser contado entre as coisas que precisam de guarda.» Chosen põe a mão no papel, ao norte da duna. «Quando as pedras do caminho sumirem na areia, procura onde as torres fazem sombra. Ali ainda deixam duas lanternas acesas.»',
          connection: {
            encounter: 'mizuki', answer: 0,
            reply: 'Ao ver a caneca da trilha, Chosen aponta a estrada entre a água e a duna. «Eu passava direto. Agora sei onde dá para parar um pouco antes de escolher se volto.»',
          },
        },
        {
          label: 'Marcar um ponto de descanso perto da estrada',
          reply: 'Ela aproxima a ponta do dedo e segura a página contra o vento. «Deixa espaço dos dois lados. Tem gente que chega cansada de olhar só na direção que mandaram.»',
        },
      ],
    },
    {
      id: 'recado',
      prompt: 'Pedir o último recado da cartógrafa',
      opening: 'Chosen vira a chapa até os riscos ficarem de lado. Onde o cobre foi gasto pelos dedos, a luz bate lisa. Ela fica olhando aquele pedaço enquanto lembra.',
      options: [
        {
          label: 'Perguntar o que ela queria que fosse guardado',
          reply: '«Ela me deu a chapa para segurar. Quando devolvi, disse que cabia um nome aqui e que ainda tinha gente por chegar.» Chosen oferece a face lisa para você tocar.',
          connection: {
            encounter: 'tsumugi', answer: 0,
            reply: 'Chosen reconhece a emenda da linha violeta. «Ela falou que, quando alguém completasse o desenho, ainda ia sobrar a margem para os outros.» Chosen apoia a mão na beirada e deixa o centro livre.',
          },
        },
        {
          label: 'Perguntar a quem ela entregaria o mapa',
          reply: '«A quem viesse a pé.» Chosen passa o cobre para sua mão e espera até você encontrar um jeito de guardar sem dobrar. «O caminho dela começava muito antes dos portões.»',
        },
      ],
    },
  ],
}
