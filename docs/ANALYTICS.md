# Eventos, consentimento e métricas

Sem autorização para métricas, não são criados IDs analíticos nem eventos de navegação. Solicitações operacionais continuam sendo salvas para atendimento, sem identidade analítica ou UTMs. Carrinho e escolha de privacidade são essenciais. O consentimento pode ser revisto pelo controle persistente da campanha e montador.

Com consentimento, um UUID de visitante fica no localStorage e um UUID de sessão no sessionStorage. Uma sessão corresponde à aba e dura até o encerramento dela. Não é uma janela móvel de 30 minutos. São identificadores pseudonimizados, não garantias de pessoa única: outro navegador ou limpeza do armazenamento pode contar novamente.

UTMs são limitadas e sanitizadas. Campos com e-mail ou longas sequências numéricas são descartados. Referrer guarda só a origem. Página de entrada guarda `/` ou `/encomenda`, sem query. Não adicionar nome, telefone, documento ou endereço a UTMs. O armazenamento do carrinho guarda somente composição, ocasião, convidados, preferências, tipo PF/PJ e chave de idempotência.

| Evento                   | Disparo                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- |
| page_view                | Página pública carregada após consentimento, uma vez por navegação/montagem        |
| order_started            | Montador iniciado com consentimento                                                |
| occasion_selected        | Ocasião escolhida e avanço ou atalho de entrada                                    |
| guest_count_defined      | Avanço com número de convidados validado                                           |
| recommendation_generated | Resposta bem-sucedida do recomendador aplicada ao carrinho                         |
| recommendation_accepted  | Avanço de uma seleção que recebeu recomendação                                     |
| package_selected         | Pacote oficial escolhido pelo atalho ou seletor                                    |
| package_customized       | Primeira alteração da composição de pacote até então idêntico                      |
| product_added            | SKU adicionado manualmente                                                         |
| product_removed          | Linha removida da seleção                                                          |
| order_builder_completed  | Avanço da composição válida para agendamento                                       |
| scheduling_completed     | Avanço após validação de data, horário e recebimento                               |
| checkout_started         | Entrada na identificação após agendamento válido                                   |
| order_submitted          | Servidor conclui a transação de uma nova solicitação                               |
| whatsapp_clicked         | Recibo válido registra clique no encaminhamento; um evento por encomenda           |
| quote_sent               | Administrador altera o status para Orçamento enviado                               |
| order_confirmed          | Administrador faz a transição de um estado não confirmado para confirmado/produção |
| order_cancelled          | Administrador faz a transição para Cancelado                                       |

Cada evento usa ID único com constraint de banco; retries com mesmo ID não duplicam. O evento de WhatsApp tem ID estável por pedido. O clique operacional é contabilizado separadamente da mensagem enviada, que não é observável. A API pública não aceita eventos de salvamento, WhatsApp ou status comerciais. Tais eventos são gerados pelo servidor.

## Denominadores

Indicadores de visitantes/sessões são estimados a partir dos eventos consentidos no período selecionado. Solicitações e volumes vêm dos registros de pedidos, mesmo sem consentimento. A tela explica a diferença; não compara uma medida operacional com navegação como se fossem a mesma coorte.

O funil usa uma coorte sequencial de **visitantes únicos com page_view**. Cada etapa intersecta os visitantes da etapa anterior: página → montador iniciado → montagem completa → solicitação consentida → clique no WhatsApp → venda confirmada. A taxa de cada etapa é quantidade atual ÷ anterior. Denominador zero aparece como travessão. Vendas confirmadas sem navegação ou clique continuam no faturamento, mas não aparecem como conclusão desse funil sequencial.

Datas filtram criação do pedido e data do evento analítico. Filtros comerciais de unidade, cliente, origem, ocasião e status restringem as fases de pedido; fases de navegação permanecem as do período. Esse comportamento é descrito na tela. Para análise integral de aquisição por dimensão, evoluir as dimensões dos eventos com os mesmos identificadores antes de comparar coortes específicas.

Valor potencial soma orçamentos não cancelados, inclusive já confirmados; não deve ser somado ao faturamento. Orçamentos parciais não incluem frete ainda desconhecido. Faturamento soma o valor ajustado, ou total do snapshot, somente dos status Confirmado, Em preparação, Pronto para retirada, Saiu para entrega e Concluído. Ticket médio divide faturamento pelo número de encomendas nesses status. Canceladas saem do faturamento e produção. Conversão por campanha = confirmadas ÷ solicitações salvas atribuídas à campanha, não visitantes de anúncios.

## Plataformas externas

O Meta Pixel autorizado é `2113681579272819`, configurado nos dados iniciais e no banco usado pelo site. O SDK e o `PageView` só são ativados após o visitante permitir métricas; reabrir as preferências não duplica a inicialização. A revogação interrompe a coleta. A instalação reutiliza o provedor existente para evitar dois carregamentos do mesmo Pixel.

Os testes automatizados interceptam o SDK e as chamadas da Meta, verificando consentimento, ID, `PageView` único e revogação sem enviar tráfego de teste à conta real. CAPI e conversão confirmada continuam desativadas na configuração atual.

GA4 e Meta Pixel só carregam quando configurados e autorizados pelo visitante. Eventos comuns não carregam PII. Não há `Purchase` de navegador no clique do WhatsApp. A CAPI só enfileira conversão com consentimento, configuração autorizada e primeira confirmação administrativa. A fila usa event_id estável por encomenda; cancelamento anterior ao envio impede envio.

O dispatcher do painel envia lotes de até 20, com até cinco tentativas e timeout por envio, usando token apenas do ambiente servidor. O payload usa action_source `other` para confirmação manual e identificador externo pseudonimizado em SHA-256; não compartilha telefone, nome, documento ou endereço. O identificador pode ter baixa correspondência sem identificação adicional autorizada; não se afirma atribuição perfeita. Falhas e estados ficam na fila, sem exposição do token.

Referência de integração: [Meta CAPI v25.0](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0/). Confirmar a configuração no ambiente real antes de habilitar campanhas. Esta entrega não efetuou requisições de conversão a uma conta de anúncios.
