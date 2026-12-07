# Arquitetura e regras

## Fronteiras de confiança

O navegador recebe somente projeções explícitas do catálogo e das configurações. `src/server/public-data.ts` remove preços, regras de desconto, taxas e estados privados. Produtos, SKUs e pacotes são consultados novamente no servidor ao salvar. Tipos e códigos de SKU são públicos; os valores financeiros não são enviados à LP, montador, JSON público ou hidratação.

Módulos de banco, autenticação, catálogo de referência, precificação e solicitações importam `server-only`: um componente cliente não pode importá-los. A rota administrativa valida a sessão antes de consultar dados. A página `/admin` também valida antes de renderizar. Não há endpoint anônimo para consultar uma solicitação pelo código.

Autenticação suporta Supabase Auth com `app_metadata.role = admin` ou senha local em hash scrypt e cookie HMAC assinado. A função de role vem do metadata administrativo, não do metadata editável pelo usuário. Contas Supabase são provisionadas fora do cadastro público da aplicação. Cookies são HttpOnly, SameSite Strict e Secure em produção. A sessão Supabase é revalidada no servidor; a sessão local expira em oito horas. Não há senha padrão de produção.

O banco PostgreSQL usa conexão privada do servidor. RLS é habilitado em todas as tabelas e privilégios anon/authenticated são revogados. Não são criadas políticas públicas sobre tabelas comerciais. A role usada pelo backend precisa ter permissão para aplicar migrations e operar as tabelas. Usuários do frontend não recebem essa conexão nem chaves de serviço.

## Persistência

O schema relacional tem produtos, SKUs, pacotes e seus itens, tabela e histórico de preços, clientes, encomendas e itens, versões de orçamento, histórico de status, sessões, eventos, auditoria, configurações, contador, rate limiting e outbox de conversões. Configurações contêm PDVs, variações operacionais, agenda e descontos como documentos JSON validados. Índices cobrem data/status, eventos e relacionamentos frequentes. FKs e constraints protegem quantidades, preços e variantes.

Migrations numeradas são idempotentes; o comando aplica os arquivos em ordem. O seed usa `ON CONFLICT DO NOTHING` e não substitui preços, fotos, disponibilidade, pacotes ou configurações alteradas pela equipe. Itens de pacote só são importados quando o pacote ainda não existe. Os 71 SKUs originais têm açúcar não informado. Variações comerciais podem ser cadastradas como SKUs distintos com preço e disponibilidade próprios; enquanto não houver essa diferenciação, o cliente registra a preferência de açúcar por item, sujeita à validação do orçamento.

SQLite é um adaptador de desenvolvimento. PostgreSQL é obrigatório em produção; `ALLOW_LOCAL_DB=true` é uma exceção exclusiva de verificações locais do build. A camada usa transações e um advisory lock PostgreSQL, ou uma fila e `BEGIN IMMEDIATE` SQLite, para serializar alterações comerciais e impedir corridas em idempotência, numeração e capacidade. Para tráfego de grande porte, substituir o lock global por locks mais granulares após medição. Leituras administrativas carregam dados da campanha em memória: paginação de banco é uma evolução necessária para bases muito grandes.

## Recomendação

1. Validar convidados inteiros positivos e limite configurado.
2. Calcular convidados × consumo configurado, inicialmente 400 ml.
3. Priorizar pacote oficial ativo com mesma quantidade de pessoas e todos os itens disponíveis, respeitando preferências.
4. Para combinações personalizadas, filtrar SKUs ativos, disponíveis e sabores elegíveis.
5. Resolver o volume integral por programação dinâmica em unidades de 100 ml, com arrays tipados de tamanho limitado. O objetivo é menor excedente e, em empate, menos embalagens, favorecendo tamanhos maiores no desempate determinístico. Tamanhos configuráveis são múltiplos de 100 ml. Isso evita excedentes causados por uma etapa gulosa quando a disponibilidade de embalagens é esparsa.
6. Ordenar as embalagens por volume e distribuir sabores pela menor quantidade já alocada, prioridade configurada e ID como desempate. Alternativa rotaciona a prioridade. Resultado determinístico para os mesmos dados e parâmetros.

Volume, copos e cobertura são calculados pela composição atual. O cliente pode continuar abaixo da referência. Pacotes indisponíveis mostram alternativas, sem substituição silenciosa. Uma recomendação personalizada não cria um quinto pacote oficial.

## Orçamento e aprovação

Todos os cálculos usam inteiros em centavos. Um pacote mantém seu preço cadastrado se a composição consolidada for idêntica. Se alterada, é personalizado, preserva `packageId` de origem e usa soma de SKUs. Pacote oficial não recebe descontos extras.

