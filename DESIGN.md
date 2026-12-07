---
name: Dezembro Mix
description: Celebração editorial da Casa de Sucos Mix e ferramentas claras para encomendar e operar.
colors:
  primary: '#ad2535'
  primary-dark: '#841b28'
  accent: '#ffe69a'
  accent-hover: '#ffdc71'
  accent-ink: '#382c14'
  ink: '#252722'
  muted: '#62655e'
  line: '#dedfd7'
  paper: '#fff'
  soft: '#f5f4ef'
  selected: '#fcf0ed'
  field-border: '#c9cdc3'
  media: '#eeede8'
  media-ink: '#68665e'
  package: '#f7f6f1'
  summary: '#fff0bc'
  mobile-summary: '#fff9e6'
  focus: '#198064'
  admin: '#183f35'
  admin-dark: '#102f27'
  admin-active: '#2c584a'
  admin-hover: '#244e41'
  admin-background: '#f4f6f5'
  admin-muted: '#657269'
  admin-header: '#edf1ee'
  admin-sidebar-ink: '#e5f0e9'
  status-background: '#e9f0eb'
  status-ink: '#3f6050'
  error: '#a02729'
  error-background: '#fcedeb'
  success: '#176446'
  success-background: '#e5f3eb'
typography:
  display:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: 'clamp(3.3rem, 5.5vw, 5.5rem)'
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: '-0.035em'
  headline:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: 'clamp(2.2rem, 3.6vw, 3.8rem)'
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: '-0.035em'
  title:
    fontFamily: 'DM Sans, sans-serif'
    fontSize: '1.3rem'
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: 'DM Sans, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: 'DM Sans, sans-serif'
    fontSize: '0.86rem'
    fontWeight: 600
    letterSpacing: '0.07em'
  admin-title:
    fontFamily: 'DM Sans, sans-serif'
    fontSize: '1.15rem'
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: '-0.02em'
rounded:
  field: '6px'
  button: '8px'
  panel: '10px'
  surface: '14px'
  tag: '5px'
spacing:
  choice-gap: '10px'
  field-gap: '7px'
  field-bottom: '20px'
  grid: '24px'
  calculator-inset: '36px'
  summary-inset: '28px'
  section: '105px'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.paper}'
    rounded: '{rounded.button}'
    padding: '14px 25px'
  button-primary-hover:
    backgroundColor: '{colors.primary-dark}'
  button-yellow:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
    rounded: '{rounded.button}'
    padding: '14px 25px'
  button-yellow-hover:
    backgroundColor: '{colors.accent-hover}'
  button-outline:
    backgroundColor: 'transparent'
    textColor: '{colors.primary}'
    rounded: '{rounded.button}'
    padding: '14px 25px'
  field:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.field}'
    padding: '11px 13px'
  choice:
    backgroundColor: '{colors.paper}'
    rounded: '{rounded.field}'
    padding: '10px 14px'
  choice-selected:
    backgroundColor: '{colors.selected}'
    textColor: '{colors.primary}'
  package-card:
    backgroundColor: '{colors.package}'
    rounded: '{rounded.surface}'
  order-summary:
    backgroundColor: '{colors.summary}'
    rounded: '{rounded.surface}'
    padding: '{spacing.summary-inset}'
    width: '330px'
  admin-panel:
    backgroundColor: '{colors.paper}'
    rounded: '{rounded.panel}'
    padding: '26px'
  status-chip:
    backgroundColor: '{colors.status-background}'
    textColor: '{colors.status-ink}'
    rounded: '{rounded.tag}'
    padding: '5px 8px'
---

# Design System: Dezembro Mix

## Overview

**Creative North Star: "Celebração editorial Mix"**

A superfície pública combina manchetes expressivas, vermelho de campanha, amarelo acolhedor e espaço branco generoso. A tipografia dá presença à celebração; a composição reserva espaço para fotografias reais sem simular produtos ou identidade oficial ainda não fornecidos.

O montador traduz essa identidade para uma tarefa guiada, com escolhas legíveis, progresso e resumo persistente. A administração assume uma linguagem operacional: DM Sans, branco, cinza e verde, com tabelas, filtros e dados reais. A marca continua reconhecível no trabalho diário.

Esta documentação consolida a direção anterior com o código de `src/app/globals.css`, `src/app/layout.tsx` e componentes. `docs/concept.png` é referência inicial, sem aprovação humana alegada; os desvios do conceito são intencionais para cumprir o texto exato do briefing. A headline padrão é “Grandes momentos merecem grandes sabores.”

**Key Characteristics:**

- Manchetes editoriais e controles diretos.
- Cor por contexto: celebração pública, operação administrativa.
- Superfícies planas, curvas discretas e divisores leves.
- Fotografias reais ou ausência explicitamente identificada.
- Estados funcionais, foco visível e adaptação ao celular.

