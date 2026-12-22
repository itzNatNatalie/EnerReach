-- Optional database demo sample. RLS excludes this from live public views.
insert into public.districts(state_id,name) values('Sabah','Ranau') on conflict do nothing;
insert into public.source_datasets(id,name,source_url,publication_date,retrieved_at,license,resolution,quality,is_demo)
values('DEMO-v1','DEMO • synthetic scenario','https://example.com/enerreach-demo','2026-12-14',now(),'Synthetic sample; no real-world measurements','community','DEMO ONLY',true) on conflict do nothing;
insert into public.communities(id,name,district_id,households,population,published,is_demo)
select '00000000-0000-4000-8000-000000000001','DEMO • Bukit Cahaya',id,84,378,false,true from public.districts where state_id='Sabah' and name='Ranau' on conflict do nothing;
insert into public.electricity_access_observations(community_id,source_id,access_status,access_percent,outages,observed_at,evidence,verification_status,is_demo)
values('00000000-0000-4000-8000-000000000001','DEMO-v1','partial',62,16,'2026-12-14','estimated','pending',true);
