-- ============================================================
-- Conexão TI — 0002: Suporte e feedback de membros
-- Delta idempotente para bancos criados com a versão anterior de 0001_init.sql.
-- Em banco novo: rode 0001_init.sql (que já contém tudo) e este arquivo é no-op.
-- Pode ser executado mais de uma vez com segurança.
-- ============================================================
begin;

-- 1) Libera o módulo 'support' na permissão granular dos administradores.
-- Remove qualquer check existente sobre a coluna module (nome autogerado varia)
-- e recria com a lista completa de módulos.
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.admin_permissions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%module%'
  loop
    execute format('alter table public.admin_permissions drop constraint %I', c.conname);
  end loop;
end;
$$;

alter table public.admin_permissions
  add constraint admin_permissions_module_check
  check (module in (
    'posts', 'projects', 'courses', 'complementary_courses',
    'library', 'calendar', 'notices', 'team_members',
    'questions', 'channels', 'support'
  ));

-- 2) Tabela de mensagens de suporte/feedback enviadas por membros ativos.
create table if not exists public.support_messages (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  category   text not null default 'suporte'
             check (category in ('suporte', 'feedback', 'sugestao', 'outro')),
  message    text not null,
  status     text not null default 'aberto'
             check (status in ('aberto', 'em_analise', 'respondido', 'arquivado')),
  reply      text,
  replied_by uuid references public.profiles(id) on delete set null,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_messages_message_length
    check (char_length(btrim(message)) between 10 and 2000),
  constraint support_messages_reply_consistency
    check (
      (reply is null and replied_at is null)
      or (reply is not null and replied_at is not null)
    ),
  constraint support_messages_responded_requires_reply
    check (
      status <> 'respondido'
      or (coalesce(length(btrim(reply)), 0) > 0 and replied_at is not null)
    )
);

create index if not exists idx_support_messages_status
  on public.support_messages (status, created_at desc);
create index if not exists idx_support_messages_profile
  on public.support_messages (profile_id, created_at desc);

-- 3) Trigger de proteção: admin padrão responde/alterar status, mas não
-- reescreve a mensagem original nem troca o autor; Super Admin/servidor podem.
create or replace function public.protect_support_message_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') in ('', 'service_role') or public.is_super_admin() then
    return new;
  end if;

  new.id = old.id;
  new.profile_id = old.profile_id;
  new.category = old.category;
  new.message = old.message;
  new.created_at = old.created_at;
  return new;
end;
$$;

revoke all on function public.protect_support_message_fields() from public;

drop trigger if exists set_updated_at_support_messages on public.support_messages;
create trigger set_updated_at_support_messages before update on public.support_messages
  for each row execute function public.set_updated_at();

drop trigger if exists protect_support_message_fields on public.support_messages;
create trigger protect_support_message_fields before update on public.support_messages
  for each row execute function public.protect_support_message_fields();

-- 4) Row Level Security.
alter table public.support_messages enable row level security;

revoke all on table public.support_messages from anon;
grant select, insert, update, delete on table public.support_messages to authenticated;
grant all privileges on table public.support_messages to service_role;

drop policy if exists "support_messages_select_own" on public.support_messages;
create policy "support_messages_select_own" on public.support_messages
  for select to authenticated using (profile_id = auth.uid() and public.is_active_profile());

drop policy if exists "support_messages_insert_own" on public.support_messages;
create policy "support_messages_insert_own" on public.support_messages
  for insert to authenticated with check (
    profile_id = auth.uid()
    and public.is_active_profile()
    and status = 'aberto'
    and reply is null
    and replied_by is null
    and replied_at is null
  );

drop policy if exists "support_messages_admin_read" on public.support_messages;
create policy "support_messages_admin_read" on public.support_messages
  for select to authenticated using (public.has_admin_module_access('support'));

drop policy if exists "support_messages_admin_update" on public.support_messages;
create policy "support_messages_admin_update" on public.support_messages
  for update to authenticated
  using (public.has_admin_permission('support', 'update'))
  with check (public.has_admin_permission('support', 'update'));

drop policy if exists "support_messages_admin_delete" on public.support_messages;
create policy "support_messages_admin_delete" on public.support_messages
  for delete to authenticated using (public.has_admin_permission('support', 'delete'));

drop policy if exists "support_messages_super_admin_manage" on public.support_messages;
create policy "support_messages_super_admin_manage" on public.support_messages
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

commit;
