# Clã Retsu — O Santuário do Deserto

**O nome que o céu guardou** é um livro-jogo no Santuário do Deserto.
Você chega com um mapa sem assinatura e escolhe que pista seguir. Cada encontro
muda o enquadramento do cenário 3D e deixa uma lembrança no mapa.

[Jogar no GitHub Pages](https://viniciuslks7.github.io/santuario-retsu/)

## A travessia

- Nos Portões, fale com Iwao e escolha a muralha ou os Jardins. O Arquivo abre com duas lembranças, o Observatório com três e a duna de Chosen com nove.
- Use o **Mapa** para escolher um destino ou revisitar um encontro. Alterne entre a planta e a maquete 3D. Ative **Caminhar entre regiões** para percorrer a trilha. Ao chegar, examine o objeto do marco para anotar sua história.
- Conheça os dez herdeiros em retratos próprios. As conversas opcionais retomam respostas de outros encontros. Depois de conversar, arraste a arma para girá-la em 3D.
- A Galeria dos Faróis, o Arquivo Inferior e a Câmara da Nascente liberam um mecanismo após a conversa com duas testemunhas. Opere a peça na cena ou nos controles abaixo da pista. Volte ao exterior para ver os efeitos de cada reparo.
- No **Observatório**, trace nove constelações pelo céu 3D ou pela carta. O traçado parcial acompanha a troca de visualização. As cartas reunidas revelam o nome escondido e podem ser baixadas em SVG.
- Reúna as três peças, converse com Chosen e termine o céu para entrar na Câmara da Cartógrafa. Monte o mapa e decida seu destino. O epílogo de Lia acompanha essa decisão em três cenas jogáveis.
- A **Caderneta** reúne a sequência de encontros, as peças, o céu e os finais descobertos. Em **Escolher partida**, você pode iniciar outra travessia. As partidas ficam separadas neste navegador.
- Em **Opções**, ajuste som, qualidade, movimento e tamanho do texto. A narração aparece quando o navegador oferece uma voz local em português. O modo de foto esconde a interface e salva a cena 3D em PNG.
- Se o dispositivo estiver sem WebGL, as escolhas, os mecanismos, as cartas e o epílogo continuam disponíveis com ilustrações de cada etapa.

## Exploração livre

Ao concluir a conversa com Chosen, visite o santuário livremente pelo botão **Exploração livre**. As crônicas e os links antigos também dão acesso ao conteúdo de referência.

- Arraste para orbitar; use a roda do mouse ou dois dedos para aproximar.
- Em **Caminhar pelo santuário**, ande com `WASD`, segure `Shift` para correr e mova o mouse para olhar. As setas ↑/↓ avançam e recuam, e ←/→ giram a câmera. Abra o mapa com `M` para marcar um destino.
- No celular, arraste o controle circular com um dedo e gire a câmera com o outro. Estique o controle além da borda para correr. **Passo contínuo** permite caminhar sem segurar o controle.
- Aproxime-se de um dos dez personagens e toque em **Conversar** ou aperte `Q`. A tecla `F` interage com o lugar ou artefato próximo e também inicia conversas quando só há um personagem ao alcance. **Voltar à caminhada** mantém o ponto e a direção.
- Cada uma das 15 trilhas deixa uma lembrança na paisagem e um assunto de conversa. Em **Caderneta → Atos**, confira suas escolhas e revisite quem tem algo a contar. Algumas combinações revelam uma cena extra.
- No ciclo de luz, as lanternas se acendem ao anoitecer. Rajadas de areia apagam as pegadas. Toque no alto-falante durante a caminhada para ouvir os sinos, o papel no Arquivo e as aves dos Jardins.
- Na caminhada, dois lampiões marcam uma passagem fora do círculo. A primeira visita registra o local no mapa, e as descobertas de cada sala ficam na caderneta da partida.
- Escolha uma arma no cenário ou no catálogo para inspecionar e conhecer seu herdeiro.
- Na inspeção, arraste a arma para girá-la; `Esc` retorna ao santuário.
- Use **Lugares do mundo** para viajar ao portal, ao arquivo e ao oásis.
- Em **Mapa dos ecos**, siga a travessia de Lia. Toque no sino, no livro ou na gota no cenário, ou abra **Investigar o eco** no painel do lugar. Cada relato traz pistas para recuperar uma lembrança.
- Abra **As crônicas** para ler quatro capítulos, consultar o léxico e acompanhar a expedição.
- O progresso é salvo localmente no navegador. Nenhuma conta é necessária.
- Configure hora dourada, noite, dia, ciclo contínuo, qualidade e movimento reduzido.
- O som começa desligado. Cada herdeiro tem um tema musical procedural.
- Exporte a malha da arma como STL binário. A impressão pode exigir suportes e verificação no fatiador.

## Desenvolvimento

Requer Node.js 24 e npm.

```sh
cd frontend
npm ci
npm run dev
```

As histórias são arquivos estáticos carregados sob demanda. Não é necessário iniciar
um servidor de API. A pasta `backend` preserva o catálogo canônico original.
A versão pública usa somente `frontend/dist`.

```sh
npm run build
npm run preview
npm run lint
```

Para uma publicação em subdiretório, defina `VITE_BASE_PATH=/santuario-retsu/` durante o build.
Todos os modelos e retratos usam esse prefixo. Links diretos aceitam `?focus=lara`, `?place=oasis`, `?eco=gate` ou `?ceu=heron`. O link de carta segue a exigência das três lembranças. Cada visitante vê o próprio progresso.

## Publicação gratuita

O workflow `.github/workflows/pages.yml` instala, valida, compila e publica pelo GitHub Pages
a cada push em `main`. Em Settings → Pages, a origem deve ser **GitHub Actions**.
Não requer chave de API, banco de dados, servidor pago ou domínio próprio.

## Verificação

`npm run check:experience` executa a revisão de navegador com Chrome no Windows.
`npm run check:gamebook` testa as duas rotas iniciais, as travas, os dez encontros e retratos, a retomada e o livro-jogo por toque sem WebGL.
`npm run check:routes` percorre as 1.024 combinações de respostas na lógica dos encontros e joga duas partidas no navegador para conferir as 80 respostas opcionais e os registros na caderneta.
`npm run check:echoes` percorre os três enigmas por teclado e toque, testa o retorno à expedição e abre um link de eco com WebGL desabilitado.
`npm run check:observatory` abre o astrolábio pelo cenário, traça as nove constelações, verifica o nome em estrelas na lente e confere o SVG baixado. Também abre a carta por link direto com WebGL desabilitado.
`npm run check:sky-tracing` testa estrelas clicáveis, tentativas, traçado parcial, recarga e troca entre carta e céu.
`npm run check:travessia` percorre as investigações, a câmara, os dois desfechos e as etapas de Lia, com uma passagem sem WebGL a 320 px.
`npm run check:saves` verifica a migração de uma partida antiga e o isolamento entre partidas.
`npm run check:free-walk` verifica caminhada, toque, rotação da arma e captura em PNG.
`npm run check:character-mesh` valida as malhas dos dez herdeiros, a distância entre armas e rostos, os braços com e sem objetos e as duas versões das lembranças.
`npm run check:walk-render` compara os pixels de 30 vistas em três tamanhos de tela com e sem o recorte pela câmera. Confere a redução de triângulos, o repouso com som e movimento reduzido e a retomada por toque.
`npm run check:residents` confere os dez personagens, os dois resultados de cada trilha, as cenas extras, o áudio direcional e a corrida com dois toques.
`npm run check:paths` percorre os caminhos da história e da exploração livre por toque, incluindo a Biblioteca.
`npm run check:fortress` percorre a areia até a entrada, aciona os três mecanismos no cenário, confere a carta na caderneta e testa a retomada e a perda de WebGL.
Os testes usam o endereço local do Vite ou a URL fornecida em `RETSU_URL`.
As capturas locais ficam em `frontend/artifacts/review`, fora do Git.
O teste de publicação também verifica o build sob o prefixo `/santuario-retsu/`, com a API desligada.

## Tecnologia e direção artística

React, TypeScript, Vite, Three.js, React Three Fiber, Drei, GSAP e Zustand.
Arquitetura, dunas, materiais, água, partículas, armas e áudio são procedurais.
Os retratos dos dez herdeiros, de Lia e da cartógrafa foram gerados com ImageGen a partir dos textos do clã e otimizados em WebP.
Pisos, escombros, pedestais e lanternas usam instâncias para reduzir chamadas de desenho.
O modo leve reduz efeitos, resolução e frequência de atualização. As salas e a maquete são carregadas quando abertas. O deserto pausa quando um painel cobre a cena ou a aba fica oculta.

As fontes consultadas e as decisões de projeto estão em [docs/research.md](docs/research.md).
