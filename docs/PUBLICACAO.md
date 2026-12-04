# Publicação em Vercel + Supabase

## Preparar os serviços existentes

Esta entrega não provisionou serviços nem publicou a campanha. Use as credenciais do projeto aprovado pela empresa. A aplicação não depende de serviço externo para ser avaliada localmente.

1. Crie ou selecione o projeto PostgreSQL/Supabase e configure `DATABASE_URL` no ambiente do deploy. Na Vercel, prefira a connection string de transaction pooler compatível com IPv4. O cliente usa `prepare:false`. Não exponha a conexão em variáveis NEXT_PUBLIC.
2. Configure um `SESSION_SECRET` aleatório com pelo menos 32 caracteres, diferente do desenvolvimento.
3. Para Supabase Auth, configure `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Crie as contas da equipe por um canal administrativo seguro e atribua `app_metadata.role = admin`. O login usa e-mail e senha; uma conta sem essa role não entra.
4. Se optar por autenticação local de servidor, execute `npm run admin:password` em um terminal privado e configure somente o hash gerado como `ADMIN_PASSWORD_HASH`. O e-mail do login fica vazio. Use uma senha longa e exclusiva. Remover/rotacionar o segredo invalida sessões locais.
5. Para fotos, crie o bucket público `mix-assets` ou use outro nome em `SUPABASE_STORAGE_BUCKET`. Configure `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor. Restrinja uploads públicos; o painel faz upload autenticado com chave de servidor. Não armazene PDF comercial, clientes ou documentos no bucket público.

## Banco

Execute no ambiente com DATABASE_URL configurada, antes de abrir tráfego:

```powershell
npm ci
npm run db:migrate
npm run db:seed
```

Os arquivos em `migrations/` podem ser executados pelo SQL Editor na ordem: `001_core.sql`, `002_supabase_security.sql`, `003_sku_images.sql`. O seed é um script Node, não um arquivo público. A aplicação também inicializa tabelas ausentes e aplica seed idempotente na primeira conexão de cada processo; isso requer permissões DDL. Para uma política de deploy com role de runtime restrita, executar migrations previamente e adaptar o inicializador para não fazer DDL em runtime.

Verifique RLS e ausência de privilégios para anon/authenticated. A API Next recebe o catálogo por conexão privada e publica uma projeção sem preços. Não crie políticas de leitura pública para SKUs, preços, clientes ou pedidos. Referência: [segurança de dados Supabase](https://supabase.com/docs/guides/database/secure-data) e [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Vercel

1. Publique o repositório fonte no Git e importe na Vercel com preset Next.js.
2. Selecione Node.js 24, instalação `npm ci`, build `npm run build` e diretório raiz deste projeto.
3. Configure as variáveis de `.env.example` necessárias em Preview e Production. `NEXT_PUBLIC_SITE_URL` deve ser a URL canônica HTTPS. Não envie `.env.local`, `.data`, arquivos de acesso, screenshots ou banco de testes.
4. Garanta que os arquivos `migrations/*.sql` estejam presentes no deploy; o next.config já os inclui no rastreamento servidor. `.data` e `.env*` ficam excluídos dos artefatos de runtime.
5. Faça deploy de homologação, teste o login, acesso anônimo bloqueado, upload, salvamento, idempotência e snapshots com PostgreSQL real.
6. No painel, valide preços e descontos, disponibilidade de açúcar, PDVs, agenda, regiões, taxas, capacidade, fotos e número central.
7. Confira os metadados, domínio, HTTPS e a checklist comercial. Só então direcione tráfego para produção.

## Analytics

Cadastre GA4 e Pixel no painel, sem tokens nesses campos. O token CAPI vai em `META_CAPI_TOKEN` no servidor. Ative `capi` e `confirmedConversion` somente com autorização comercial/privacidade. A fila é enviada pelo controle “Enviar conversões pendentes”; não existe automação de envio ou cron presumido. Homologue no gerenciador de eventos antes de campanhas reais.

## Operação

Faça backup do PostgreSQL e teste restauração. Defina responsável por disponibilidade, preços, atendimento, retenção de dados e capacidade. Valide acesso de cada membro e rotacione credenciais ao desligar pessoas. O rate limiter usa o IP encaminhado pela plataforma na Vercel e um bucket compartilhado em execução local; revise a estratégia se hospedar atrás de outro proxy.

SQLite é somente local. Não use o filesystem efêmero da Vercel para banco ou imagens. `ALLOW_LOCAL_DB` não deve ser usado em produção. Testes remotos, HTTPS real, entrega de mídia via Storage e CAPI não foram executados nesta entrega por falta de credenciais e dados reais.
