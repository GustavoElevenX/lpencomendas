# Validação atual — 07/12/2026

- WhatsApp central autorizado: +55 98 98523-0503, configurado também no banco usado pelo site.
- Novas encomendas aceitam somente retirada. O formulário exige uma das quatro unidades habilitadas e não oferece delivery ou endereço de entrega. A API rejeita tentativas de criar entregas, e pedidos existentes mantêm seu histórico.
- O botão final salva a solicitação e abre automaticamente o contato com o resumo preenchido. O resumo inclui código, cliente/contato, empresa quando aplicável, ocasião, convidados, tipo de combinação, sabores, açúcar, tamanhos, quantidades, volume, rendimento, agendamento, unidade de retirada, endereço da unidade e observações. Os valores internos continuam restritos à equipe.
- LP curta com pacotes prontos primeiro e combos personalizados como segunda opção, validada em desktop e celular; a campanha longa está em `/campanha-completa`.
- Escolhas com e sem açúcar preservam quantidades separadas no carrinho, banco, WhatsApp e produção. As opções do resumo aceitam teclado e mantêm o foco ao alterar ou agrupar itens.
- Cards de sabores da LP: opções de açúcar visíveis em rádios, tamanho identificado e botão orientando a escolha pendente. Conferidos em 320, 390, 768 e 1440px, com 16 sabores, alvos de pelo menos 44px, sem recorte dos controles ou rolagem horizontal e sem erros de execução. Playwright utilizado porque o plugin Browser não está disponível. Oito jornadas E2E e build passaram após a alteração.
- Pix ou cartão é obrigatório na revisão; a entrada de 50% é informada antes da confirmação e incluída no resumo.
- `npm test`: 60 testes aprovados. `npm run typecheck` e `npm run build`: aprovados.
- `npm run test:e2e`: oito cenários aprovados, incluindo retirada PF em Golden e retirada PJ em Cohama no celular, bloqueio de unidade vazia e rejeição de delivery pela API. As navegações para `wa.me` foram interceptadas pelo teste, que verificou o número e o texto completo; nenhuma mensagem foi enviada ao WhatsApp.
- Meta Pixel `2113681579272819` configurado também no banco do site; o teste cobre ausência de carregamento antes do consentimento, inicialização e `PageView` únicos, e revogação. O SDK e as chamadas externas são interceptados nos testes. CAPI permanece desativada.
- O login administrativo lê os valores efetivos do formulário, preservando preenchimento anterior à hidratação e preenchimento automático. A jornada autenticada, confirmação e exportação passaram após a correção.

## Verificação anterior — 04/12/2026

Verificação anterior ao envio do projeto ao GitHub:

- `npm test`: 51 testes aprovados, incluindo persistência das quatro unidades de retirada e preservação dos dados existentes pelo seed em lote.
- `npm run test:e2e`: seis cenários aprovados em 36,1 segundos, com banco isolado; o catálogo mantém os 16 sabores acessíveis, incluindo os dois sem foto.
- `npm run build`: aprovado, com verificação TypeScript e geração das rotas.
- Fotos de produtos, logo oficial, proporções desktop/mobile, login, painel e prévia de compartilhamento foram integrados e conferidos.
- Supabase real: conexão PostgreSQL, tabelas e catálogo foram verificados; a carga inicial em lote levou cerca de sete segundos no teste executado. O painel abriu com resposta HTTP 200 e sem erros de execução em desktop e mobile. A conta indicada pela responsável recebeu a permissão administrativa exigida pelo aplicativo.
- A conferência dos arquivos para publicação não encontrou as credenciais configuradas. `.env.local`, banco local, dependências, builds e resultados de teste estão ignorados pelo Git. Somente `.env.example`, sem credenciais, acompanha o código.

Uploads no Storage, RLS com todas as roles reais, regras comerciais e publicação em hospedagem continuam sujeitos às verificações da checklist de produção. Os resultados abaixo são o registro histórico da validação inicial.

# Validação inicial — 02/12/2026

## Testes unitários, integração e segurança

`npm run typecheck`: aprovado, sem erros TypeScript.

`npm test`: **49 testes aprovados, zero falhas**, na última execução. Inclui importação 16/71, quatro composições e preços fixos, todos os exemplos de convidados, limite de 10 mil pessoas, recomendação determinística e disponibilidade esparsa, personalização, preferência de sabores, descontos e limiares de quatro/cinco garrafas, não cumulatividade, arredondamento, frete, snapshots, seed preservando edição administrativa, 48 horas, datas inválidas/bloqueadas, feriados, CPF/CNPJ numérico e alfanumérico, salvamento concorrente, idempotência, recibos, WhatsApp sem preço, sessão, adulteração, analytics sem PII, métricas, produção, CSV, origem, limite de payload e rate limiting.

A fila CAPI foi testada com **fetch simulado**, incluindo confirmação autorizada, valor ajustado, event_id estável, identificador pseudonimizado e ausência de telefone/nome/endereço. Nenhum evento foi enviado a uma conta Meta real.

## Jornadas end-to-end

`npm run test:e2e`: **seis cenários aprovados**, última execução em 37,4 segundos. Playwright Chromium, servidor isolado em `http://127.0.0.1:3100`, viewports 1440 × 1000 e 390 × 844. O plugin Browser/skill browser não estava disponível; foi utilizado o fallback Playwright previsto pela skill de testes de frontend.

