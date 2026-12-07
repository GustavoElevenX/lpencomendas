# Dezembro Mix 2026

Central de encomendas da Casa de Sucos Mix: campanha pública, recomendação determinística, montador, orçamento privado, atendimento e produção. Implementação Next.js 16, React 19 e TypeScript. Fontes locais; sem fotos externas ou produtos gerados.

## Executar localmente

Requisito: Node.js 24.11 ou superior.

```powershell
npm ci
npm run setup:local
npm run db:seed
npm run dev
```

Abra [a campanha](http://localhost:3000), [o montador](http://localhost:3000/encomenda) e [a administração](http://localhost:3000/admin). O setup cria uma senha aleatória e um segredo somente se `.env.local` ainda não existir. A senha local está em `.data/acesso-local.txt`; deixe o e-mail vazio no login. Esses arquivos estão ignorados pelo Git. Não reutilize esse acesso em produção.

O banco SQLite local está em `.data/dezembro-mix.sqlite`. Não contém solicitações fictícias. Os testes usam bancos separados. O aviso de API experimental do `node:sqlite` é esperado no Node 24; produção usa PostgreSQL.

## O que está implementado

- LP com quatro pacotes prontos em destaque e combos personalizados como segunda opção, calculadora e 16 sabores. A campanha longa permanece em `/campanha-completa`.
- Fluxo rápido com três etapas de finalização e conclusão no WhatsApp, escolha por SKU e por açúcar, resumo desktop/mobile, pedido sem mínimo e carrinho não sensível persistido. O montador completo também está disponível.
- Recomendação por volume e embalagens disponíveis, preferências de sabor, alternativa e pacotes oficiais somente quando elegíveis.
- Precificação em centavos exclusivamente no servidor: preço fixo dos pacotes, personalização, regras de desconto aprováveis, prioridade sem cumulatividade, frete pendente, ajustes e snapshots.
- Solicitação transacional, código sequencial, idempotência, recibo assinado para registrar clique no WhatsApp, mensagem sem valores e confirmação comercial separada.
- Administração autenticada: dashboard, funil, filtros, detalhes, contato, orçamento, status, auditoria, inteligência por sabor/tamanho/ocasião/origem/campanha, planejamento e CSV.
- Catálogo editável, cadastro de produtos e SKUs, pacotes, preços, açúcar, fotos, disponibilidade; agenda, feriados, capacidade e PDVs configuráveis.
- Analytics próprios com consentimento, atribuição sanitizada, eventos deduplicados; GA4 opcional e Meta Pixel `2113681579272819` configurado; fila CAPI e envio explícito apenas para vendas confirmadas autorizadas.
- Validação com Zod, acesso administrativo no servidor, cookies HttpOnly, proteção de origem, rate limiting persistente, limite de payload, honeypot, RLS PostgreSQL, SEO e fontes locais.

## Configuração comercial inicial

Os preços de referência de 2025 estão cadastrados, **pendentes de aprovação**. Descontos estão inativos e não aprovados. Cohama, Vinhais, Golden e Cohatrac estão habilitadas para solicitações de retirada. As fotos fornecidas e a logo oficial já estão integradas. O WhatsApp central autorizado é **+55 98 98523-0503**: ao salvar a solicitação, o site abre o contato com o resumo preenchido para o cliente revisar e enviar. Horários, capacidade e encerramento precisam ser configurados pela equipe.

Novas encomendas são somente para retirada em uma unidade ativa e aprovada. Não há opção de delivery nem coleta de endereço de entrega no formulário; a API também rejeita essa modalidade. O resumo enviado ao WhatsApp inclui a unidade escolhida e seu endereço. Pedidos antigos mantêm seu histórico. Sem horários cadastrados, o cliente informa um horário solicitado, explicitamente sujeito à confirmação. Para restringir dias, cadastre intervalos ou uma lista vazia `[]` no dia correspondente.

A revisão final exige a escolha de Pix ou cartão e informa a entrada de 50% do valor total para confirmar a encomenda. Essa preferência é salva e enviada no resumo; o pagamento é orientado pela equipe.

No painel, configure e aprove os dados reais. Não marque informações como verificadas sem conferência. Não é necessário editar código para trocar fotos, textos principais ou parâmetros comerciais.

## Conectar ao Supabase

Use `.env.example` como referência e preencha `.env.local` com as credenciais do seu próprio projeto. `DATABASE_URL` conecta o PostgreSQL; `SUPABASE_URL` e `SUPABASE_ANON_KEY` habilitam Auth; `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_STORAGE_BUCKET` habilitam uploads no servidor. O usuário gestor precisa ter `app_metadata.role = admin`, configurado por um administrador do Supabase. As credenciais não estão incluídas no repositório.

Os scripts de banco recebem as variáveis do ambiente do terminal. Para carregar `.env.local` explicitamente, execute:

```powershell
node --env-file=.env.local --conditions=react-server --import tsx scripts/migrate.ts
node --env-file=.env.local --conditions=react-server --import tsx scripts/seed.ts
```

Reinicie `npm run dev` depois de alterar as variáveis. Os dados do SQLite local não são transferidos automaticamente ao PostgreSQL. O seed cria registros ausentes sem sobrescrever edições administrativas existentes e agrupa inserções para reduzir a espera na primeira conexão remota.

## Testes e build

```powershell
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

O E2E inicia um servidor isolado na porta 3100, com senha e dados exclusivamente de teste e `.next-e2e`. Não usa o banco local da campanha. O plugin Browser não estava disponível; a validação de navegador foi feita com Playwright Chromium em desktop e mobile. Consulte [os resultados executados](docs/VALIDACAO.md).

## Publicar

Siga [PUBLICACAO.md](docs/PUBLICACAO.md) e a [checklist comercial e técnica](docs/CHECKLIST-PRODUCAO.md). Não publique `.env.local`, `.data`, capturas de teste nem PDFs contendo preços. O repositório está integrado à Vercel: alterações em `main` iniciam a publicação.

## Organização

| Caminho                   | Responsabilidade                                                  |
| ------------------------- | ----------------------------------------------------------------- |
| `src/app/`                | Rotas, APIs, metadados e estilos                                  |
| `src/components/`         | Campanha, montador e administração                                |
| `src/lib/`                | Tipos públicos, algoritmo, agenda, métricas e mensagens           |
| `src/server/`             | Banco, preços, autenticação, solicitações, auditoria e conversões |
| `migrations/`             | Estrutura relacional e RLS PostgreSQL                             |
| `scripts/`                | Seed idempotente, migrations, acesso local e servidor E2E         |
| `public/assets/brand/`    | Logos oficiais                                                    |
| `public/assets/campaign/` | Fotos reais da campanha                                           |
| `public/assets/products/` | Fotos reais dos sabores e pacotes                                 |
| `public/assets/stores/`   | Fotos dos PDVs                                                    |

Arquitetura e contratos: [ARQUITETURA.md](docs/ARQUITETURA.md). Eventos e denominadores: [ANALYTICS.md](docs/ANALYTICS.md). Pendências de arquivos e informações: [PENDENCIAS.md](docs/PENDENCIAS.md).
