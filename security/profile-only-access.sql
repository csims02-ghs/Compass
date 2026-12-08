-- COMPASS profile-only access: stage and test before enabling any restricted account.
begin;
alter table public.profiles add column if not exists profile_view_only boolean not null default false;
alter table public.profiles add constraint compass_profile_view_only_caseload check (not profile_view_only or (caseload_only and role in ('rbt','para','teacher','bcba')));
create or replace function private.compass_is_profile_viewer() returns boolean
language sql stable security definer set search_path = '' as $$
 select coalesce((select p.profile_view_only from public.profiles p where p.id = (select auth.uid())),false);
$$;
revoke all on function private.compass_is_profile_viewer() from public;
grant execute on function private.compass_is_profile_viewer() to authenticated;
-- Restrictive policies AND with existing policies; ordinary accounts retain existing access.
-- Viewer reads only own staff profile directly; the profile endpoint returns selected student fields.
do $$
declare t record;
begin
 for t in select n.nspname as s,c.relname as t from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p') and c.relrowsecurity
 loop
  execute format('create policy compass_viewer_read_guard on %I.%I as restrictive for select to authenticated using (%s)',t.s,t.t,case when t.t='profiles' then '(not (select private.compass_is_profile_viewer()) or id = (select auth.uid()))' else 'not (select private.compass_is_profile_viewer())' end);
  execute format('create policy compass_viewer_insert_guard on %I.%I as restrictive for insert to authenticated with check (not (select private.compass_is_profile_viewer()))',t.s,t.t);
  execute format('create policy compass_viewer_update_guard on %I.%I as restrictive for update to authenticated using (not (select private.compass_is_profile_viewer())) with check (not (select private.compass_is_profile_viewer()))',t.s,t.t);
  execute format('create policy compass_viewer_delete_guard on %I.%I as restrictive for delete to authenticated using (not (select private.compass_is_profile_viewer()))',t.s,t.t);
 end loop;
end $$;
create policy compass_viewer_storage_guard on storage.objects as restrictive for all to authenticated using (not (select private.compass_is_profile_viewer())) with check (not (select private.compass_is_profile_viewer()));
-- The existing admin endpoint uses service_role. Do not let browser clients change this field.
create or replace function private.compass_protect_view_mode() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user in ('authenticated','anon') and (
   (TG_OP='INSERT' and new.profile_view_only) or
   (TG_OP='UPDATE' and new.profile_view_only is distinct from old.profile_view_only)
 ) then raise exception 'Only COMPASS administration may change profile access' using errcode='42501'; end if;
 return new;
end $$;
create trigger compass_protect_view_mode before insert or update on public.profiles for each row execute function private.compass_protect_view_mode();
commit;
