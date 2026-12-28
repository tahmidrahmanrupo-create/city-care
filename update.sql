-- Run after schema.sql, in Supabase SQL Editor. Safe to run again.
create or replace function public.my_role() returns text language sql stable security definer set search_path='' as
$$ select role from public.profiles where id=auth.uid() $$;

drop policy if exists "profile read self or admin" on public.profiles;
drop policy if exists "admin manage profiles" on public.profiles;
drop policy if exists "admin manage site content" on public.site_content;
drop policy if exists "role based record read" on public.records;
drop policy if exists "staff insert records" on public.records;
drop policy if exists "staff update records" on public.records;
drop policy if exists "admin staff delete records" on public.records;

create policy "profile read self or admin" on public.profiles for select to authenticated
using (id=auth.uid() or public.my_role() in ('admin','staff'));
create policy "admin manage profiles" on public.profiles for all to authenticated
using (public.my_role()='admin') with check (public.my_role()='admin');
create policy "admin manage site content" on public.site_content for all to authenticated
using (public.my_role()='admin') with check (public.my_role()='admin');
create policy "role based record read" on public.records for select to authenticated using (
  public.my_role() in ('admin','staff')
  or (public.my_role()='doctor' and kind in ('patients','appointments','medicines'))
  or (public.my_role()='patient' and kind in ('appointments','bills') and lower(patient_email)=lower(auth.jwt()->>'email')));
create policy "staff insert records" on public.records for insert to authenticated with check (
  public.my_role() in ('admin','staff') or (public.my_role()='doctor' and kind in ('patients','appointments')));
create policy "staff update records" on public.records for update to authenticated
using (public.my_role() in ('admin','staff') or (public.my_role()='doctor' and kind in ('patients','appointments')))
with check (public.my_role() in ('admin','staff') or (public.my_role()='doctor' and kind in ('patients','appointments')));
create policy "admin staff delete records" on public.records for delete to authenticated
using (public.my_role() in ('admin','staff'));

-- Every new login gets a patient profile; also fill in existing users.
create or replace function public.new_profile() returns trigger language plpgsql security definer set search_path='' as
$$ begin insert into public.profiles(id) values (new.id) on conflict do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

-- Set roles: replace the emails, remove the leading "--", then run.
-- update public.profiles set role='admin' where id=(select id from auth.users where email='admin@example.com');
-- update public.profiles set role='doctor' where id=(select id from auth.users where email='doctor@example.com');
