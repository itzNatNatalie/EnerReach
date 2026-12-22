-- EnerReach: apply to a new Supabase project. All exposed tables use RLS.
create extension if not exists pgcrypto;
create table public.roles (name text primary key check(name in ('community','ngo','provider','admin')));
insert into public.roles values ('community'),('ngo'),('provider'),('admin');
create table public.profiles (id uuid primary key references auth.users on delete cascade, role text not null default 'community' references public.roles, requested_role text not null default 'community' check(requested_role in ('community','ngo','provider')), created_at timestamptz not null default now());
create function public.has_role(allowed text[]) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role=any(allowed)); $$;
create function public.on_signup() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,role,requested_role) values(new.id,'community',case when new.raw_user_meta_data->>'requested_role' in ('ngo','provider') then new.raw_user_meta_data->>'requested_role' else 'community' end); return new; end; $$;
create trigger create_profile after insert on auth.users for each row execute function public.on_signup();
create table public.states (id text primary key);
insert into states values ('Johor'),('Kedah'),('Kelantan'),('Melaka'),('Negeri Sembilan'),('Pahang'),('Perak'),('Perlis'),('Pulau Pinang'),('Sabah'),('Sarawak'),('Selangor'),('Terengganu'),('W.P. Kuala Lumpur'),('W.P. Labuan'),('W.P. Putrajaya');
create table public.districts (id uuid primary key default gen_random_uuid(),state_id text not null references states,name text not null,unique(state_id,name));
create table public.source_datasets(id text primary key,name text not null,source_url text not null check(source_url ~ '^https://'),publication_date date,retrieved_at timestamptz not null,license text not null,resolution text not null check(resolution in ('national','state','district','community')),quality text not null,is_demo boolean not null default false,sha256 text);
create table public.communities(id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 2 and 120),district_id uuid not null references districts,lat numeric,lng numeric,households integer check(households>=0),population integer check(population>=0),needs text[] not null default '{}',published boolean not null default false,is_demo boolean not null default false,updated_at timestamptz not null default now(),check((lat is null and lng is null) or (lat between 0 and 8 and lng between 99 and 120)),check(lat is null or (lat=round(lat,2) and lng=round(lng,2))));
create table public.electricity_access_observations(id uuid primary key default gen_random_uuid(),community_id uuid references communities,district_id uuid references districts,source_id text not null references source_datasets,access_status text not null default 'unknown' check(access_status in ('none','partial','reliable','unknown')),access_percent numeric check(access_percent between 0 and 100),outages integer check(outages between 0 and 744),observed_at date not null,evidence text not null check(evidence in ('observed','reported','estimated','unavailable')),verification_status text not null default 'pending' check(verification_status in ('pending','verified','rejected')),is_demo boolean not null default false,check((community_id is null) <> (district_id is null)),unique(district_id,source_id,observed_at));
create table public.community_reports(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles,state text not null references states,district text not null check(length(district) between 2 and 100),village text not null check(length(village) between 2 and 120),access text not null check(access in ('none','partial','reliable','unknown')),outages integer not null check(outages between 0 and 744),issue text not null check(issue in ('No electricity','Frequent outages','Unsafe infrastructure','Other')),description text not null check(length(trim(description)) between 20 and 2000),consent boolean not null default false,lat numeric,lng numeric,photo_path text,status text not null default 'pending' check(status in ('pending','verified','rejected')),is_demo boolean not null default false,created_at timestamptz not null default now(),fingerprint text not null,check((lat is null and lng is null) or (consent and lat between 0 and 8 and lng between 99 and 120 and lat=round(lat,1) and lng=round(lng,1))),check(photo_path is null or photo_path=user_id::text||'/'||id::text||'.jpg'));
create unique index reports_duplicate on community_reports(user_id,fingerprint);
create index reports_owner_date on community_reports(user_id,created_at desc);
create index reports_review_queue on community_reports(status,created_at);
create index communities_district on communities(district_id);
create index observations_community_date on electricity_access_observations(community_id,observed_at desc);
create function public.guard_report() returns trigger language plpgsql security definer set search_path=public as $$ begin
 if auth.uid() is not null then
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from community_reports where user_id=auth.uid() and created_at>now()-interval '1 hour')>=5 then raise exception 'Report limit reached. Please try again in one hour.';end if;
 new.user_id:=auth.uid();new.status:='pending';new.is_demo:=false;new.created_at:=now();
 end if;
 new.fingerprint:=encode(sha256(convert_to(lower(regexp_replace(trim(new.state)||'|'||trim(new.district)||'|'||trim(new.village)||'|'||trim(new.issue)||'|'||trim(new.description),'\s+',' ','g')),'UTF8')),'hex');return new;end;$$;
