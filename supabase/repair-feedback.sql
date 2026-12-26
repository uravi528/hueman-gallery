-- One-time additive upgrade after studio.sql. Never changes legacy rows or files.
begin;
alter table public.galleries add column if not exists thank_you text check(char_length(thank_you)<=1600);
create table if not exists public.gallery_feedback (
 id uuid primary key default gen_random_uuid(),
 gallery_id uuid not null references public.galleries(id) on delete cascade,
 created_at timestamptz not null default now(),
 feedback text not null default '' check(char_length(feedback)<=3000),
 testimonial text not null default '' check(char_length(testimonial)<=800),
 consent boolean not null default false,
 published boolean not null default false,
 check (trim(feedback)<>'' or trim(testimonial)<>''),
 check (consent = (trim(testimonial)<>'')),
 check (not published or consent)
);
alter table public.gallery_feedback enable row level security;
revoke all on public.gallery_feedback from public,anon,authenticated;
grant select,update(published) on public.gallery_feedback to authenticated;
grant select,insert on public.gallery_feedback to service_role;
do $repair$
begin
if not exists(select from pg_policies where schemaname='public' and tablename='gallery_feedback' and policyname='owner_feedback') then
create policy owner_feedback on public.gallery_feedback for all to authenticated
 using (public.is_studio() and exists (select from public.galleries g where g.id=gallery_id and g.owner_id=auth.uid()));
end if;
if not exists(select from pg_trigger where tgrelid='public.gallery_feedback'::regclass and tgname='audit') then
create trigger audit after insert or update on public.gallery_feedback for each row execute function public.record_change('id');
end if;
end $repair$;
notify pgrst, 'reload schema';
commit;
select to_regclass('public.gallery_feedback') as feedback_table;
