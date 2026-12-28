-- DK Spa — booking foundation
-- Apply in the Supabase SQL Editor after creating the project.
create extension if not exists btree_gist;

create table if not exists public.spa_services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  duration_minutes integer not null check (duration_minutes between 15 and 480),
  price_amount numeric(12,2),
  currency text not null default 'AOA',
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.spa_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.spa_bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('DK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  service_id uuid not null references public.spa_services(id),
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  customer_phone text not null check (char_length(trim(customer_phone)) between 6 and 32),
  notes text check (notes is null or char_length(notes) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'rejected', 'cancelled', 'completed')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (starts_at > now())
);

-- Initial capacity rule: one appointment at a time across the spa.
-- Pending and confirmed appointments reserve the time slot.
alter table public.spa_bookings
  drop constraint if exists spa_bookings_no_overlap;
alter table public.spa_bookings
  add constraint spa_bookings_no_overlap
  exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&)
  where (status in ('pending', 'confirmed'));

create index if not exists spa_bookings_starts_at_idx on public.spa_bookings (starts_at);
create index if not exists spa_bookings_status_idx on public.spa_bookings (status);
create index if not exists spa_bookings_service_idx on public.spa_bookings (service_id);

alter table public.spa_services enable row level security;
alter table public.spa_admins enable row level security;
alter table public.spa_bookings enable row level security;

drop policy if exists "Public can view active services" on public.spa_services;
create policy "Public can view active services"
  on public.spa_services for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Admins manage services" on public.spa_services;
create policy "Admins manage services"
  on public.spa_services for all
  to authenticated
  using (exists (select 1 from public.spa_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.spa_admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can view own admin record" on public.spa_admins;
create policy "Admins can view own admin record"
  on public.spa_admins for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Public can request a booking" on public.spa_bookings;
create policy "Public can request a booking"
  on public.spa_bookings for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and starts_at > now()
    and ends_at > starts_at
  );

drop policy if exists "Admins can view bookings" on public.spa_bookings;
create policy "Admins can view bookings"
  on public.spa_bookings for select
  to authenticated
  using (exists (select 1 from public.spa_admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can update bookings" on public.spa_bookings;
create policy "Admins can update bookings"
  on public.spa_bookings for update
  to authenticated
  using (exists (select 1 from public.spa_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.spa_admins a where a.user_id = auth.uid()));

-- Do not expose service-role credentials in the browser.
-- After creating the first admin account in Supabase Auth, run:
-- insert into public.spa_admins (user_id)
-- select id from auth.users where email = 'ADMIN_EMAIL_HERE';
