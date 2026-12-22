-- Public, moderated Sabah reports for the no-sign-in edition.
alter table public.community_reports alter column user_id drop not null;
alter table public.community_reports add column if not exists ip_hash text;
create index if not exists reports_ip_hour on public.community_reports(ip_hash, created_at desc);
alter table public.community_reports drop constraint if exists community_reports_photo_path_check;
alter table public.community_reports add constraint community_reports_photo_path_check check (
  photo_path is null or photo_path = coalesce(user_id::text, 'public') || '/' || id::text || '.jpg'
);
create or replace function public.guard_report() returns trigger language plpgsql security definer set search_path=public as $$ begin
  if auth.uid() is not null then
    perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
    if (select count(*) from community_reports where user_id=auth.uid() and created_at>now()-interval '1 hour')>=5 then raise exception 'Report limit reached. Please try again in one hour.'; end if;
    new.user_id:=auth.uid();
  elsif new.ip_hash is not null then
    perform pg_advisory_xact_lock(hashtext(new.ip_hash));
    if (select count(*) from community_reports where ip_hash=new.ip_hash and created_at>now()-interval '1 hour')>=5 then raise exception 'Report limit reached. Please try again in one hour.'; end if;
  else
    raise exception 'Anonymous report origin is required';
  end if;
  new.status:='pending'; new.is_demo:=false; new.created_at:=now();
  new.fingerprint:=encode(sha256(convert_to(lower(regexp_replace(trim(new.state)||'|'||trim(new.district)||'|'||trim(new.village)||'|'||trim(new.issue)||'|'||trim(new.description),'\s+',' ','g')),'UTF8')),'hex');
  if exists(select 1 from community_reports where fingerprint=new.fingerprint and created_at>now()-interval '30 days') then raise exception 'Duplicate report'; end if;
  return new;
end;$$;
