-- DK SPA — proposta de privilégio mínimo (NÃO APLICADA)
-- Data: 2026-12-31
-- ATENÇÃO: ficheiro de proposta, fora de supabase/migrations.
-- Não executar contra produção antes de testes locais e revisão de políticas RLS.
-- A proposta foi derivada das operações observadas em src/components/AdminPanel.tsx
-- e do fluxo público de disponibilidade/marcação; confirmar o BookingForm real antes de aplicar.

begin;

-- Remove grants herdados e privilégios amplos, incluindo TRUNCATE, TRIGGER e REFERENCES.
revoke all privileges on table
  public.spa_admins,
  public.spa_bookings,
  public.spa_business_hours,
  public.spa_payments,
  public.spa_services
from public, anon, authenticated;

-- Portal público: catálogo e horários somente leitura; criação de pedido de marcação.
grant select on table public.spa_services to anon;
grant select on table public.spa_business_hours to anon;
grant insert on table public.spa_bookings to anon;

-- Painel autenticado: RLS continua a ser a barreira de autorização por linha.
grant select on table public.spa_admins to authenticated;
grant select, insert, update on table public.spa_services to authenticated;
grant select, update on table public.spa_business_hours to authenticated;
grant select, update on table public.spa_bookings to authenticated;
grant select, insert, update on table public.spa_payments to authenticated;

-- A RPC de disponibilidade é intencionalmente pública e retorna apenas horários.
-- Preservar o acesso necessário ao fluxo de marcação; não conceder EXECUTE a PUBLIC.
revoke all on function public.get_available_spa_slots(uuid, date) from public;
grant execute on function public.get_available_spa_slots(uuid, date) to anon, authenticated;

commit;

-- Validação obrigatória antes de aplicar:
-- 1. Testar em Supabase local: catálogo, horários, criação de booking, RPC de slots.
-- 2. Testar login admin, leitura/actualização de bookings, serviços, horários e pagamentos.
-- 3. Confirmar que anon não lê bookings, admins ou payments e não altera qualquer tabela.
-- 4. Confirmar que authenticated não-admin não ultrapassa as políticas RLS.
-- 5. Confirmar que nenhum fluxo necessita de DELETE/UPSERT/DELETE de dados.
