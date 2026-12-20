-- Painel de gestão: totais de contas e dias de uso, sem conteúdo de ninguém.
-- Quem pode abrir fica em private.app_admins (não escreva o e-mail aqui: este repositório é público).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.app_admins (email text primary key check (email = lower(email)));
alter table private.app_admins enable row level security;

-- uma linha por pessoa por dia em que abriu o app; some junto com a conta
create table if not exists private.use_days (
  day date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (day, user_id)
);
create index if not exists use_days_user_idx on private.use_days (user_id);
alter table private.use_days enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

-- o app chama ao abrir; só registra quem concordou com a política que explica isto
create or replace function public.register_use() returns void
language sql security definer set search_path = '' as $$
  insert into private.use_days (day, user_id)
  select (now() at time zone 'America/Sao_Paulo')::date, u.id
  from auth.users u
  where u.id = (select auth.uid())
    and coalesce(u.raw_user_meta_data ->> 'consent_version', '') >= '2026-12-20'
  on conflict do nothing;
$$;

-- devolve só totais, e só para o e-mail confirmado que está em private.app_admins
create or replace function public.manager_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb;
begin
  if not exists (
    select 1 from auth.users u join private.app_admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  ) then
    raise exception 'sem acesso' using errcode = '42501';
  end if;

  with acc as (
    select id, (created_at at time zone 'America/Sao_Paulo')::date as d, email_confirmed_at is not null as ok from auth.users
  ), dd as (
    select g::date as d from generate_series(hoje - 29, hoje, interval '1 day') g
  ), ww as (
    select g::date as d from generate_series(date_trunc('week', hoje::timestamp) - interval '11 weeks', date_trunc('week', hoje::timestamp), interval '1 week') g
  )
  select jsonb_build_object(
    'today', hoje,
    'since', (select min(day) from private.use_days),
    'accounts', (select count(*) from acc),
    'unconfirmed', (select count(*) from acc where not ok),
    'google', (select count(distinct user_id) from auth.identities where provider = 'google'),
    'new7', (select count(*) from acc where d > hoje - 7),
    'active1', (select count(*) from private.use_days where day = hoje),
    'active7', (select count(distinct user_id) from private.use_days where day > hoje - 7),
    'active30', (select count(distinct user_id) from private.use_days where day > hoje - 30),
    'prev7', (select count(distinct user_id) from private.use_days where day between hoje - 13 and hoje - 7),
    'back7', (select count(distinct a.user_id) from private.use_days a where a.day between hoje - 13 and hoje - 7
               and exists (select 1 from private.use_days b where b.user_id = a.user_id and b.day > hoje - 7)),
    'days', (select jsonb_agg(jsonb_build_object('d', dd.d,
               'new', (select count(*) from acc where acc.d = dd.d),
               'total', (select count(*) from acc where acc.d <= dd.d),
               'active', (select count(*) from private.use_days u where u.day = dd.d)) order by dd.d) from dd),
    'weeks', (select jsonb_agg(jsonb_build_object('d', ww.d,
               'new', (select count(*) from acc where acc.d between ww.d and ww.d + 6),
               'total', (select count(*) from acc where acc.d <= ww.d + 6),
               'active', (select count(distinct u.user_id) from private.use_days u where u.day between ww.d and ww.d + 6)) order by ww.d) from ww)
  ) into r;
  return r;
end $$;

revoke all on function public.register_use(), public.manager_stats() from public, anon;
grant execute on function public.register_use(), public.manager_stats() to authenticated;

-- apaga dias de uso com mais de 13 meses
select cron.schedule('meudia-limpa-uso', '23 6 * * *', $$delete from private.use_days where day < current_date - 396$$);
