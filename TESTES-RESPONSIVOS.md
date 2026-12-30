# DK SPA — Plano de testes responsivos

## Objectivo
Validar a interface de referência, preservando a fotografia principal do hero e as imagens das secções, sem alterar a produção.

## Matriz de dispositivos
| Perfil | Viewport CSS | Verificações |
|---|---:|---|
| Smartphone compacto | 360 × 800 | Cabeçalho, menu, hero, cartões, modal e painel admin sem scroll horizontal |
| Smartphone Android comum | 390 × 844 | Fotografia/crop do hero, CTA, formulário e teclado virtual |
| Smartphone grande | 430 × 932 | Alinhamento, espaçamento, imagens e conteúdo completo |
| Tablet | 768 × 1024 | Menu recolhido, grelha de tratamentos, secções em duas colunas quando couber |
| Portátil | 1366 × 768 | Navegação, hero, cartões e painel administrativo |
| Desktop | 1440 × 900 | Larguras, hierarquia editorial, imagem hero e grelhas |

## Testes funcionais
- [ ] Abrir e fechar o menu móvel; confirmar que os links navegam e fecham o menu.
- [ ] Confirmar que a fotografia principal do hero permanece visível e bem enquadrada.
- [ ] Carregar serviços activos do Supabase; validar estado vazio e erro de carregamento.
- [ ] Seleccionar serviço e data; confirmar que os horários disponíveis são actualizados.
- [ ] Enviar pedido com dados de teste e confirmar que surge apenas a mensagem de pedido recebido.
- [ ] Tentar submeter sem campos obrigatórios e confirmar validação.
- [ ] Abrir a área administrativa; testar login, logout e acesso não autorizado.
- [ ] No painel, validar navegação entre resumo, clientes, financeiro, serviços, horários e calendário.
- [ ] Verificar que cartões, tabelas, formulários e selectores não provocam overflow horizontal.
- [ ] Testar foco de teclado, tecla Escape nos modais e preferência de movimento reduzido.

## Critérios de aprovação
1. Sem scroll horizontal inesperado nos viewports listados.
2. Nenhum texto, botão, campo ou modal cortado.
3. Alvos interactivos utilizáveis por toque e teclado.
4. A fotografia de referência do hero não é substituída.
5. Marcações e dados administrativos continuam ligados ao Supabase.
6. Build TypeScript/Vite e implantação Cloudflare concluídos com sucesso.

## Estado
As regras CSS responsivas foram reforçadas para tablet, smartphone e painel administrativo. A implantação Cloudflare deve ser confirmada antes da ronda manual. Os testes reais em dispositivos/emuladores devem ser marcados como concluídos apenas depois da execução; este documento é o roteiro de validação, não um relatório de testes já executados.