create trigger report_guard before insert on community_reports for each row execute function guard_report();
create table public.renewable_resource_assessments(id uuid primary key default gen_random_uuid(),community_id uuid not null references communities,source_id text not null references source_datasets,demand numeric check(demand>0),solar numeric check(solar between 0 and 12),water boolean,head numeric check(head>0),flow numeric check(flow>0),terrain text not null default 'unknown' check(terrain in ('gentle','steep','unknown')),maintenance boolean,budget numeric check(budget>0),verified boolean not null default false,assessed_at date not null,notes text not null default '');
create index assessments_community on renewable_resource_assessments(community_id,assessed_at desc);
create table public.energy_recommendations(id uuid primary key default gen_random_uuid(),community_id uuid not null references communities,user_id uuid not null references profiles,engine_version text not null,inputs jsonb not null,result jsonb not null,created_at timestamptz not null default now());
create table public.projects(id uuid primary key default gen_random_uuid(),owner_id uuid references profiles,community_id uuid references communities,title text not null check(length(title) between 5 and 120),state text not null references states,district text not null,technology text not null check(technology in ('Solar PV','Micro-hydro','Hybrid')),organization text not null check(length(organization) between 2 and 120),status text not null default 'proposed' check(status in ('proposed','approved','ongoing','completed')),funding text not null check(funding in ('Seeking funding','Partially funded','Fully funded')),beneficiaries integer check(beneficiaries between 1 and 1000000),verified_beneficiaries integer check(verified_beneficiaries>=0),milestones text[] not null check(cardinality(milestones) between 1 and 10),approved boolean not null default false,is_demo boolean not null default false,created_at timestamptz not null default now(),foreign key(state,district) references districts(state_id,name));
create index projects_owner_status on projects(owner_id,status);
create table public.project_updates(id uuid primary key default gen_random_uuid(),project_id uuid not null references projects,user_id uuid not null references profiles,summary text not null check(length(summary) between 20 and 2000),evidence_url text not null check(evidence_url ~ '^https://'),proposed_status text not null check(proposed_status in ('approved','ongoing','completed')),verified_beneficiaries integer check(verified_beneficiaries>=0),approved boolean not null default false,created_at timestamptz not null default now());
create index updates_project_date on project_updates(project_id,created_at desc);
create table public.audit_logs(id bigint generated always as identity primary key,actor_id uuid,action text not null,table_name text not null,record_id text,created_at timestamptz not null default now());
create function public.audit_change() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into audit_logs(actor_id,action,table_name,record_id) values(auth.uid(),TG_OP,TG_TABLE_NAME,coalesce(new.id::text,old.id::text)); return coalesce(new,old);end;$$;
do $$ declare t text;begin foreach t in array array['profiles','communities','community_reports','electricity_access_observations','renewable_resource_assessments','projects','project_updates','source_datasets'] loop execute format('create trigger audit_row after insert or update or delete on %I for each row execute function public.audit_change()',t);end loop;end;$$;
-- RLS defaults to deny. Browser users cannot mutate roles, verified states or audit logs.
do $$ declare t text;begin foreach t in array array['roles','profiles','states','districts','source_datasets','communities','electricity_access_observations','community_reports','renewable_resource_assessments','energy_recommendations','projects','project_updates','audit_logs'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon,authenticated',t);end loop;end;$$;
grant select on roles,states,districts,source_datasets,communities,electricity_access_observations,renewable_resource_assessments,projects,project_updates to anon,authenticated;
grant select on profiles,community_reports,energy_recommendations,audit_logs to authenticated;
grant insert on community_reports,projects,project_updates,energy_recommendations to authenticated;
create policy roles_read on roles for select using(true);
create policy states_read on states for select using(true);
create policy districts_read on districts for select using(true);
create policy sources_read on source_datasets for select using(not is_demo or has_role(array['admin']));
create policy profile_read on profiles for select to authenticated using(id=auth.uid() or has_role(array['admin']));
create policy community_read on communities for select using((published and not is_demo) or has_role(array['admin']));
create policy observation_read on electricity_access_observations for select using((verification_status='verified' and not is_demo and (district_id is not null or exists(select 1 from communities c where c.id=community_id and c.published and not c.is_demo))) or has_role(array['admin']));
create policy resource_read on renewable_resource_assessments for select using((verified and exists(select 1 from communities c where c.id=community_id and c.published and not c.is_demo)) or has_role(array['admin']));
create policy report_read on community_reports for select to authenticated using(user_id=auth.uid() or has_role(array['admin']));
create policy report_insert on community_reports for insert to authenticated with check(user_id=auth.uid() and status='pending' and not is_demo);
create policy recommendation_read on energy_recommendations for select to authenticated using(user_id=auth.uid() or has_role(array['admin']));
create policy recommendation_insert on energy_recommendations for insert to authenticated with check(user_id=auth.uid());
create policy project_read on projects for select using((approved and not is_demo) or owner_id=auth.uid() or has_role(array['admin']));
create policy project_insert on projects for insert to authenticated with check(owner_id=auth.uid() and has_role(array['ngo','provider','admin']) and not approved and not is_demo and status='proposed' and verified_beneficiaries is null);
create policy update_read on project_updates for select using((approved and exists(select 1 from projects p where p.id=project_id and p.approved and not p.is_demo)) or user_id=auth.uid() or has_role(array['admin']));
create policy update_insert on project_updates for insert to authenticated with check(user_id=auth.uid() and not approved and verified_beneficiaries is null and has_role(array['ngo','provider','admin']) and exists(select 1 from projects p where p.id=project_id and (p.owner_id=auth.uid() or has_role(array['admin']))));
create policy audit_read on audit_logs for select to authenticated using(has_role(array['admin']));
-- Security-invoker view respects source-table RLS and never joins district averages to communities.
create view public.public_communities with (security_invoker=true) as
select c.id,c.name,d.state_id as state,d.name as district,c.lat::float8,c.lng::float8,c.households,c.population,
 coalesce(o.access_status,'unknown') as access,o.access_percent::float8 as "accessPercent",o.outages,c.needs,
 a.demand::float8,a.solar::float8,a.water,a.head::float8,a.flow::float8,coalesce(a.terrain,'unknown') as terrain,a.maintenance,a.budget::float8,
 c.is_demo as "isDemo",coalesce(o.verification_status='verified',false) as verified,c.updated_at::text as "updatedAt",coalesce(o.evidence,'unavailable') as evidence,coalesce(s.name,'No published observation') as source,coalesce((select jsonb_agg(to_jsonb(sd)) from source_datasets sd where sd.id in (o.source_id,a.source_id)),'[]'::jsonb) as sources
from communities c join districts d on c.district_id=d.id
left join lateral (select * from electricity_access_observations where community_id=c.id and verification_status='verified' and not is_demo order by observed_at desc limit 1) o on true
left join source_datasets s on s.id=o.source_id
left join lateral (select * from renewable_resource_assessments where community_id=c.id and verified order by assessed_at desc limit 1) a on true
where c.published and not c.is_demo;
grant select on public_communities to anon,authenticated;
create function public.review_record(p_kind text,p_id uuid,p_approve boolean) returns void language plpgsql security definer set search_path=public as $$ declare u project_updates;begin
 if not has_role(array['admin']) then raise exception 'Administrator role required';end if;
 if p_kind='report' then update community_reports set status=case when p_approve then 'verified' else 'rejected' end where id=p_id;
 elsif p_kind='project' then update projects set approved=p_approve,status=case when p_approve then 'approved' else 'proposed' end where id=p_id;
 elsif p_kind='update' then select * into strict u from project_updates where id=p_id for update;update project_updates set approved=p_approve where id=p_id;if p_approve then update projects set status=u.proposed_status,verified_beneficiaries=coalesce(u.verified_beneficiaries,verified_beneficiaries) where id=u.project_id;end if;
 else raise exception 'Unknown review kind';end if;end;$$;
create function public.assign_role(p_id uuid,p_role text) returns void language plpgsql security definer set search_path=public as $$ begin
 if not has_role(array['admin']) then raise exception 'Administrator role required';end if;
 if p_role not in ('community','ngo','provider') then raise exception 'Admin assignment requires a trusted SQL operator';end if;
 if p_id=auth.uid() then raise exception 'Cannot modify own role';end if;
 update profiles set role=p_role where id=p_id;end;$$;
create function public.publish_community(p_data jsonb) returns uuid language plpgsql security definer set search_path=public as $$ declare cid uuid;did uuid;sid text;begin
 if not has_role(array['admin']) then raise exception 'Administrator role required';end if;
 select id into strict did from districts where state_id=p_data->>'state' and name=p_data->>'district';
 sid:='community-evidence-'||gen_random_uuid()::text;
 insert into source_datasets(id,name,source_url,publication_date,retrieved_at,license,resolution,quality) values(sid,p_data->>'source_name',p_data->>'source_url',(p_data->>'observed_at')::date,now(),p_data->>'license','community','Administrator-reviewed aggregate community observation');
 insert into communities(name,district_id,households,population,needs,published) values(p_data->>'name',did,(p_data->>'households')::integer,(p_data->>'population')::integer,array(select jsonb_array_elements_text(coalesce(p_data->'needs','[]'::jsonb))),true) returning id into cid;
 insert into electricity_access_observations(community_id,source_id,access_status,access_percent,outages,observed_at,evidence,verification_status) values(cid,sid,p_data->>'access',(p_data->>'access_percent')::numeric,(p_data->>'outages')::integer,(p_data->>'observed_at')::date,p_data->>'evidence','verified');
 return cid;end;$$;
create function public.import_amenities(p_source jsonb,p_rows jsonb) returns void language plpgsql security definer set search_path=public as $$ declare r jsonb;did uuid;begin
 insert into source_datasets(id,name,source_url,publication_date,retrieved_at,license,resolution,quality,is_demo,sha256) values(p_source->>'id',p_source->>'name',p_source->>'source_url',(p_source->>'publication_date')::date,(p_source->>'retrieved_at')::timestamptz,p_source->>'license','district',p_source->>'quality',false,p_source->>'sha256') on conflict(id) do update set retrieved_at=excluded.retrieved_at,sha256=excluded.sha256,publication_date=excluded.publication_date;
 for r in select * from jsonb_array_elements(p_rows) loop
 insert into districts(state_id,name) values(r->>'state',r->>'district') on conflict(state_id,name) do update set name=excluded.name returning id into did;
 insert into electricity_access_observations(district_id,source_id,access_percent,observed_at,evidence,verification_status) values(did,p_source->>'id',(r->>'electricity')::numeric,(r->>'date')::date,'estimated','verified') on conflict(district_id,source_id,observed_at) do update set access_percent=excluded.access_percent;
 end loop;end;$$;
-- Postgres grants EXECUTE to PUBLIC by default: explicitly remove it from every privileged function.
revoke all on function on_signup(),audit_change(),guard_report(),review_record(text,uuid,boolean),assign_role(uuid,text),publish_community(jsonb),import_amenities(jsonb,jsonb) from public,anon,authenticated;
grant execute on function review_record(text,uuid,boolean),assign_role(uuid,text),publish_community(jsonb) to authenticated;
grant execute on function import_amenities(jsonb,jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('report-evidence','report-evidence',false,5242880,array['image/jpeg']) on conflict(id) do nothing;
create policy evidence_upload on storage.objects for insert to authenticated with check(bucket_id='report-evidence' and (storage.foldername(name))[1]=auth.uid()::text);
create policy evidence_read on storage.objects for select to authenticated using(bucket_id='report-evidence' and ((storage.foldername(name))[1]=auth.uid()::text or public.has_role(array['admin'])));
create policy evidence_delete on storage.objects for delete to authenticated using(bucket_id='report-evidence' and (storage.foldername(name))[1]=auth.uid()::text and not exists(select 1 from public.community_reports r where r.photo_path=name));
