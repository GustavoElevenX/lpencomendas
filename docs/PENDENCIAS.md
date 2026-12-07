# Imagens e informações pendentes

## Arquivos reais

| Arquivo                                 | Local sugerido / campo                                    |
| --------------------------------------- | --------------------------------------------------------- |
| Logo oficial Dezembro Mix               | `public/assets/brand/` → brand.campaignLogo               |
| Natal e Réveillon                       | `public/assets/campaign/` → brand.natal / brand.reveillon |
| Abacaxi com Hortelã e Detox (opcionais) | `public/assets/products/` → products[].image              |
| Fotos dos quatro PDVs                   | `public/assets/stores/` → stores[].image                  |

As imagens fornecidas em `public/assets/products/` já estão integradas: FOTO PRINCIPAL no hero, OUTRAS OPÇÕES DE SUCOS na seção empresarial e FOTO MESMO SABOR VARÍOS TAMANHOS na seção de embalagens. As duas fotos HEIC foram convertidas para WebP; os originais foram preservados. As artes numeradas foram associadas aos 14 sabores identificados, com cópias WebP leves. O mapa está em `src/lib/media-assets.ts` e é aplicado aos dados públicos sem alterar o banco; imagens configuradas no painel têm prioridade.

Os pacotes usam quantidade de pessoas, volume e composição, sem exigir fotografia. Abacaxi com Hortelã e Detox aparecem por nome, sem placeholder. As artes Bacuri (14.png) e Mix Verde (20.png) não foram associadas a outros sabores nem usadas para adicionar produtos ao catálogo.

A logo oficial fornecida em `public/assets/brand/Logo Casa de Sucos Mix_01 VERMELHA (1).png` substitui a marca tipográfica provisória no cabeçalho, rodapé, montador, privacidade, login e painel da equipe. A cópia otimizada `logo-mix.png` também aparece na prévia de compartilhamento; `src/app/icon.png` usa a logo na aba do navegador. Cores e proporções foram preservadas, com fundo branco em superfícies escuras. Imagens personalizadas do painel continuam tendo prioridade nos componentes configuráveis. `docs/concept.png` é apenas referência visual da interface e não deve ser usada como fotografia de produto.

Upload pelo painel retorna caminho `/assets/uploads/...`; copie para o campo correspondente. Em produção, configurar Storage. Campos natal/reveillon/store ficam preparados na configuração; não são exibidos automaticamente como fotografias independentes na LP para evitar blocos de mídia vazios adicionais. SKUs aceitam fotografia própria no editor completo do catálogo; na ausência dela, o seletor usa a fotografia do produto pai.

## Dados comerciais

- WhatsApp central autorizado e configurado: +55 98 98523-0503. Ao salvar a solicitação, o site abre esse contato com o resumo completo preenchido; o cliente revisa e envia a mensagem pelo WhatsApp.
- Preços de 2026 e aprovação dos valores importados de 2025.
- Elegibilidade, abrangência, prioridade e aprovação dos descontos de referência.
- Sabores/tamanhos disponíveis; opções com/sem açúcar e respectivos preços.
- Cohama, Vinhais, Golden e Cohatrac foram habilitadas para retirada a pedido da responsável. Golden mantém o identificador interno `calhau` para preservar referências existentes. Endereços e contatos permanecem os cadastrados; revisar eventuais atualizações.
- Horários, feriados, datas bloqueadas e horários especiais.
- Capacidade diária em ml; encerramento da campanha. Novas encomendas aceitam somente retirada.
- Necessidade comercial de CPF/CNPJ; responsável e canal de privacidade; política de retenção.
- Credenciais de hospedagem/banco/Auth/Storage e IDs de campanhas, se utilizados.

Essas pendências não impediram a implementação e estão configuráveis na administração. Impedem declarar a campanha pronta para produção antes da validação.