| Jornada                          | Resultado real                                                                                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Campanha, calculadora e catálogo | Página identificada, headline exata, 37 pessoas → 14,8 L, 16 sabores e layout móvel sem overflow; CTA dentro das margens                                                 |
| API anônima e controle de acesso | Catálogo sem valores comerciais; admin/export bloqueados; consulta pública de pedidos ausente; origem externa e recibo adulterado rejeitados                             |
| Encomenda PF completa            | 35 pessoas → 14 L; quatro linhas; agendamento/contato/revisão; solicitação salva e URL de WhatsApp disponibilizada, sem envio externo                                    |
| Manual, retirada e PJ            | Uma embalagem de 200 ml aceita; carrinho restaurado; retirada em unidade de teste validada; campos da empresa/responsável e ausência de documento obrigatório por padrão |
| Atendimento e produção           | Login, busca pelo código, ajuste de orçamento, confirmação manual, demanda de 14 L e download do CSV de produção                                                         |
| Consentimento e analytics        | IDs só após autorização; eventos comerciais não falsificáveis pela API pública; campo de telefone rejeitado; ID repetido deduplicado                                     |

| Check de navegador       | Evidência                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Identidade da página     | Título e h1 esperados nos testes                                                                            |
| Conteúdo significativo   | Campanha e montador renderizados com interações                                                             |
| Sem overlay de framework | Capturas finais e jornadas concluídas                                                                       |
| Saúde de execução        | Nenhum pageerror nas jornadas de campanha e salvamento; não houve coleta universal de todo aviso de console |
| Screenshots              | Desktop, mobile, montador e admin capturados com Playwright e inspecionados por view_image                  |
| Interação                | Composição → agendamento → identificação → revisão → solicitação; admin → confirmação → produção/CSV        |

## Build e dependências

`npm run build`: aprovado na versão final, incluindo TypeScript e geração das rotas. O build final não apresenta o antigo aviso de rastreamento de todo o projeto; `.data`, `.env*` e dados de teste estão excluídos do artefato servidor. O aviso experimental do `node:sqlite` é do adaptador local no Node 24.

`npm audit --omit=dev --audit-level=high`: **zero vulnerabilidades reportadas** na execução. Isso é o resultado do banco de avisos nessa data, não uma garantia permanente de segurança.

A busca por `seedCatalog`, `seedSettings` e `priceOrder` nos arquivos JavaScript de `.next/static` não encontrou correspondências. Projeções públicas também são testadas diretamente contra nomes/campos de preços e valores dos pacotes.

## Inspeção visual e referência

Referência inicial: `docs/concept.png`, gerada com a ferramenta nativa de imagens somente para guiar a interface. Nenhum produto ou fotografia artificial foi gerado. A prancha tem 1536 × 1024; a inspeção do produto ocorreu em capturas nativas de 1440 × 1000 e 390 × 844, além das páginas completas. Não há aprovação humana de conceito nem alegação de igualdade pixel a pixel com a prancha.

O briefing exato prevaleceu sobre divergências do conceito: headline correta em destaque, sem campo inventado de duração, sem nomes comerciais inventados para pacotes, sem botão de criar uma venda fictícia e com dados reais do catálogo. Comparação feita com view_image tanto da referência quanto da implementação final.

| Ponto comparado    | Implementação e resultado                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Textos             | Identificação e CTAs do hero preservados; subheadline do briefing; nenhuma promessa ou preço inventado                                  |
| Composição         | Hero editorial com espaço fotográfico; seções alternadas; montador com etapas e resumo; admin operacional                               |
| Tipografia         | Fraunces/DM Sans locais, hierarquia expressiva e controles consistentes                                                                 |
| Cores              | Vermelho/amarelo da campanha; branco e verde administrativo; tokens centralizados                                                       |
| Imagens            | Proporção reservada e placeholders neutros explicitamente identificados; nenhuma foto externa                                           |
| Margens e mobile   | CTA corrigido para 20 px de margem lateral; espaços de texto após br responsivo corrigidos; sem overflow horizontal no viewport testado |
| Avanço do montador | Botão disponível no resumo lateral sticky e barra inferior no mobile, além da navegação ao final                                        |

Revisão independente Impeccable: primeiro veredito `fix`; após correções, `ship` **para as cinco correções revisadas**, incluindo remoção de pre-títulos decorativos, preservando a identificação do hero expressamente exigida pelo usuário. Esse veredito é limitado aos apontamentos e às capturas, não é aprovação humana ou auditoria de todas as telas.

O detector Impeccable foi executado uma vez: apontou somente aviso de fonte frequente para Fraunces. A fonte foi preservada por fazer parte da direção implementada. Não houve nova rodada aberta de polimento.

## Limitações e homologação pendente

- Não houve deploy, compra/provisionamento de serviço ou envio de mensagem/conversão externa.
- PostgreSQL/Supabase remoto, Auth por conta real e upload Storage não foram testados sem credenciais.
- Testes de integração usaram SQLite e autenticação administrativa local; RLS está em migrations, mas precisa ser exercitado com roles reais no banco de homologação.
- Firefox, Safari, WebViews de Instagram/WhatsApp, leitor de tela e auditoria automatizada de acessibilidade/performance não foram executados.
- Não se verificou todo aviso de console nem cada combinação possível de filtros, status e configurações em navegador.
- Fotos reais, logo oficial, número central, preços/descontos aprovados e regras operacionais precisam da validação comercial descrita na checklist.

Essa versão é executável para homologação local. A checklist de produção permanece necessária.
