# Supabase — auditoria sem custos adicionais

**Data:** 2026-12-31  
**Projeto:** DK Spa  
**Branch de código:** `preview/dk-spa-reference-layout`

## Limites desta etapa

- Não criar Supabase Preview Branch, projeto novo, compute ou serviço pago.
- Não executar DDL, GRANT/REVOKE, alterações de Auth ou migrações no projeto remoto.
- Não alterar a branch `main`.
- Usar o projeto Supabase existente apenas para consultas de leitura até existir um ambiente local de testes.

## Estado remoto observado (consultas de leitura)

Projeto ativo. Tabelas públicas encontradas: `spa_admins`, `spa_bookings`, `spa_business_hours`, `spa_payments` e `spa_services`.

As cinco tabelas têm RLS ativo e políticas específicas. O fluxo público permite consultar serviços activos e horários e inserir pedidos de marcação pendentes. A administração depende de uma linha correspondente em `spa_admins`. Existe também uma restrição de exclusão para impedir sobreposição de marcações pendentes/confirmadas.

### Privilégios SQL a reduzir

A consulta a `information_schema.role_table_grants` mostrou que `anon` e `authenticated` têm privilégios de tabela demasiado amplos nas cinco tabelas, incluindo `TRUNCATE`, `TRIGGER` e `REFERENCES`, além de operações CRUD.

As políticas RLS continuam a limitar operações ao nível das linhas, mas RLS não é uma barreira para `TRUNCATE`. Isto é uma configuração de menor privilégio a corrigir. **Não foi aplicada qualquer revogação no projeto remoto.**

Antes de preparar uma migração final, confirmar os métodos realmente usados pela aplicação e conceder apenas o mínimo necessário:
- `anon`: leitura pública de serviços/horários e inserção de pedidos de marcação.
- `authenticated`: operações administrativas estritamente necessárias, sempre combinadas com as políticas RLS.
- Funções RPC públicas: apenas a execução da função de disponibilidade que o fluxo público necessita; manter o retorno limitado a horários, sem dados pessoais.

## Divergência do histórico de migrações

O histórico remoto contém nove versões:

- `20261228215359 dk_spa_booking_foundation`
- `20261228215424 dk_spa_rls_and_extension_hardening`
- `20261228215607 dk_spa_admin_email_assignment`
- `20261228215609 dk_spa_initial_service_categories`
- `20261228215654 dk_spa_revoke_public_definer_execution`
- `20261228215914 dk_spa_sample_catalog_and_business_hours`
- `20261228215938 dk_spa_available_slots_rpc`
- `20261228215954 dk_spa_business_hours_policy_cleanup`
- `20261228221754 add_admin_payment_records`

A pasta `supabase/migrations` no Git contém seis ficheiros com timestamps e nomes diferentes. Não estão representadas por ficheiros próprios, pelo menos, as migrações de fundação, hardening inicial e registos de pagamentos. As restantes também precisam de correspondência verificada por conteúdo, não apenas pelo nome.

**Não executar `db push`, `migration repair` ou renomear migrações para forçar correspondência.** Isso pode aplicar SQL repetido ou deixar o histórico inconsistente.

## Bloqueio do teste local

No ambiente de trabalho desta sessão não estão disponíveis os executáveis `supabase` nem `docker`. Por isso, não é possível iniciar aqui a stack local nem validar as migrações. O passo sem custos é preparar um ambiente local no computador de desenvolvimento e executar primeiro contra a base local. A CLI v3 usa a stack local por omissão para comandos de base de dados; comandos remotos exigem `--remote` e confirmação explícita.

## Próximos passos seguros

1. Disponibilizar Supabase CLI e runtime local (Docker ou runtime local suportado pela versão da CLI).
2. Recuperar/reconstruir as migrações em falta a partir do esquema real, mantendo a ordem e os IDs do histórico.
3. Testar o bootstrap completo e as políticas RLS localmente.
4. Preparar uma migração de menor privilégio e testar todos os fluxos administrativos e públicos localmente.
5. Só depois apresentar o diff para revisão. Nenhuma alteração remota deve ser executada sem autorização específica.

