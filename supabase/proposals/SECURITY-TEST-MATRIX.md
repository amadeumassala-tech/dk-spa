# DK SPA — matriz de testes de segurança e recuperação

Estado: preparação documental; ainda não executada em ambiente local.
Data: 31/12/2026.

## 1. Verificações confirmadas por leitura remota

- As cinco tabelas spa_admins, spa_bookings, spa_business_hours, spa_payments e spa_services têm políticas RLS.
- spa_admins: utilizador autenticado só pode ler o seu próprio registo; essa associação autoriza o painel.
- spa_bookings: visitante pode inserir pedidos pendentes futuros; só administrador pode ler/actualizar.
- spa_business_hours: leitura pública; escrita reservada a administrador pelas políticas.
- spa_services: leitura pública apenas de serviços activos; administrador vê todos e gere catálogo.
- spa_payments: leitura/actualização reservadas a administrador; inserção exige created_by = auth.uid().
- has_table_privilege confirmou privilégios SQL amplos para anon e authenticated nas cinco tabelas, incluindo TRUNCATE. RLS não limita TRUNCATE; é necessário corrigir os GRANTs após testes.

## 2. Matriz obrigatória antes da aplicação

| Perfil | Operação | Resultado esperado |
|---|---|---|
| anon | Ler serviços activos e horários | Permitido |
| anon | Inserir booking pendente futuro válido | Permitido |
| anon | Ler bookings, pagamentos ou admins | Negado / zero linhas |
| anon | Alterar serviços, horários, pagamentos ou admins | Negado |
| anon | UPDATE, DELETE ou TRUNCATE em qualquer tabela | Negado |
| authenticated sem registo em spa_admins | Abrir painel e ler dados administrativos | Negado |
| authenticated sem registo em spa_admins | Alterar dados administrativos | Negado |
| admin em spa_admins | Ler e actualizar bookings | Permitido |
| admin em spa_admins | Ler/inserir/actualizar pagamentos | Permitido; created_by deve corresponder a auth.uid() |
| admin em spa_admins | Gerir serviços e horários | Permitido conforme a interface |
| admin | TRUNCATE ou operações não utilizadas | Negado |

## 3. Recuperação de migrações

O histórico remoto contém nove versões: 20261228215359, 20261228215424, 20261228215607, 20261228215609, 20261228215654, 20261228215914, 20261228215938, 20261228215954 e 20261228221754. A branch de preview contém apenas seis ficheiros segundo a auditoria anterior. Não reconstruir SQL a partir dos nomes: recuperar conteúdo original dos commits/branches que o criaram ou fazer db pull num ambiente local ligado de forma segura, comparar com o histórico e só então consolidar.

## 4. Bloqueio do ambiente

No ambiente actual, Docker não está instalado e a Supabase CLI não está disponível. Não foi possível iniciar Supabase local nem executar a matriz. Não usar a base de produção como substituto de testes.

## 5. Critério de saída

Só promover a proposta SQL para migração oficial depois de recuperar as nove definições originais; executar a matriz em ambiente isolado; confirmar o formulário de marcações e as acções administrativas; executar advisors; rever resultados; e validar novamente permissões e RLS.