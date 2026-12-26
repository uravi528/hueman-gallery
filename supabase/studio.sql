-- Apply once after migration-all.sql
begin;
set local search_path=public,extensions;
create function public.is_studio() returns boolean language sql stable as $$
 select coalesce(auth.jwt()->'app_metadata'->>'hueman_role'='photographer',false)
$$;

drop policy if exists "galleries readable" on galleries;
drop policy if exists "photos readable" on photos;
drop policy if exists "public read photos" on storage.objects;
drop policy if exists "auth write photos" on storage.objects;
drop policy if exists "auth write brand" on storage.objects;
update storage.buckets set public=false where id='photos';
create policy studio_objects on storage.objects for all to authenticated
 using (bucket_id in ('photos','brand') and public.is_studio() and ((bucket_id='photos' and split_part(name,'/',1)='films') or exists
 (select from public.galleries g where g.id::text=split_part(name,'/',1) and owner_id=auth.uid())))
 with check (bucket_id in ('photos','brand') and public.is_studio() and ((bucket_id='photos' and split_part(name,'/',1)='films') or exists
 (select from public.galleries g where g.id::text=split_part(name,'/',1) and owner_id=auth.uid())));
create policy studio_required on galleries as restrictive for all to anon,authenticated using (is_studio());
create policy studio_required on photos as restrictive for all to anon,authenticated using (is_studio());
alter table galleries add column code_hash text, add column progress text default 'Planning',
 add column plan text default '', add column client_notes text default '', add column favorites uuid[] default '{}';
update galleries set code_hash=crypt(lower(trim(access_code)),gen_salt('bf',10)),access_code=null where access_code is not null and trim(access_code)<>'';
update galleries set access_code=null where access_code is not null;
-- Prevent new rows from referencing another owner's private files.
alter table photos add constraint scoped_photo_paths check (
 split_part(storage_path,'/',1)=gallery_id::text and split_part(thumb_path,'/',1)=gallery_id::text
 and storage_path !~ '(\.\.|%)' and thumb_path !~ '(\.\.|%)'
 and split_part(thumb_path,'/',2) like 'thumb-%') not valid;
alter table galleries add constraint scoped_cover check (
 cover_path is null or (split_part(cover_path,'/',1)=id::text and cover_path !~ '(\.\.|%)' and split_part(cover_path,'/',2) like 'thumb-%')) not valid;
create function hash_gallery_code() returns trigger language plpgsql set search_path=pg_catalog,extensions,public as $$
begin
 if new.access_code is not null then
 new.code_hash=case when trim(new.access_code)<>'' then crypt(lower(trim(new.access_code)),gen_salt('bf',10)) end;
 new.access_code=null;
 end if;
 return new;
end $$;
create trigger protect_code before insert or update of access_code on galleries for each row execute function hash_gallery_code();
create function verify_gallery(gid uuid, candidate text) returns boolean language sql set search_path=pg_catalog,extensions,public as $$
 select code_hash is null or (candidate<>'' and crypt(lower(trim(candidate)),code_hash)=code_hash) from public.galleries where id=gid
$$;

create table pages(slug text primary key check(slug ~ '^[a-z0-9-]+$'), title text not null, body text not null default '', showcase text default '', film text default '', published boolean default false);
insert into pages(slug,title,body,published) values
('home','The Human Experience','Documentary photography & interview films by Hetu and Uravi',true),
('about','About us','We’re Hetu and Uravi. We started by taking pictures of our friends. Somewhere between the two cameras we realised we were looking for the same thing. What would make this photograph mean something to the person in it?

That’s how we found Hueman. H for Hetu, U for Uravi, and hue for the colour we see in a story. Sometimes a whole day comes back to you through one shade of purple.',true),
('mission','Our mission','We want the person in the photograph to have a voice in the story. At a graduation we ask why you picked that field. When you’re building a brand we ask what made you start. Your answers shape what we photograph and what we keep in the film.',true),
('experience','The Human Experience','We sit down with you and record a conversation. Tell us where it began, who was there, or what almost made you change your mind. We weave your own words into a short film alongside the photographs.

We both photograph. Between us we carry a Sony α7 III and a Canon EOS R8, with different lenses and two ways of seeing the same moment.',true),
('himanee','Himanee’s graduation','Hunter College · June 2026

A purple gown against the green of the trees. A red apple on a graduation cap. And in between the portraits, a phone call that made Himanee smile.',true),
('parampara','Parampara by Milli Patel','A brand study for Milli Patel’s Parampara. The name means tradition. The question behind these photographs is how something passed down can feel personal today.',true);

create table slots(starts timestamptz primary key, available boolean not null default true);
create table inquiries(id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), name text not null,email text not null,message text not null, starts timestamptz references slots, status text default 'Pending' check(status in ('Pending','Confirmed','Declined','Closed')));
create unique index one_confirmation on inquiries(starts) where status='Confirmed';
create function reserve_time() returns trigger language plpgsql as $$
begin
 -- Closed bookings remain blocked until explicitly reopened.
 if new.starts is not null and (tg_op='INSERT' or (new.status='Confirmed' and old.status<>'Confirmed')) then
 perform 1 from public.slots where starts=new.starts and available and starts>now() for update;
 if not found then raise exception 'Time unavailable'; end if;
 if new.status='Confirmed' then update public.slots set available=false where starts=new.starts; end if;
 end if;
 return new;
end $$;
create function check_reopen() returns trigger language plpgsql as $$
begin
 if new.available and exists(select from public.inquiries where starts=new.starts and status='Confirmed') then
 raise exception 'Close the confirmed booking before reopening this time';
 end if;
 return new;
end $$;
create trigger protect_slot before update on slots for each row execute function check_reopen();
create trigger reserve before insert or update on inquiries for each row execute function reserve_time();
create table audit_events(id uuid primary key default gen_random_uuid(),at timestamptz default now(),actor uuid default auth.uid(),event text not null,subject text);
create table rate_windows(k text primary key,n int not null, until_at timestamptz not null);
create index rate_expiry on rate_windows(until_at);
create function consume(k_in text,cap int) returns boolean language plpgsql as $$
declare hits int;
begin
 delete from public.rate_windows where until_at<=now();
 insert into public.rate_windows values(k_in,1,now()+interval '10 minutes')
 on conflict(k) do update set n=rate_windows.n+1 returning n into hits;
 return hits<=cap;
end $$;
revoke execute on function consume(text,int),verify_gallery(uuid,text) from public,anon,authenticated;
grant execute on function consume(text,int),verify_gallery(uuid,text) to service_role;
alter table rate_windows enable row level security;
alter table audit_events enable row level security;
create policy audit_read on audit_events for select to authenticated using(is_studio());
grant select on audit_events to authenticated;
create function record_change() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.audit_events(event,subject) values(tg_table_name||' '||tg_op,coalesce(to_jsonb(new),to_jsonb(old))->>tg_argv[0]);
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['pages','slots','inquiries','galleries','photos'] loop
 if t in ('pages','slots','inquiries') then
 execute format('alter table %I enable row level security',t);
 execute format('create policy studio on %I for all to authenticated using(public.is_studio())',t);
 execute format('grant select,insert,update,delete on %I to authenticated',t);
 end if;
 execute format('create trigger audit after insert or update or delete on %I for each row execute function record_change(%L)',t,case t when 'pages' then 'slug' when 'slots' then 'starts' else 'id' end);
 end loop;
end $$;
grant all on pages,slots,inquiries,audit_events,rate_windows,galleries,photos to service_role;
commit;
