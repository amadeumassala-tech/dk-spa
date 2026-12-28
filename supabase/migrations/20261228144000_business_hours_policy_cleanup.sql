drop policy if exists "Admins manage business hours" on public.spa_business_hours;
create policy "Admins insert business hours" on public.spa_business_hours
for insert to authenticated with check (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())));
create policy "Admins update business hours" on public.spa_business_hours
for update to authenticated using (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())));
create policy "Admins delete business hours" on public.spa_business_hours
for delete to authenticated using (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())));
