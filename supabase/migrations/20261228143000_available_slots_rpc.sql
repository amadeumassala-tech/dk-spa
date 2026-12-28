create or replace function public.get_available_spa_slots(p_service_id uuid, p_date date)
returns table(slot_time time)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  duration integer;
  hours public.spa_business_hours%rowtype;
  local_slot timestamp;
  slot_start timestamptz;
  slot_end timestamptz;
begin
  select duration_minutes into duration
  from public.spa_services
  where id = p_service_id and is_active = true;
  if duration is null then return; end if;

  select * into hours
  from public.spa_business_hours
  where weekday = extract(dow from p_date)::smallint;
  if not found or hours.is_closed then return; end if;

  for local_slot in
    select generate_series(
      (p_date + hours.opens_at)::timestamp,
      (p_date + hours.closes_at - make_interval(mins => duration))::timestamp,
      interval '30 minutes'
    )
  loop
    slot_start := local_slot at time zone 'Africa/Luanda';
    slot_end := slot_start + make_interval(mins => duration);
    if slot_start > now()
       and not exists (
         select 1 from public.spa_bookings b
         where b.status in ('pending', 'confirmed')
           and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(slot_start, slot_end, '[)')
       )
    then
      slot_time := local_slot::time;
      return next;
    end if;
  end loop;
end;
$$;

revoke all on function public.get_available_spa_slots(uuid, date) from public;
grant execute on function public.get_available_spa_slots(uuid, date) to anon, authenticated;
