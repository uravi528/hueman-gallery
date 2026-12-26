-- Apply after studio.sql. Existing rows and client-facing plans are preserved.
begin;
do $$ begin
 if to_regprocedure('public.is_studio()') is null then raise exception 'Apply studio.sql first'; end if;
end $$;
alter table public.galleries
 add column if not exists private_draft text,
 add column if not exists quote_usd numeric(10,2) check(quote_usd>=0),
 add column if not exists inquiry_id uuid references public.inquiries(id) on delete set null;
alter table public.inquiries add column if not exists scheduled_date date;
commit;
