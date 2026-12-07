# Validação antes de produção

## Comercial — responsável da Casa de Sucos Mix

- [ ] Conferir e aprovar os 71 preços de referência de 2025 para uso em 2026.
- [ ] Conferir composição e preço fixo dos quatro pacotes.
- [ ] Aprovar ou manter desativados os descontos, incluindo compra de cinco ou mais garrafas de 5L, carrinhos mistos, uma única embalagem e prioridade.
- [ ] Confirmar disponibilidade de cada SKU e opções de açúcar com preços próprios.
- [x] Habilitar Cohama, Vinhais, Golden e Cohatrac para solicitações de retirada.
- [ ] Conferir se endereços e contatos cadastrados precisam de atualização.
- [x] Configurar o WhatsApp central autorizado: +55 98 98523-0503.
- [ ] Configurar agenda, horários especiais, feriados, bloqueios e encerramento.
- [x] Restringir novas encomendas à retirada em unidade validada, sem opção de delivery.
- [ ] Configurar capacidade real diária.
- [ ] Substituir todos os placeholders por fotos reais autorizadas e inserir logos oficiais.
- [ ] Revisar textos, política de privacidade, canal do responsável e retenção de dados.
- [ ] Treinar equipe para distinguir solicitação, orçamento, pagamento, confirmação e produção.
- [ ] Simular atendimento completo no WhatsApp com conferência manual dos dados e valores.

## Técnica — responsável pelo deploy

- [ ] Configurar PostgreSQL real; aplicar migrations e seed sem sobrescrever alterações.
- [ ] Verificar RLS e testar anon/authenticated sem acesso às tabelas comerciais.
- [ ] Configurar Auth da equipe ou hash scrypt, SESSION_SECRET forte e cookies HTTPS.
- [ ] Validar restrição de role administrativa; não usar metadata editável pelo cliente.
- [ ] Configurar Storage; testar upload, leitura, otimização e alt text de imagens reais.
- [ ] Conferir que HTML, hidratação, JS e respostas públicas não contêm preços internos ou PII de terceiros.
- [ ] Reexecutar unitários, integração, E2E e build com o ambiente final.
- [ ] Testar PF/PJ com retirada, móvel, leitor de tela/teclado, erros de rede e recuperação de carrinho.
- [ ] Confirmar regra de 48 horas no fuso America/Fortaleza e capacidade concorrente em PostgreSQL.
- [ ] Verificar idempotência, snapshots, auditoria, status e exportação CSV com dados reais controlados.
- [ ] Homologar GA4/Pixel/CAPI com consentimento; confirmar que clique no WhatsApp não dispara Purchase.
- [ ] Validar domínio canônico, HTTPS, SEO, sitemap, robots e exclusão de admin/montador da indexação.
- [ ] Definir backup/restauração, observabilidade, retenção, remoção de PII e rotação de segredos.
- [ ] Confirmar que `.data`, `.env`, credenciais, dados de teste e PDF comercial não estão publicados.

Não há deploy nesta entrega. A versão local permite homologar o fluxo; a campanha só deve receber tráfego após essas validações.
