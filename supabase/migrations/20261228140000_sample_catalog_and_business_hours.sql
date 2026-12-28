-- Sample DK Spa catalogue and opening hours. All values are illustrative and must be replaced before public launch.
update public.spa_services
set is_active = false, updated_at = now()
where name in ('Massagens & relaxamento', 'Cuidados faciais', 'Cuidados corporais');

insert into public.spa_services (name, description, duration_minutes, price_amount, currency, is_active, display_order)
values
('Massagem relaxante', 'Massagem de corpo inteiro com movimentos suaves para promover relaxamento e conforto.', 60, 18000, 'AOA', true, 1),
('Massagem de pedras quentes', 'Experiência de relaxamento com aplicação cuidadosa de pedras aquecidas.', 75, 25000, 'AOA', true, 2),
('Limpeza facial profunda', 'Rotina facial de limpeza e cuidado adaptada às necessidades da pele.', 60, 16000, 'AOA', true, 3),
('Hidratação facial', 'Tratamento facial hidratante para melhorar a sensação de conforto da pele.', 45, 14000, 'AOA', true, 4),
('Esfoliação corporal', 'Cuidado corporal de esfoliação para uma sensação de pele renovada.', 60, 18000, 'AOA', true, 5),
('Ritual corporal nutritivo', 'Experiência corporal prolongada com aplicação de produtos nutritivos.', 90, 28000, 'AOA', true, 6)
on conflict do nothing;

create table if not exists public.spa_business_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  opens_at time,
  closes_at time,
  is_closed boolean not null default false,
  check (
    (is_closed = true and opens_at is null and closes_at is null)
    or (is_closed = false and opens_at is not null and closes_at is not null and closes_at > opens_at)
  )
);

alter table public.spa_business_hours enable row level security;

drop policy if exists "Public can view business hours" on public.spa_business_hours;
create policy "Public can view business hours"
  on public.spa_business_hours for select to anon, authenticated using (true);

drop policy if exists "Admins manage business hours" on public.spa_business_hours;
create policy "Admins manage business hours"
  on public.spa_business_hours for all to authenticated
  using (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.spa_admins a where a.user_id = (select auth.uid())));

grant select on public.spa_business_hours to anon, authenticated;
grant insert, update, delete on public.spa_business_hours to authenticated;

insert into public.spa_business_hours (weekday, opens_at, closes_at, is_closed)
values
(0, null, null, true),
(1, '09:00', '19:00', false),
(2, '09:00', '19:00', false),
(3, '09:00', '19:00', false),
(4, '09:00', '19:00', false),
(5, '09:00', '19:00', false),
(6, '09:00', '17:00', false)
on conflict (weekday) do update
set opens_at = excluded.opens_at, closes_at = excluded.closes_at, is_closed = excluded.is_closed;

create or replace function public.validate_spa_booking()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  service_duration integer;
  local_start timestamp;
  local_end timestamp;
  day_hours public.spa_business_hours%rowtype;
begin
  select duration_minutes into service_duration
  from public.spa_services
  where id = new.service_id and is_active = true;

  if service_duration is null then
    raise exception 'Service unavailable';
  end if;

  if new.starts_at <= now() then
    raise exception 'Booking must be in the future';
  end if;

  new.ends_at := new.starts_at + make_interval(mins => service_duration);
  local_start := timezone('Africa/Luanda', new.starts_at);
  local_end := timezone('Africa/Luanda', new.ends_at);

  select * into day_hours
  from public.spa_business_hours
  where weekday = extract(dow from local_start)::smallint;

  if not found or day_hours.is_closed then
    raise exception 'Spa is closed on this day';
  end if;

  if local_start::time < day_hours.opens_at
     or local_end::time > day_hours.closes_at
     or local_start::date <> local_end::date then
    raise exception 'Booking is outside business hours';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_spa_booking_before_write on public.spa_bookings;
create trigger validate_spa_booking_before_write
before insert or update of service_id, starts_at on public.spa_bookings
for each row execute function public.validate_spa_booking();

revoke execute on function public.validate_spa_booking() from public, anon, authenticated;