## Colors

A paleta pública é quente e celebrativa; a administrativa é sóbria e natural. O frontmatter registra os valores padrão implementados.

### Primary

- **Vermelho Mix** (`primary`): hero, CTA público, links e seleção; `primary-dark` escurece o hover dos botões.
- **Verde operacional** (`admin`): navegação e ação administrativa; `admin-dark`, `admin-active` e `admin-hover` distinguem interação e posição atual.

### Secondary

- **Amarelo celebração** (`accent`): CTA sobre vermelho, destaques e seleção de texto; hover em `accent-hover`, texto em `accent-ink`.
- **Amarelo resumo** (`summary`, `mobile-summary`): acompanha a encomenda e separa o resumo do conteúdo de trabalho.

### Neutral

- **Papel** (`paper`): fundo principal e campos; `soft` e `package` criam alternância discreta de superfícies.
- **Tinta** (`ink`) e **leitura secundária** (`muted`): texto e apoio, com `line` nos divisores.
- **Quadro fotográfico** (`media`, `media-ink`): reserva honesta para imagens ausentes.
- **Cinza operacional** (`admin-background`, `admin-header`, `admin-muted`): tela, cabeçalhos e informação auxiliar.
- **Seleção** (`selected`): fundo público acompanhado por borda e texto primários.
- **Foco**, **erro** e **sucesso**: `focus`, `error`/`error-background`, `success`/`success-background`. Mensagens mantêm significado textual explícito.
- **Etiqueta operacional** (`status-background`, `status-ink`): status textual. A implementação não atribui uma cor a cada status.

**The Context Rule.** A campanha usa o vermelho; a administração redefine a cor primária para verde. Preservar essa distinção ao criar telas.

As configurações `brand.primary` e `brand.accent` substituem as variáveis públicas na landing e no montador. Hover, fundos auxiliares, foco e cores administrativas continuam definidos no CSS; não formam uma rampa calculada automaticamente.

## Typography

**Display Font:** Fraunces, com Georgia e serif como fallback.
**Body Font:** DM Sans, com sans-serif como fallback.

As fontes são distribuídas localmente por `@fontsource`: Fraunces regular e semibold; DM Sans regular, medium, semibold e bold. A serifada dá voz a manchetes e volumes; a sans organiza leitura, formulário e dados.

### Hierarchy

- **Display** (`display`): hero com quebra balanceada e largura máxima (650px); regras responsivas ajustam seu tamanho para (4.1rem), (3.6rem) e (3.4rem).
- **Headline** (`headline`): títulos de seção; o `h1` geral tem escala própria (`clamp(2.75rem, 5.3vw, 5.5rem)`).
- **Title** (`title`): títulos funcionais. Sabores e volumes de pacotes possuem exceções serifadas deliberadas.
- **Body** (`body`): leitura geral; descrição do hero tem entrelinha (1.7) e largura limitada (570px).
- **Label** (`label`): contexto de seção com espaçamento de letras; etiqueta de campanha tem escala própria (0.78rem / 0.12em).
- **Admin title** (`admin-title`): títulos compactos de painel. Valores e tabelas usam números tabulares; o editor JSON usa a pilha monoespaçada do sistema.

**The Reading Rule.** Preservar Fraunces para expressão pública e DM Sans para operação. `brand.headingFont` admite `fraunces` ou `sans`; a segunda usa DM Sans nos títulos públicos. A marca textual administrativa conserva Fraunces.

## Layout

O container público é centralizado e limitado por `--width` (1240px), com largura `calc(100% - 96px)`. Seções têm respiro amplo (`section`). A landing alterna grades editoriais de duas colunas, quatro pacotes e quatro sabores. O hero combina texto e mídia (1.13fr / 1fr), intervalo (70px) e altura mínima (710px), que cresce para (780px) a partir de (1600px).

O montador ocupa página própria. Conteúdo divide espaço com resumo de largura fixa (330px), intervalo (70px), aderente ao topo (35px). O trilho contém seis etapas. Formulários e opções usam duas colunas quando há espaço; controles de produto se reorganizam no celular.

Na administração, a grade começa com navegação lateral (245px) e conteúdo flexível. Painéis brancos se apoiam em cinza; quatro métricas por linha, filtros flexíveis e tabelas com rolagem horizontal preservam a leitura.

Adaptações observadas:

