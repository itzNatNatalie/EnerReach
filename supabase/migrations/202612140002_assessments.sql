create function public.save_assessment(p_data jsonb) returns void language plpgsql security definer set search_path=public as $$ declare sid text; cid uuid;begin
 if not has_role(array['admin']) then raise exception 'Administrator role required';end if;
 cid:=(p_data->>'community_id')::uuid;
 if not exists(select 1 from communities where id=cid and published and not is_demo) then raise exception 'Published live community required';end if;
 sid:='resource-evidence-'||gen_random_uuid()::text;
 insert into source_datasets(id,name,source_url,publication_date,retrieved_at,license,resolution,quality) values(sid,p_data->>'source_name',p_data->>'source_url',(p_data->>'assessed_at')::date,now(),p_data->>'license','community','Administrator-reviewed resource survey');
 update communities set lat=round((p_data->>'lat')::numeric,2),lng=round((p_data->>'lng')::numeric,2),updated_at=now() where id=cid;
 insert into renewable_resource_assessments(community_id,source_id,demand,solar,water,head,flow,terrain,maintenance,budget,verified,assessed_at)
 values(cid,sid,(p_data->>'demand')::numeric,(p_data->>'solar')::numeric,case p_data->>'water' when 'yes' then true when 'no' then false else null end,(p_data->>'head')::numeric,(p_data->>'flow')::numeric,p_data->>'terrain',case p_data->>'maintenance' when 'yes' then true when 'no' then false else null end,(p_data->>'budget')::numeric,true,(p_data->>'assessed_at')::date);
end;$$;
revoke all on function public.save_assessment(jsonb) from public,anon,authenticated;
grant execute on function public.save_assessment(jsonb) to authenticated;
