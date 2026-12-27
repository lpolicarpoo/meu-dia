-- Área master: cadastros, chamados (problemas, melhorias/ouvidoria, pedidos de exclusão, dúvidas) e exclusões.
-- Quem é master fica em private.app_admins (não escreva o e-mail aqui: este repositório é público).
-- A pessoa só vê os próprios chamados; o master vê todos e responde. Nada de tarefas, humor ou sono aparece aqui.

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join private.app_admins a on a.email = lower(u.email)
                 where u.id = (select auth.uid()) and u.email_confirmed_at is not null)
$$;
revoke all on function private.is_admin() from public, anon, authenticated;

create table if not exists private.tickets (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  email text,
  kind text not null check (kind in ('problema','melhoria','excluir','duvida')),
  message text not null check (char_length(message) between 3 and 2000),
  platform text check (platform in ('web','ios','android')),
  status text not null default 'aberto' check (status in ('aberto','respondido','resolvido')),
  reply text check (char_length(reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tickets_user_idx on private.tickets (user_id);
create index if not exists tickets_open_idx on private.tickets (created_at desc) where status <> 'resolvido';
alter table private.tickets enable row level security;

-- quando a conta é excluída, o chamado fica sem dono e o e-mail some junto
create or replace function private.tickets_forget() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.user_id is null and old.user_id is not null then new.email := null; end if;
  return new;
end $$;
drop trigger if exists tickets_forget on private.tickets;
create trigger tickets_forget before update on private.tickets for each row execute function private.tickets_forget();

-- registro de exclusões: só a data, o tempo de conta e o motivo (opcional). Nenhum dado de quem saiu.
create table if not exists private.deletions (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'America/Sao_Paulo')::date,
  account_days int,
  reason text check (char_length(reason) <= 500)
);
alter table private.deletions enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

-- a pessoa abre um chamado (até 10 por dia)
create or replace function public.send_ticket(p_kind text, p_message text, p_platform text default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); r bigint;
begin
  if uid is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  if (select count(*) from private.tickets where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'muitos chamados hoje' using errcode = '54000';
  end if;
  insert into private.tickets (user_id, email, kind, message, platform)
  select uid, lower(u.email), p_kind, btrim(p_message), nullif(p_platform, '') from auth.users u where u.id = uid
  returning id into r;
  return r;
end $$;

create or replace function public.my_tickets() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'message', message, 'status', status,
           'reply', reply, 'replied_at', replied_at, 'created_at', created_at) order by created_at desc), '[]'::jsonb)
  from (select * from private.tickets where user_id = (select auth.uid()) order by created_at desc limit 30) t
$$;

-- excluir a conta, com motivo opcional
drop function if exists public.delete_my_account();
create or replace function public.delete_my_account(p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  insert into private.deletions (account_days, reason)
  select (now()::date - created_at::date), nullif(left(btrim(coalesce(p_reason, '')), 500), '') from auth.users where id = uid;
  delete from auth.users where id = uid;
end $$;

-- master: lista de cadastros (sem conteúdo do app)
create or replace function public.manager_users() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'sem acesso' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(x order by x->>'created_at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'email', u.email,
      'name', u.raw_user_meta_data ->> 'display_name',
      'created_at', u.created_at,
      'last_sign_in', u.last_sign_in_at,
      'confirmed', u.email_confirmed_at is not null,
      'google', exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google'),
      'use_days', (select count(*) from private.use_days d where d.user_id = u.id),
      'last_use', (select max(day) from private.use_days d where d.user_id = u.id),
      'tickets', (select count(*) from private.tickets t where t.user_id = u.id)
    ) x from auth.users u) s);
end $$;

create or replace function public.manager_tickets() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'sem acesso' using errcode = '42501'; end if;
  return jsonb_build_object(
    'tickets', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by t.created_at desc), '[]'::jsonb)
                from (select * from private.tickets order by created_at desc limit 500) t),
    'deletions', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day desc, d.id desc), '[]'::jsonb)
                from (select * from private.deletions order by id desc limit 500) d));
end $$;

create or replace function public.manager_reply(p_id bigint, p_status text, p_reply text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'sem acesso' using errcode = '42501'; end if;
  update private.tickets set
    status = p_status,
    reply = coalesce(nullif(btrim(coalesce(p_reply, '')), ''), reply),
    replied_at = case when nullif(btrim(coalesce(p_reply, '')), '') is not null then now() else replied_at end
  where id = p_id;
  if not found then raise exception 'chamado não encontrado'; end if;
end $$;

revoke all on function public.send_ticket(text, text, text), public.my_tickets(), public.delete_my_account(text),
  public.manager_users(), public.manager_tickets(), public.manager_reply(bigint, text, text) from public, anon;
grant execute on function public.send_ticket(text, text, text), public.my_tickets(), public.delete_my_account(text),
  public.manager_users(), public.manager_tickets(), public.manager_reply(bigint, text, text) to authenticated;

-- chamados resolvidos somem depois de 13 meses; exclusões ficam só como número e motivo
select cron.schedule('meudia-limpa-chamados', '37 6 * * *',
  $$delete from private.tickets where status = 'resolvido' and created_at < now() - interval '396 days'$$);