- **Até 1150px:** margens públicas totais (64px); hero compacto, pacotes em duas colunas com imagem lateral, resumo (285px), navegação administrativa (210px).
- **Até 900px:** links do menu público ocultos, marca e CTA mantidos; sabores em duas colunas. Montador em uma coluna, resumo lateral oculto e barra inferior fixa com volume, embalagens, etapa e ação. Respeita `safe-area-inset-bottom`; conteúdo reserva (130px) no rodapé. Privacidade e consentimento sobem para liberar a ação. Métricas passam a duas colunas, navegação administrativa a (175px).
- **Até 650px:** margens públicas totais (40px), hero e principais seções em uma coluna, CTA largo, seções com respiro (60px). Pacotes passam a uma coluna com imagem lateral; sabores permanecem em duas. Marcadores de etapa menores (29px), opções e formulários em uma coluna. Navegação administrativa vira faixa superior com rolagem horizontal; painéis e cabeçalhos reduzem recuos.

## Elevation & Depth

A base é plana: hierarquia por cor de superfície, espaço e bordas. Pacotes, calculadora e painéis administrativos não recebem sombra decorativa. Sombras se concentram em sobreposições e na opção segmentada ativa.

### Shadow Vocabulary

- **Consentimento:** `0 10px 70px #0003`, faixa flutuante.
- **Privacidade:** `0 -2px 14px #0000000a`, separação discreta do rodapé.
- **Segmento ativo:** `0 2px 9px #2123180c`, elevação mínima da opção branca.
- **Resumo inferior:** `0 -5px 30px #2d2b200f`, separação da ação fixa.
- **Detalhe administrativo:** `-10px 0 55px #15251d24`, painel lateral sobre backdrop translúcido (`#11221977`).

**The Flat Surface Rule.** Usar sombra para explicar sobreposição; manter cards de conteúdo planos.

## Shapes

Curvas moderadas distinguem controles de superfícies: campos e escolhas usam `field`, botões e opções usam `button`, painéis administrativos usam `panel`, cards e resumo usam `surface`. Etiquetas compactas usam `tag`. Bordas finas delimitam campos, opções e linhas de dados.

O quadro do hero tem arco superior amplo (`240px 240px 12px 12px`), reduzido no celular (`200px 200px 10px 10px`). Mídia geral reserva proporção (4/3), sabores são quadrados e imagens de pacote usam (1.3). Fotos usam `object-fit: cover`; logos usam `contain`. Marcadores de progresso são circulares.

## Components

### Buttons

Firmes e legíveis. O primário usa `button-primary`, altura mínima (50px), texto semibold e ícone quando útil. A variante amarela acompanha fundos vermelhos; a contornada usa borda da cor do texto. A versão pequena reduz altura mínima para (44px); há exceções densas nos controles de produto e tabelas.

Hover escurece o fundo e desloca o botão para cima (1px), com transição de fundo e transformação (0.18s). O contornado recebe fundo vermelho translúcido (`#ad253509`). Foco de teclado usa contorno (3px) afastado (4px); botões no shell administrativo usam contorno vermelho. Desabilitados reduzem opacidade (0.5), bloqueiam interação e apresentam cursor de indisponibilidade. Envio exibe “Aguarde…”.

### Chips / Choices

Escolhas rápidas têm borda e raio `field`. Selecionadas combinam `selected`, texto primário e borda primária. Opções de ocasião usam raio `button`, recuo (22px) e altura mínima (80px), reduzida no celular. Etiquetas de status são informativas, com texto curto e cores operacionais próprias. Controle segmentado usa trilho cinza e opção ativa branca com texto primário e sombra leve.

### Cards / Containers

Pacotes usam `package`, raio `surface`, mídia recortada e conteúdo com recuo (24px 22px), com CTA ao fim. Calculadora usa branco, raio `surface` e recuo `calculator-inset`; resultado grande separado por linhas. Painéis usam `admin-panel`; métricas têm raio `panel`, recuo (22px) e valores tabulares. Estados vazios exibem mensagem sobre `soft`, com recuo (25px).

### Inputs / Fields

Rótulo acima, intervalo `field-gap`, margem `field-bottom`, fundo branco, borda `field-border`, raio `field` e altura mínima (48px). Select inclui seta e recuo direito; textarea permite redimensionamento vertical. Foco muda a borda para primária e conserva contorno de teclado. Filtros e células editáveis têm versões compactas (40px e 38px).

Erros usam texto `error` e, quando agrupados, `error-background`; sucesso combina ícone, texto e fundo próprio. Alertas usam `role="alert"` e confirmações usam `role="status"` nos componentes correspondentes. Não há estilo universal de borda inválida em todos os campos.

### Navigation

Menu público horizontal, DM Sans medium, links sem sublinhado e hover primário. Cabeçalho em fluxo normal com separador inferior. Em telas menores os links somem, mantendo marca e CTA. A logo oficial vermelha fornecida substitui a assinatura textual provisória no componente Brand, com proporção preservada, 104px de largura no cabeçalho desktop e 82px no celular. O rodapé e o login usam versões maiores; a lateral administrativa usa uma base branca para preservar contraste. A mesma identidade aparece no ícone do navegador e na prévia de compartilhamento.

