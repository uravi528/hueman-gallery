-- Run once after studio.sql. Both seats require separate, invited photographer accounts.
begin;
alter table public.pages add column teaser text check(length(teaser)<=300),
 add column portrait text check(portrait is null or (slug in ('hetu','urav') and portrait ~ ('^portraits/'||slug||'/[a-f0-9-]{36}[.]jpg$'))),
 add column hue text check(length(hue)<=300), add column invitation text check(length(invitation)<=100);

create table public.studio_seats(
 account uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 person text unique not null check(person in ('hetu','urav'))
);
alter table public.studio_seats enable row level security;
revoke all on public.studio_seats from public,anon,authenticated;
grant select,insert on public.studio_seats to authenticated;
create policy own_seat on public.studio_seats for select to authenticated using(public.is_studio() and account=auth.uid());
create policy choose_once on public.studio_seats for insert to authenticated with check(public.is_studio() and account=auth.uid());

create function public.can_edit_page(s text) returns boolean language sql stable security invoker set search_path=pg_catalog as $$
 select s not in ('hetu','urav') or exists(select from public.studio_seats where account=auth.uid() and person=s)
$$;
create policy personal_create on public.pages as restrictive for insert to authenticated with check(public.can_edit_page(slug));
create policy personal_change on public.pages as restrictive for update to authenticated using(public.can_edit_page(slug)) with check(public.can_edit_page(slug));
create policy personal_remove on public.pages as restrictive for delete to authenticated using(public.can_edit_page(slug));
create policy bio_visibility on public.pages as restrictive for select to authenticated using(published or public.can_edit_page(slug));
create policy own_portrait on storage.objects for all to authenticated using(
 bucket_id='photos' and public.is_studio() and name ~ '^portraits/(hetu|urav)/[a-f0-9-]{36}[.]jpg$' and public.can_edit_page(split_part(name,'/',2))
) with check(
 bucket_id='photos' and public.is_studio() and name ~ '^portraits/(hetu|urav)/[a-f0-9-]{36}[.]jpg$' and public.can_edit_page(split_part(name,'/',2))
);
create table public.studio_tasks(
 id uuid primary key default gen_random_uuid(),
 account uuid not null default auth.uid() references auth.users(id) on delete cascade,
 due date not null, title text not null check(length(trim(title)) between 1 and 200),
 done boolean not null default false
);
create index studio_due on public.studio_tasks(account,due);
alter table public.studio_tasks enable row level security;
revoke all on public.studio_tasks from public,anon,authenticated;
grant select,insert,update,delete on public.studio_tasks to authenticated;
create policy private_tasks on public.studio_tasks for all to authenticated using(public.is_studio() and account=auth.uid()) with check(public.is_studio() and account=auth.uid());
commit;
