# Clã Retsu — O Santuário do Deserto

**O nome que o céu guardou** é um livro-jogo no Santuário do Deserto.
Você chega com um mapa sem assinatura e escolhe que pista seguir. Cada encontro
muda o enquadramento do cenário 3D e deixa uma lembrança no mapa.

## A travessia

- Nos Portões, fale com Iwao e escolha a muralha ou os Jardins. O Arquivo abre com duas lembranças, o Observatório com três e a duna de Chosen com nove.
- Use o **Mapa** para escolher um destino ou voltar a um encontro. As respostas, o encontro atual e as constelações concluídas ficam salvos neste navegador.
- Conheça dez personagens com retratos próprios. Depois de uma conversa, observe e gire a arma do personagem em 3D.
- No **Observatório**, ligue as estrelas de nove constelações. Compare os traçados pela lente 3D e sobreponha as cartas para descobrir o nome escondido. A composição completa pode ser baixada em SVG.
- Em **Opções**, ative o som ou ajuste a qualidade 3D e as animações. O livro-jogo e as cartas continuam disponíveis sem WebGL.

## Exploração livre

Ao concluir a conversa com Chosen, visite o santuário livremente pelo botão **Exploração livre**. As crônicas e os links antigos também dão acesso ao conteúdo de referência.

- Arraste para orbitar; use a roda do mouse ou dois dedos para aproximar.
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
`npm run check:echoes` percorre os três enigmas por teclado e toque, testa o retorno à expedição e abre um link de eco com WebGL desabilitado.
`npm run check:observatory` abre o astrolábio pelo cenário, traça as nove constelações, verifica o nome em estrelas na lente e confere o SVG baixado. Também abre a carta por link direto com WebGL desabilitado.
Os testes usam o endereço local do Vite ou a URL fornecida em `RETSU_URL`.
As capturas locais ficam em `frontend/artifacts/review`, fora do Git.
O teste de publicação também verifica o build sob o prefixo `/santuario-retsu/`, com a API desligada.

## Tecnologia e direção artística

React, TypeScript, Vite, Three.js, React Three Fiber, Drei, GSAP e Zustand.
Arquitetura, dunas, materiais, água, partículas, armas e áudio são procedurais.
Os dez retratos foram gerados com ImageGen a partir do catálogo do clã e otimizados em WebP.
Pisos, escombros e elementos repetidos usam instâncias para reduzir chamadas de desenho.
O modo leve reduz efeitos e resolução; as crônicas continuam disponíveis quando WebGL falha.

As fontes consultadas e as decisões de projeto estão em [docs/research.md](docs/research.md).