Regras precisam de `active` e `approved`. Elegibilidade depende da quantidade total e do número de garrafas de exatamente 5L. A regra de 15% exige no mínimo cinco garrafas; sua abrangência pode ser `five-liter` ou `all`. A maior prioridade vence, depois percentual e ID. Não há acumulação automática. O desconto é arredondado para centavos por divisão inteira com meio para cima.

Cada solicitação preserva nomes, volumes, açúcar e preços unitários, composição, subtotal, regra, desconto, frete e total. Frete não conhecido gera orçamento parcial. Alterar a tabela não modifica snapshots. Alterar o catálogo suspende a aprovação atual; novas confirmações exigem aprovação comercial. A equipe pode validar expressamente o snapshot antigo e ajustar o valor final, com auditoria e nova versão de orçamento. Frete pendente exige valor final ajustado antes de confirmar.

## Agendamento

Datas locais são convertidas com offset de São Luís (`America/Fortaleza`, UTC−03:00) e comparadas em milissegundos. O mínimo é de 48 horas corridas, mesmo se a configuração tentar reduzi-lo. Validação ocorre no cliente e no servidor. Horário final dos intervalos é exclusivo. Feriados ficam bloqueados salvo horário especial explícito. Datas bloqueadas prevalecem. Novas encomendas aceitam somente retirada, com PDV ativo e aprovado obrigatório; a validação da API e o serviço de criação rejeitam delivery. Os tipos, orçamentos e resumos ainda representam entregas históricas para preservar pedidos existentes.

Capacidade é configurada em ml por data e considera somente status confirmados/produção. Receber uma solicitação não reserva capacidade. A confirmação revalida a capacidade dentro da transação. A produção separa solicitações pendentes da demanda efetiva.

## Encaminhamento e idempotência

Uma chave UUID do carrinho impede duplicação por cliques repetidos e retries. Uma chave usada por outra identificação é rejeitada. A transação salva cliente, pedido, itens, orçamento, status e evento autorizado antes de responder. O código usa contador transacional `DMX-000001`.

A resposta pública contém apenas código, recibo assinado de 24h, mensagem sem preços e URL do WhatsApp configurado. O recibo identifica a própria solicitação e permite registrar o clique sem abrir consultas públicas de pedidos. O clique não marca mensagem enviada, pagamento ou venda. Sem número central, a solicitação é salva e a interface informa que o canal está em configuração.

## Fotografias

`next/image` mantém proporção, dimensões e lazy loading, com prioridade para a hero. O painel permite upload PNG/JPG/WebP com checagem de assinatura e limite de 5 MB. Em desenvolvimento, grava em `public/assets/uploads`; em produção, usa Supabase Storage e uma rota de imagens com nomes UUID. Logos SVG podem ser adicionados manualmente como arquivos confiáveis. PDFs comerciais não têm fluxo de upload e nunca devem ir ao diretório público.

## Limites verificados e externos

PostgreSQL remoto, Supabase Auth/Storage e campanhas reais exigem credenciais e configuração. A implementação e as migrations estão presentes, mas os testes desta entrega usaram SQLite e autenticação local. CAPI tem fila, deduplicação por event_id e dispatcher real; não houve envio a uma conta externa. Direitos e exclusões de dados devem ser atendidos pela equipe conforme política de retenção a validar. Há auditoria das alterações, mas não existe uma interface dedicada para navegar todos os registros de auditoria; históricos de atendimento estão disponíveis no detalhe da encomenda.

Documentos são opcionais por padrão. CPF numérico e CNPJ numérico/alfanumérico têm dígitos verificadores validados; o cálculo ASCII-48 do CNPJ segue o [manual técnico da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj). Não é realizada consulta cadastral externa.

### Preferência de açúcar por item

`Line.sugar` é opcional e aceita `with` ou `without`. A chave de uma linha combina SKU e preferência, preservando quantidades distintas no carrinho, no pedido e no snapshot. Variações explícitas usam seus SKUs e disponibilidade; preferências de um SKU ainda sem definição de açúcar mantêm o orçamento pendente de validação. Os pacotes originais permanecem cadastrados como antes, e uma alteração de preferência personaliza a composição.

O payload da encomenda e o snapshot preservam as linhas com e sem açúcar. A tabela `order_items` mantém uma linha por SKU base, com quantidade somada e as variações no payload quando houver mais de uma; sua chave existente não precisa mudar. O planejamento de produção agrupa por SKU, açúcar, unidade e horário, mantendo as opções separadas.