## Fontes técnicas

- [Supabase CLI v3 — alterações de comportamento](https://supabase.com/changelog/supabase-cli-v3)
- [Supabase — desenvolvimento local](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase — uso e custos de branches](https://supabase.com/docs/guides/platform/manage-your-usage/branching)


## Reconciliação detalhada dos ficheiros (31/12/2026)

A listagem directa da pasta `supabase/migrations` nesta branch devolveu **seis ficheiros**.

| Tema no histórico remoto | Ficheiro local encontrado | Estado |
|---|---|---|
| admin email assignment | `20261228130000_dk_spa_admin_assignment.sql` | Tema compatível; timestamp/nome diferem |
| initial service categories | `20261228131000_seed_initial_service_categories.sql` | Tema compatível; timestamp/nome diferem |
| revoke public definer execution | `20261228132000_revoke_public_definer_execution.sql` | Tema compatível; timestamp/nome diferem |
| sample catalog and business hours | `20261228140000_sample_catalog_and_business_hours.sql` | Tema compatível; timestamp/nome diferem |
| available slots RPC | `20261228143000_available_slots_rpc.sql` | Tema compatível; timestamp/nome diferem |
| business hours policy cleanup | `20261228144000_business_hours_policy_cleanup.sql` | Tema compatível; timestamp/nome diferem |
| booking foundation | sem ficheiro local identificado | Em falta |
| initial RLS and extension hardening | sem ficheiro local identificado | Em falta |
| admin payment records | sem ficheiro local identificado | Em falta |

A compatibilidade acima é por tema e conteúdo visível dos ficheiros; **não prova equivalência byte-a-byte nem que os ficheiros locais correspondam às versões já aplicadas remotamente**. Os seis ficheiros locais usam timestamps diferentes dos nove IDs remotos. Não se deve renomeá-los para coincidir nem marcar versões como aplicadas sem reconstruir e comparar o SQL original.

## Resultado do inventário estático

- Foram lidos os seis ficheiros SQL existentes na branch de preview.
- A migração de catálogo/horários também cria o trigger de validação de marcações.
- A RPC de disponibilidade devolve apenas horas, sem dados de clientes.
- A migração de atribuição administrativa contém um endereço de e-mail autorizado directamente no SQL; confirmar que continua a ser o endereço pretendido antes de qualquer novo uso.
- A migração de catálogo insere preços e serviços ilustrativos; estes valores não devem ser tratados como catálogo comercial confirmado.
- O ambiente desta sessão não tem Docker nem Supabase CLI; a execução local e os testes RLS ainda não podem ser realizados aqui.

**Estado:** reconciliação documental e estática concluída; sem execução SQL, sem alteração de permissões, sem alterações na base remota e sem custo adicional.


## Revalidação de segurança (31/12/2026, etapa seguinte)

A verificação de segurança do Supabase foi repetida em modo de leitura depois da compilação do preview. O estado remoto continua a apresentar três avisos:

1. `public.get_available_spa_slots(uuid, date)` é `SECURITY DEFINER` e executável por `anon` e `authenticated`.
2. A protecção de palavras-passe comprometidas (Have I Been Pwned) está desactivada no Supabase Auth.
3. O linter apresenta o mesmo aviso da função para ambos os papéis.

### Avaliação da RPC pública

Foi lida a definição completa da função. Ela valida que o serviço está activo, consulta apenas horários comerciais e marcações para calcular disponibilidade e devolve exclusivamente `slot_time` (hora), sem nome, telefone, email ou outros dados de clientes. Tem `search_path` vazio e referências qualificadas ao schema `public`. A exposição pública parece fazer parte do fluxo de consulta de disponibilidade; não se deve simplesmente revogar o acesso de `anon` sem substituir o mecanismo no frontend.

**Acção segura proposta:** manter a chamada anónima apenas se o site público realmente a utilizar; avaliar remover a permissão de `authenticated` se não houver uso administrativo. Confirmar o fluxo e testar antes de qualquer alteração. A protecção de palavras-passe deve ser activada no painel Auth após aprovação do responsável, pois afecta o comportamento de registo e alteração de palavras-passe.

### Estado desta etapa

- Nova compilação do Cloudflare Pages: build e deploy confirmados com sucesso no deployment `0eda6c89`.
- Revalidação Supabase: leitura concluída; nove migrações remotas confirmadas.
- Definição e privilégios da RPC lidos; nenhuma alteração SQL executada.
- Nenhuma alteração de Auth, RLS, GRANT/REVOKE ou migração remota foi aplicada.
- Testes de browser/mobile e testes locais de RLS continuam pendentes; o URL do preview é disponibilizado para validação visual.


## Etapa seguinte — proposta de menor privilégio (não aplicada)

Foi preparado `supabase/proposals/20261231_least_privilege_grants.proposal.sql` a partir das operações efectivamente observadas no painel administrativo e dos acessos públicos já documentados. O ficheiro está fora de `supabase/migrations` para impedir que seja tratado como migração executável automaticamente.

A proposta revoga privilégios de tabela herdados de `PUBLIC`, `anon` e `authenticated` e volta a conceder apenas os acessos identificados: leitura pública de serviços/horários, inserção pública de marcações e operações administrativas de leitura/inserção/actualização necessárias. Mantém a RPC de disponibilidade disponível para o fluxo público e não concede `EXECUTE` a `PUBLIC`.

**Limites importantes:** a proposta ainda não foi executada nem testada localmente. Antes de qualquer aplicação é obrigatório confirmar o formulário público de marcações, testar a matriz de permissões com um utilizador anónimo, um utilizador autenticado não-admin e um administrador, e validar que não há operações `upsert`/`delete` omitidas. As políticas RLS existentes não são substituídas por GRANTs; continuam a ser obrigatórias.

### Estado

- Proposta SQL criada e isolada; sem alteração no banco remoto.
- Não foram criadas novas migrações oficiais nem reparado o histórico.
- Não foram executados `GRANT`, `REVOKE`, DDL ou alterações Auth na produção.
- Testes locais permanecem bloqueados pela ausência de Supabase CLI/Docker neste ambiente.

## Fase seguinte — revisão das políticas RLS e matriz de testes

Foi feita uma leitura directa de pg_policies e uma verificação de has_table_privilege, sem escrita no banco.

- RLS activo nas cinco tabelas auditadas.
- A política pública de bookings permite INSERT apenas com status pending, início futuro e ends_at posterior a starts_at.
- A leitura de pagamentos e bookings e a gestão administrativa são condicionadas à existência do user_id em spa_admins.
- A inserção de pagamentos exige created_by = auth.uid().
- As permissões SQL efectivas continuam amplas para anon e authenticated, incluindo TRUNCATE; RLS não é barreira para TRUNCATE.

Foi adicionada a matriz de testes em supabase/proposals/SECURITY-TEST-MATRIX.md. A proposta de GRANTs deve ser tratada como rascunho até executar os testes em Supabase local. Atenção: as políticas RLS de business_hours e services também contêm INSERT/DELETE para administradores; se a interface ou manutenção usar essas operações, os GRANTs finais devem contemplá-las explicitamente ou a política deve ser revista em conjunto.

Recuperação: histórico remoto confirmado com nove versões. Ainda não foi possível localizar e recuperar com segurança os três ficheiros ausentes. Docker e Supabase CLI não estão disponíveis no ambiente de trabalho, por isso não houve testes locais nem migração oficial criada.

**Nenhuma alteração SQL foi aplicada à base remota.** Não foram modificados Auth, RLS, GRANTs ou dados.