Admin usa navegação vertical verde com ícones e rótulos, superfície clara no ativo e tom próprio no hover. No celular vira faixa rolável. “Pular para o conteúdo” aparece ao receber foco.

### Montador e resumo

Etapa atual usa texto primário e círculo preenchido; concluídas recebem preenchimento e check; futuras permanecem desabilitadas até serem liberadas. `aria-current="step"` identifica a posição. O resumo amarelo mostra volume, embalagens e contexto, com ação de continuar ou salvar; no celular a barra inferior assume essa função. A conclusão informa o resultado real da solicitação e permite continuar atendimento conforme a configuração disponível. Não há preços públicos.

### Mídia e sobreposições

Na LP, o hero usa a composição fornecida em proporção 4:5 com cantos arredondados. As artes dos sabores mantêm a proporção 4:5 e `object-fit: contain` para preservar os rótulos. Fotografias de variedade e embalagens usam proporção 3:4. Todos os arquivos exibidos têm versões WebP. Sabores sem imagem aparecem por nome; pacotes sem imagem usam apenas pessoas, volume e composição. A mídia genérica ainda admite placeholder em outros contextos. Imagens configuradas no painel substituem os padrões fornecidos.

Consentimento é faixa branca flutuante com ações reais; em telas menores quebra em linhas. Detalhes administrativos usam diálogo nativo com painel lateral de até (760px), altura da janela, conteúdo rolável, título e ação de fechar. O montador continua sendo página própria.

## Do's and Don'ts

### Do:

- **Do** preservar o texto exato do briefing e vermelho, amarelo e branco na campanha.
- **Do** consultar as configurações de marca antes de assumir cores, fonte de título, imagens e textos públicos; estes tokens registram padrões.
- **Do** manter foco visível, controles identificados, estados reais e números tabulares na operação.
- **Do** respeitar `prefers-reduced-motion`: a implementação remove animações e transições e usa rolagem automática.
- **Do** manter proporções de imagem e placeholders identificados até receber fotografias reais.
- **Do** reconhecer o conceito inicial como referência sem aprovação humana.

### Don't:

- **Don't** inventar fotos de produtos, logotipo oficial, métricas, depoimentos ou dados.
- **Don't** expor preços públicos nem confundir solicitação com venda confirmada.
- **Don't** reintroduzir campo de duração, nomes inventados de pacotes ou ação de criar venda administrativa a partir do conceito inicial.
- **Don't** trocar as fontes locais por requisições externas ou opções fora da configuração existente.
- **Don't** aplicar sombra a todos os cards ou transportar o hero editorial para painéis operacionais.

## Tipografia da LP curta

A LP curta (`/`) e o fluxo de encomenda (`/encomenda`) usam Outfit Variable nos títulos e Manrope Variable no texto e nos controles, conforme solicitação da responsável. Os arquivos são servidos localmente pelo Fontsource, com `font-display: swap` e carregamento por faixa Unicode. A campanha completa de comparação e a administração mantêm suas famílias anteriores.

A hierarquia pública usa peso 800 no título principal, 750 nos títulos de seção e nas abas, e 400–650 em texto e controles. Os títulos de escolha recebem a cor primária para dar ênfase, sem reduzir o contraste dos textos de apoio. A escala compacta da LP curta está em `quick-order.css`; os papéis compartilhados e o bloco de pagamento estão em `public-type.css`.

A revisão final destaca a entrada de 50% para confirmar a encomenda e exige a preferência Pix ou cartão. A escolha é salva e incluída no resumo do WhatsApp; a cobrança e a confirmação continuam com a equipe.

### Escolha de açúcar no resumo

O resumo editável usa duas opções de rádio visíveis, com e sem açúcar, em lugar do seletor nativo. A seleção combina borda, cor e marca de confirmação; foco de teclado continua visível, e opções indisponíveis ficam desabilitadas. Nome e tamanho aparecem uma vez no cabeçalho do item, e a remoção fica separada dos controles de quantidade. Em telas pequenas, as opções têm pelo menos 44px de altura. A navegação por setas preserva o foco mesmo quando a linha muda de opção ou é agrupada com outra linha igual.

### Escolha de açúcar nos cards de sabores

Na LP curta, foto, nome e tamanho formam o primeiro grupo; as opções de açúcar ficam visíveis logo abaixo, usando o mesmo componente do resumo. A seleção é explícita: nenhuma opção vem marcada. Antes da escolha, o botão informa “Escolha o açúcar”; depois, “Adicionar” ganha a cor primária e se transforma em controle de quantidade quando o item entra no pedido. As opções têm alvos de pelo menos 44px e ficam empilhadas nas colunas estreitas do celular para manter os textos legíveis. A seleção mantém separados os itens com e sem açúcar.
