-- DK Spa: automatic administrator assignment for the approved email.
create or replace function public.assign_dk_spa_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'intensotravel@gmail.com' then
    insert into public.spa_admins (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_assign_dk_spa_admin on auth.users;
create trigger on_auth_user_created_assign_dk_spa_admin
after insert on auth.users
for each row execute function public.assign_dk_spa_admin();

insert into public.spa_admins (user_id)
select id from auth.users
where lower(email) = 'intensotravel@gmail.com'
on conflict (user_id) do nothing;
