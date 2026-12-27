-- ============================================================
-- Conexão TI — Schema do banco (Supabase PostgreSQL)
-- Espelhar este arquivo em: supabase/migrations/0001_init.sql
--
-- Decisões deste schema:
-- • 3 perfis: super_admin, admin (padrão) e user (usuário padrão/aluno).
-- • Permissões dos admins por módulo/ação em admin_permissions (controle do
--   Super Admin); Super Admin tem acesso total.
-- • Auth: Supabase Auth via servidor (@supabase/ssr), sem JWT manual.
-- • Cadastro somente por chave (22 caracteres Base32, hash SHA-256) +
--   confirmação de e-mail; chave de grupo ativa o usuário no trigger de
--   confirmação e chave de admin permanece pendente até aprovação do Super Admin.
-- • Supabase é o banco principal (dados, Auth e Storage de imagens).
-- • Backblaze B2 é exclusivo dos arquivos da biblioteca (bucket privado);
--   download somente para usuário autenticado ativo via URL assinada.
-- • RLS habilitada em todas as tabelas; conteúdo gerenciado por
--   admin_permissions; usuário padrão só cria/edita os próprios projetos
--   (limite de 5), envia perguntas (sem editar/excluir; apenas Super Admin
--   exclui) e baixa biblioteca (somente logado ativo).
-- • Limites: avisos têm TTL obrigatório (padrão 1 mês); posts no máximo 50
--   ativos (para adicionar, excluir/arquivar um antigo); projetos no máximo
--   5 por usuário padrão; perguntas são a exceção (sem limite).
-- • Acesso público x logado: home externa é cópia da home atual (posts,
--   canais sociais e benefícios); cursos, complementares, projetos, biblioteca
--   (vitrine), dúvidas e ADMs continuam públicos. Calendário e avisos são
--   exclusivos de usuários autenticados ativos (biblioteca: download só logado).
-- • Home logada: último aviso no topo, agenda/calendário, projetos da comunidade,
--   atalhos e meus projetos (lista compacta, somente leitura) no final.
-- • Avisos (TTL obrigatório) com leitura individual por usuário em notice_reads
--   (notice_id, profile_id, read_at) para o sino de não lidos do usuário.
-- • Projetos não têm upload de imagem e não têm aprovação: capa derivada de
--   repo_url, link GitHub validado na API e identificador único github_repo_id.
-- • Perfis recebem por padrão o avatar padrão (icon_perfil/perfil_padrão.png
--   → /avatares/generico.png, is_default = true), inclusive admin e
--   super_admin, que podem mantê-lo sem personalizar; podem trocar por 1 dos
--   10 avatares pré-definidos (profile_avatars, 11 linhas); admins podem subir
--   foto real para a página de ADMs (team_members.photo_url).
-- • Normalização: 1FN–3FN. Sem arrays/JSON; listas (currículo, tags) em
--   tabelas filhas; sem colunas derivadas (contadores/status calculados).
-- • Seed sanitizado: dados de main/js/dados/*.js passam por revisão (URLs
--   únicas, slugs válidos, sem arquivos fictícios, datas/typos corrigidos) —
--   ver seção 8. Posts do site começam vazios (embeds do legado não migram).
-- • Nomes em inglês snake_case; UUID como PK; timestamptz em datas/horas.
-- ============================================================

create extension if not exists pgcrypto;

-- ============================================================
-- 1. TABELAS
-- ============================================================

-- 1.1 Grupos / comunidades (ADS, IA, etc.)
create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  slug        text not null unique,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 1.2 Avatares pré-definidos: avatar padrão + 10 opções criadas.
-- O trigger handle_new_user atribui o avatar marcado com is_default
-- (/avatares/generico.png, origem icon_perfil/perfil_padrão.png) ao criar o
-- profile de qualquer um dos 3 perfis; o usuário só troca se quiser
-- (admin/super_admin podem manter o padrão).
create table public.profile_avatars (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  image_url     text not null,
  display_order integer not null default 0,
  is_default    boolean not null default false,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- No máximo um avatar padrão (índice parcial garante unicidade só quando true).
create unique index profile_avatars_single_default_idx
  on public.profile_avatars (is_default)
  where is_default;

-- 1.3 Perfis (1:1 com auth.users)
-- user = usuário padrão (aluno); admin = admin padrão; super_admin = total.
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null,
  avatar_id    uuid references public.profile_avatars(id) on delete set null,
  profile_type text not null default 'user'
               check (profile_type in ('super_admin', 'admin', 'user')),
  group_id     uuid references public.groups(id) on delete set null,
  status       text not null default 'pendente'
               check (status in ('pendente', 'ativo', 'inativo')),
  approved_by  uuid references public.profiles(id) on delete set null,
  approved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- Apenas usuário padrão pode ter grupo; admin/super_admin não pertencem a grupo.
  constraint profiles_staff_without_group
    check (profile_type = 'user' or group_id is null)
);

-- 1.3.1 Permissões dos admins padrão por módulo/ação (controladas só pelo Super Admin)
-- Super Admin não precisa de linhas aqui: has_admin_permission() já retorna true.
create table public.admin_permissions (
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  module      text not null
              check (module in (
                'posts', 'projects', 'courses', 'complementary_courses',
                'library', 'calendar', 'notices', 'team_members',
                'questions', 'channels', 'support'
              )),
  can_create  boolean not null default false,
  can_update  boolean not null default false,
  can_delete  boolean not null default false,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (profile_id, module)
);

-- 1.3 Equipe exibida publicamente (página de ADMs)
-- 8 fotos legadas sobem para o Storage (public-assets/team/) e viram photo_url;
-- os 2 membros sem foto usam initials estilizadas (sem fallback/crédito unavatar.io).
create table public.team_members (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  role_title    text not null,
  bio           text,
  initials      text,
  photo_url     text,
  github_url    text,
  linkedin_url  text,
  instagram_url text,
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 1.3.1 Tags da equipe (1FN: sem array; N:N com atributo textual)
create table public.team_member_tags (
  team_member_id uuid not null references public.team_members(id) on delete cascade,
  tag            text not null,
  primary key (team_member_id, tag)
);

-- 1.4 Chaves de acesso (geradas apenas por Super Admin)
-- Código de 22 caracteres (Base32 sem ambíguos, ~110 bits), normalizado no
-- servidor antes do hash. O texto puro NUNCA é salvo: guarda-se SHA-256 +
-- prefixo visual (4 primeiros caracteres). Usos são derivados de
-- access_key_redemptions (sem contador redundante);
-- revogada = revoked_at preenchido (sem flag is_active redundante).
create table public.access_keys (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text not null unique,
  code_prefix text not null,
  -- group_id NOT NULL = chave de grupo; group_id NULL = chave de admin.
  group_id    uuid references public.groups(id) on delete restrict,
  max_uses    integer check (max_uses is null or max_uses > 0),
  -- Toda chave expira (padrão 7 dias; chave de admin usa 48h no servidor).
  expires_at  timestamptz not null default (now() + interval '7 days'),
  created_by  uuid references public.profiles(id) on delete set null,
  revoked_by  uuid references public.profiles(id) on delete set null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint access_keys_revocation_check check (
    (revoked_at is null and revoked_by is null) or revoked_at is not null
  ),
  constraint access_keys_expiry_check check (expires_at > created_at)
);

-- 1.5 Auditoria de uso das chaves (quem usou cada chave e quando)
create table public.access_key_redemptions (
  access_key_id uuid not null references public.access_keys(id) on delete cascade,
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  redeemed_at   timestamptz not null default now(),
  primary key (access_key_id, profile_id)
);

-- 1.5.1 Auditoria de ações privilegiadas (aprovações, permissões, chaves, moderação)
create table public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references public.profiles(id) on delete set null,
  action     text not null,
  entity     text not null,
  entity_id  uuid,
  created_at timestamptz not null default now()
);

create table public.audit_log_changes (
  audit_log_id uuid not null references public.audit_logs(id) on delete cascade,
  field        text not null,
  old_value    text,
  new_value    text,
  primary key (audit_log_id, field)
);

-- 1.6 Posts (blog/notícias)
-- published_at NULL = rascunho; preenchido = publicado (elimina flag redundante).
-- deleted_at = soft delete (libera espaço no limite de 50 posts ativos).
create table public.posts (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  slug           text not null unique,
  excerpt        text,
  content        text not null,
  cover_image_url text,
  author_id      uuid references public.profiles(id) on delete set null,
  published_at   timestamptz,
  deleted_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 1.6.1 Canais oficiais exibidos na home (editáveis por admins com permissão)
-- icon = classe do pacote bootstrap-icons (ex.: 'bi-instagram').
-- badge é a tagline visível do card; os campos legados `followers` (tagline)
-- e `colorClass` não são migrados (a cor é derivada do ícone/URL no front).
-- url aceita link externo https:// ou caminho interno (ex.: '/biblioteca').
create table public.social_channels (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  handle        text,
  url           text not null,
  icon          text,
  badge         text,
  description   text,
  cta           text,
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint social_channels_url_check check (
    url ~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$'
  )
);

-- 1.7 Projetos da comunidade
-- Sem upload de imagem: a capa é derivada de repo_url (GitHub Open Graph).
-- Sem fila de aprovação: o servidor valida o link na API do GitHub e grava o
-- identificador único do repositório (github_repo_id). Só links canônicos de
-- repositório GitHub são aceitos pelo banco (check) e pela API (404/privado
-- é rejeitado). soft delete via deleted_at; usuário padrão limitado a 5 ativos.
create table public.projects (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  slug           text not null unique,
  description    text,
  repo_url       text not null,
  github_repo_id bigint not null unique check (github_repo_id > 0),
  status         text not null default 'em_andamento'
                 check (status in ('em_andamento', 'concluido', 'arquivado')),
  author_id      uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint projects_repo_url_github_check check (
    repo_url ~ '^https://github\.com/[A-Za-z0-9]([A-Za-z0-9-]{0,37}[A-Za-z0-9])?/[A-Za-z0-9._-]+$'
  )
);

-- 1.8 Cursos (guia de graduação)
-- Duração ("2,5 anos", "4 anos") é derivada de semesters na apresentação.
create table public.courses (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  name           text not null,
  degree_type    text not null check (degree_type in ('tecnologo', 'bacharelado')),
  semesters      integer not null check (semesters > 0),
  area           text not null check (area in ('dev', 'dados', 'infra', 'seguranca', 'gestao')),
  icon           text,
  summary        text,
  objective      text,
  example_project text,
  work_areas     text,
  strengths      text,
  display_order  integer not null default 0,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 1.8.1 Grade curricular (1FN: lista ordenada em tabela filha)
create table public.course_curriculum_items (
  course_id uuid not null references public.courses(id) on delete cascade,
  position  integer not null check (position > 0),
  name      text not null,
  primary key (course_id, position)
);

-- 1.9 Cursos complementares (curadoria de cursos livres)
-- url única: evita duplicar o mesmo curso/recurso (as 60 URLs do legado são únicas).
create table public.complementary_courses (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  platform       text not null,
  category       text not null
                 check (category in ('programacao', 'dados', 'infra', 'seguranca', 'gestao', 'ingles', 'design')),
  description    text not null,
  level          text,
  duration_label text,
  access_type    text not null check (access_type in ('gratuito', 'freemium', 'pago')),
  language       text,
  url            text not null unique,
  is_active      boolean not null default true,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 1.9.1 Tags dos cursos complementares (1FN: sem array)
create table public.complementary_course_tags (
  complementary_course_id uuid not null references public.complementary_courses(id) on delete cascade,
  tag                     text not null,
  primary key (complementary_course_id, tag)
);

-- 1.10 Biblioteca: itens (matérias/pastas) — metadados no Supabase
-- Seed usa slugs sanitizados (ex.: 'programacao', 'matematica') e NÃO cria
-- library_files fictícios a partir das listas de placeholder do legado;
-- arquivos entram somente após upload real ao B2 (seção 8).
create table public.library_items (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  slug        text not null unique,
  description text,
  display_order integer not null default 0,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 1.11 Biblioteca: arquivos — binários no Backblaze B2 (bucket privado)
-- Download é feito por URL assinada de curta duração gerada no servidor.
create table public.library_files (
  id              uuid primary key default gen_random_uuid(),
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  title           text not null,
  original_name   text not null,
  b2_file_id      text not null unique,
  b2_object_key   text not null unique,
  mime_type       text,
  size_bytes      bigint check (size_bytes is null or size_bytes >= 0),
  display_order   integer not null default 0,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 1.12 Calendário acadêmico (provas, trabalhos, eventos, atividades, matérias)
-- Visível somente em /inicio/calendario (RLS: authenticated + is_active_profile).
-- 6 tipos globais; prazos locais no browser usam o mesmo mapa de tipos no front
-- (4 valores antigos de localStorage continuam válidos).
-- start_time NULL = dia inteiro (horas "00:00" do legado viram NULL no seed).
create table public.calendar_events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  event_type  text not null default 'outro'
              check (event_type in ('prova', 'trabalho', 'evento', 'atividade', 'materia', 'outro')),
  event_date  date not null,
  start_time  time, -- NULL = dia inteiro
  subject     text, -- disciplina
  location    text,
  description text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 1.13 Avisos com expiração automática (TTL obrigatório, padrão 1 mês)
-- Visíveis apenas para usuários autenticados ativos; o último aviso aparece no
-- topo de /inicio e todos na central /inicio/avisos (sino de não lidos).
create table public.notices (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  content    text not null,
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '1 month'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notices_expiry_check check (expires_at > created_at)
);

-- 1.13.1 Leitura de avisos por usuário (quando cada profile viu cada aviso)
-- O "visto" é por usuário: em vez de uma coluna única em notices (que não
-- diz quem leu), read_at fica normalizado nesta tabela filha N:N.
-- Primeira leitura é imutável; expiração/exclusão do aviso remove via cascade.
create table public.notice_reads (
  notice_id  uuid not null references public.notices(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_at    timestamptz not null default now(),
  primary key (notice_id, profile_id)
);

-- 1.13.2 Categorias de perguntas (tabela própria em vez de texto livre)
create table public.question_categories (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  label         text not null unique,
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 1.14 Perguntas públicas / FAQ
-- visibility: public (todos; exige resposta), admins (admin+super_admin),
-- super_admin (apenas Super Admin — duplicadas/inadequadas).
-- Usuário envia e NÃO pode editar/excluir depois; só Super Admin exclui.
create table public.questions (
  id           uuid primary key default gen_random_uuid(),
  question     text not null,
  answer       text,
  category_id  uuid not null references public.question_categories(id) on delete restrict,
  author_id    uuid references public.profiles(id) on delete set null,
  author_label text, -- apenas seeds/legado sem conta (quando author_id é NULL)
  visibility   text not null default 'admins'
               check (visibility in ('public', 'admins', 'super_admin')),
  answered_by  uuid references public.profiles(id) on delete set null,
  answered_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint questions_public_requires_answer
    check (visibility <> 'public' or coalesce(length(btrim(answer)), 0) > 0),
  -- Sem duplicação: com author_id preenchido, o nome vem de profiles via join.
  constraint questions_author_label_check
    check (author_id is null or author_label is null),
  constraint questions_answer_consistency
    check (
      answer is not null
      or (answered_by is null and answered_at is null)
    )
);

-- 1.15 Suporte e feedback enviados por membros ativos (página /contato).
-- O membro envia e acompanha as próprias solicitações; a administração com o
-- módulo 'support' lê, responde, altera o status e pode excluir.
create table public.support_messages (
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

-- ============================================================
-- 2. ÍNDICES (únicos já criam índice; só o necessário além disso)
-- ============================================================

create index idx_profiles_group_id on public.profiles (group_id);
create index idx_profiles_status on public.profiles (status);
create index idx_admin_permissions_module on public.admin_permissions (module);
create index idx_team_members_order on public.team_members (display_order) where is_active;
create index idx_access_keys_group_id on public.access_keys (group_id) where group_id is not null;
create index idx_access_keys_active on public.access_keys (expires_at) where revoked_at is null;
create index idx_access_key_redemptions_profile on public.access_key_redemptions (profile_id);
create index idx_posts_published on public.posts (published_at desc) where published_at is not null and deleted_at is null;
create index idx_posts_author on public.posts (author_id);
create index idx_projects_status on public.projects (status);
create index idx_projects_author on public.projects (author_id) where deleted_at is null;
create index idx_courses_area on public.courses (area);
create index idx_complementary_courses_category on public.complementary_courses (category) where is_active;
create index idx_library_files_item on public.library_files (library_item_id, display_order);
create index idx_calendar_events_date on public.calendar_events (event_date);
create index idx_calendar_events_created_by on public.calendar_events (created_by);
create index idx_notices_expires_at on public.notices (expires_at);
create index idx_notices_created_at on public.notices (created_at desc);
create index idx_notice_reads_profile on public.notice_reads (profile_id, read_at desc);
create index idx_questions_visibility on public.questions (visibility, created_at desc);
create index idx_questions_author on public.questions (author_id);
create index idx_questions_category on public.questions (category_id);
create index idx_question_categories_order on public.question_categories (display_order) where is_active;
create index idx_support_messages_status on public.support_messages (status, created_at desc);
create index idx_support_messages_profile on public.support_messages (profile_id, created_at desc);
create index idx_social_channels_order on public.social_channels (display_order) where is_active;
create index idx_audit_logs_created_at on public.audit_logs (created_at desc);
-- Filtros da tela /admin/auditoria (Super Admin): ator, entidade/id e ação.
create index idx_audit_logs_actor on public.audit_logs (actor_id, created_at desc) where actor_id is not null;
create index idx_audit_logs_entity on public.audit_logs (entity, entity_id, created_at desc);
create index idx_audit_logs_action on public.audit_logs (action, created_at desc);

-- ============================================================
-- 3. FUNÇÕES E TRIGGERS
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Verifica se o usuário autenticado é admin ativo (admin ou super_admin).
-- SECURITY DEFINER evita recursão de RLS ao consultar profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'ativo'
      and p.profile_type in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'ativo'
      and p.profile_type = 'super_admin'
  );
$$;

create or replace function public.is_active_profile()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'ativo'
  );
$$;

-- Permissão granular do admin padrão: super_admin sempre pode; admin precisa
-- de linha em admin_permissions com a ação correspondente.
create or replace function public.has_admin_permission(p_module text, p_action text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_super_admin() or exists (
    select 1
    from public.admin_permissions ap
    join public.profiles p on p.id = ap.profile_id
    where ap.profile_id = auth.uid()
      and p.status = 'ativo'
      and p.profile_type = 'admin'
      and ap.module = p_module
      and case p_action
        when 'create' then ap.can_create
        when 'update' then ap.can_update
        when 'delete' then ap.can_delete
        else false
      end
  );
$$;

-- Acesso de leitura ao módulo no painel (qualquer ação liberada) ou super_admin.
create or replace function public.has_admin_module_access(p_module text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_super_admin() or exists (
    select 1
    from public.admin_permissions ap
    join public.profiles p on p.id = ap.profile_id
    where ap.profile_id = auth.uid()
      and p.status = 'ativo'
      and p.profile_type = 'admin'
      and ap.module = p_module
      and (ap.can_create or ap.can_update or ap.can_delete)
  );
$$;

-- Impede que o próprio usuário altere campos privilegiados do profile
-- (tipo, status, grupo, aprovação). Super Admin e service_role podem.
create or replace function public.protect_profile_privileges()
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
  new.profile_type = old.profile_type;
  new.status = old.status;
  new.group_id = old.group_id;
  new.approved_by = old.approved_by;
  new.approved_at = old.approved_at;
  new.created_at = old.created_at;
  return new;
end;
$$;

-- Campos de autoria/identidade de projetos são imutáveis para quem não é
-- Super Admin/servidor: usuário edita só o próprio projeto e não o transfere.
create or replace function public.protect_project_fields()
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
  new.author_id = old.author_id;
  new.created_at = old.created_at;
  return new;
end;
$$;

-- Admin padrão responde/publica perguntas, mas não reescreve a pergunta nem
-- troca o autor; Super Admin e servidor podem tudo.
create or replace function public.protect_question_fields()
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
  new.question = old.question;
  new.author_id = old.author_id;
  new.author_label = old.author_label;
  new.created_at = old.created_at;
  return new;
end;
$$;

-- Admin padrão responde e altera o status, mas não reescreve a mensagem de
-- suporte/feedback nem troca o autor; Super Admin e servidor podem tudo.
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

-- Limite global de 50 posts ativos (não deletados). Para criar outro,
-- o admin deve soft-deletar um antigo (deleted_at preenchido).
create or replace function public.enforce_posts_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if tg_op = 'UPDATE' and (old.deleted_at is null or new.deleted_at is not null) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('enforce_posts_limit', 0));

  if tg_op = 'INSERT' then
    select count(*) into v_count from public.posts where deleted_at is null;
  else
    select count(*) into v_count from public.posts where deleted_at is null and id <> new.id;
  end if;

  if v_count >= 50 then
    raise exception 'posts_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Limite de 5 projetos ativos por usuário padrão (admins/super_admins não
-- entram no limite). Soft-deletar um antigo libera espaço para um novo.
create or replace function public.enforce_project_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type  text;
  v_count integer;
begin
  if new.author_id is null then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.deleted_at is not null then
      return new;
    end if;
    if old.deleted_at is null and old.author_id = new.author_id then
      return new;
    end if;
  end if;

  select profile_type into v_type from public.profiles where id = new.author_id;
  if v_type is distinct from 'user' then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('enforce_project_limit:' || new.author_id::text, 0)
  );

  if tg_op = 'INSERT' then
    select count(*) into v_count
    from public.projects
    where author_id = new.author_id and deleted_at is null;
  else
    select count(*) into v_count
    from public.projects
    where author_id = new.author_id and deleted_at is null and id <> new.id;
  end if;

  if v_count >= 5 then
    raise exception 'project_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Cria o profile automaticamente quando um usuário nasce no Auth.
-- Novos usuários entram como 'user' + 'pendente' e já recebem o avatar
-- padrão (is_default = true; inclusive o Super Admin criado no Dashboard);
-- no cadastro (Admin API generateLink + service_role), consume_access_key
-- ajusta profile_type/group_id. O e-mail só é confirmado depois em
-- /auth/confirm (verifyOtp), quando então o trigger abaixo ativa o usuário.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_id, profile_type, status)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    (select pa.id from public.profile_avatars pa where pa.is_default limit 1),
    'user',
    case when new.email_confirmed_at is not null then 'ativo' else 'pendente' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Ao confirmar o e-mail, usuário padrão vinculado a um grupo vira 'ativo'.
-- Admin permanece 'pendente' até aprovação do Super Admin no painel.
create or replace function public.handle_user_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles
    set status = 'ativo'
    where id = new.id
      and status = 'pendente'
      and profile_type = 'user'
      and group_id is not null;
  end if;
  return new;
end;
$$;

-- Consome uma chave de forma atômica (lock na linha), registra a redenção e
-- aplica o tipo/grupo ao profile pendente criado no cadastro via Admin API:
--   group_id NOT NULL → profile_type = 'user' + group_id;
--   group_id NULL     → profile_type = 'admin' (segue pendente até aprovação).
-- O chamador (servidor) já normalizou o código de 22 chars e passou o SHA-256.
-- Chamada apenas pelo servidor com service_role. Lança erro se inválida,
-- expirada, revogada, esgotada ou se o profile não for elegível.
create or replace function public.consume_access_key(p_code_hash text, p_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key          public.access_keys%rowtype;
  v_used         integer;
  v_profile_type text;
begin
  select *
  into v_key
  from public.access_keys k
  where k.code_hash = p_code_hash
    and k.revoked_at is null
    and k.expires_at > now()
  for update;

  if not found then
    raise exception 'invalid_or_exhausted_access_key' using errcode = 'P0001';
  end if;

  if v_key.max_uses is not null then
    select count(*)
    into v_used
    from public.access_key_redemptions r
    where r.access_key_id = v_key.id;

    if v_used >= v_key.max_uses then
      raise exception 'invalid_or_exhausted_access_key' using errcode = 'P0001';
    end if;
  end if;

  select p.profile_type
  into v_profile_type
  from public.profiles p
  where p.id = p_profile_id
  for update;

  if not found or v_profile_type <> 'user' then
    raise exception 'profile_not_eligible' using errcode = 'P0001';
  end if;

  insert into public.access_key_redemptions (access_key_id, profile_id)
  values (v_key.id, p_profile_id);

  if v_key.group_id is not null then
    update public.profiles
    set group_id = v_key.group_id
    where id = p_profile_id;
  else
    update public.profiles
    set profile_type = 'admin', group_id = null, status = 'pendente'
    where id = p_profile_id;
  end if;

  return v_key.id;
end;
$$;

-- Triggers de updated_at
create trigger set_updated_at_groups before update on public.groups
  for each row execute function public.set_updated_at();
create trigger set_updated_at_profile_avatars before update on public.profile_avatars
  for each row execute function public.set_updated_at();
create trigger set_updated_at_profiles before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at_admin_permissions before update on public.admin_permissions
  for each row execute function public.set_updated_at();
create trigger set_updated_at_team_members before update on public.team_members
  for each row execute function public.set_updated_at();
create trigger set_updated_at_access_keys before update on public.access_keys
  for each row execute function public.set_updated_at();
create trigger set_updated_at_posts before update on public.posts
  for each row execute function public.set_updated_at();
create trigger set_updated_at_social_channels before update on public.social_channels
  for each row execute function public.set_updated_at();
create trigger set_updated_at_projects before update on public.projects
  for each row execute function public.set_updated_at();
create trigger set_updated_at_courses before update on public.courses
  for each row execute function public.set_updated_at();
create trigger set_updated_at_complementary_courses before update on public.complementary_courses
  for each row execute function public.set_updated_at();
create trigger set_updated_at_library_items before update on public.library_items
  for each row execute function public.set_updated_at();
create trigger set_updated_at_library_files before update on public.library_files
  for each row execute function public.set_updated_at();
create trigger set_updated_at_calendar_events before update on public.calendar_events
  for each row execute function public.set_updated_at();
create trigger set_updated_at_notices before update on public.notices
  for each row execute function public.set_updated_at();
create trigger set_updated_at_question_categories before update on public.question_categories
  for each row execute function public.set_updated_at();
create trigger set_updated_at_questions before update on public.questions
  for each row execute function public.set_updated_at();
create trigger set_updated_at_support_messages before update on public.support_messages
  for each row execute function public.set_updated_at();

-- Triggers de proteção, integridade e limites
create trigger protect_profiles_privileges before update on public.profiles
  for each row execute function public.protect_profile_privileges();
create trigger limit_posts before insert or update on public.posts
  for each row execute function public.enforce_posts_limit();
create trigger protect_projects_fields before update on public.projects
  for each row execute function public.protect_project_fields();
create trigger limit_projects before insert or update on public.projects
  for each row execute function public.enforce_project_limit();
create trigger protect_questions_fields before update on public.questions
  for each row execute function public.protect_question_fields();
create trigger protect_support_message_fields before update on public.support_messages
  for each row execute function public.protect_support_message_fields();

-- Triggers em auth.users (padrão Supabase)
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_email_confirmed();

-- Permissões de execução das funções usadas em RLS/rotas
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to anon, authenticated, service_role;
revoke all on function public.is_active_profile() from public;
grant execute on function public.is_active_profile() to anon, authenticated, service_role;
revoke all on function public.has_admin_permission(text, text) from public;
grant execute on function public.has_admin_permission(text, text) to authenticated, service_role;
revoke all on function public.has_admin_module_access(text) from public;
grant execute on function public.has_admin_module_access(text) to authenticated, service_role;

-- Funções de trigger não são expostas como RPC pública
revoke all on function public.set_updated_at() from public;
revoke all on function public.protect_profile_privileges() from public;
revoke all on function public.protect_project_fields() from public;
revoke all on function public.protect_question_fields() from public;
revoke all on function public.protect_support_message_fields() from public;
revoke all on function public.enforce_posts_limit() from public;
revoke all on function public.enforce_project_limit() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_user_email_confirmed() from public;

-- Consumo de chave: somente servidor (service_role)
revoke all on function public.consume_access_key(text, uuid) from public;
revoke all on function public.consume_access_key(text, uuid) from anon, authenticated;
grant execute on function public.consume_access_key(text, uuid) to service_role;

-- ============================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.groups enable row level security;
alter table public.profile_avatars enable row level security;
alter table public.profiles enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.team_members enable row level security;
alter table public.team_member_tags enable row level security;
alter table public.access_keys enable row level security;
alter table public.access_key_redemptions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.audit_log_changes enable row level security;
alter table public.posts enable row level security;
alter table public.social_channels enable row level security;
alter table public.projects enable row level security;
alter table public.courses enable row level security;
alter table public.course_curriculum_items enable row level security;
alter table public.complementary_courses enable row level security;
alter table public.complementary_course_tags enable row level security;
alter table public.library_items enable row level security;
alter table public.library_files enable row level security;
alter table public.calendar_events enable row level security;
alter table public.notices enable row level security;
alter table public.notice_reads enable row level security;
alter table public.question_categories enable row level security;
alter table public.questions enable row level security;
alter table public.support_messages enable row level security;

-- 4.1 Grupos: leitura pública; criação/gestão exclusiva do Super Admin
create policy "groups_public_read" on public.groups
  for select to anon, authenticated using (true);
create policy "groups_super_admin_manage" on public.groups
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.2 Avatares pré-definidos: leitura pública dos ativos; Super Admin gerencia
create policy "profile_avatars_public_read" on public.profile_avatars
  for select to anon, authenticated using (is_active);
create policy "profile_avatars_super_admin_manage" on public.profile_avatars
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.3 Perfis: usuário vê/edita o próprio (campos não privilegiados via trigger);
-- admin vê todos para gestão de conteúdo; só Super Admin altera tipo/status/grupo.
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_super_admin_manage" on public.profiles
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.3.1 Permissões de admin: admin lê as próprias; só Super Admin altera
create policy "admin_permissions_select_own_or_super" on public.admin_permissions
  for select to authenticated using (profile_id = auth.uid() or public.is_super_admin());
create policy "admin_permissions_super_admin_manage" on public.admin_permissions
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.4 Equipe: leitura pública dos ativos; admin só com permissão do módulo
create policy "team_members_public_read" on public.team_members
  for select to anon, authenticated using (is_active);
create policy "team_members_admin_read" on public.team_members
  for select to authenticated using (public.has_admin_module_access('team_members'));
create policy "team_members_admin_insert" on public.team_members
  for insert to authenticated with check (public.has_admin_permission('team_members', 'create'));
create policy "team_members_admin_update" on public.team_members
  for update to authenticated
  using (public.has_admin_permission('team_members', 'update'))
  with check (public.has_admin_permission('team_members', 'update'));
create policy "team_members_admin_delete" on public.team_members
  for delete to authenticated using (public.has_admin_permission('team_members', 'delete'));
create policy "team_member_tags_public_read" on public.team_member_tags
  for select to anon, authenticated using (
    exists (
      select 1 from public.team_members tm
      where tm.id = team_member_id and tm.is_active
    )
  );
create policy "team_member_tags_admin_read" on public.team_member_tags
  for select to authenticated using (public.has_admin_module_access('team_members'));
create policy "team_member_tags_admin_insert" on public.team_member_tags
  for insert to authenticated with check (public.has_admin_permission('team_members', 'create'));
create policy "team_member_tags_admin_update" on public.team_member_tags
  for update to authenticated
  using (public.has_admin_permission('team_members', 'update'))
  with check (public.has_admin_permission('team_members', 'update'));
create policy "team_member_tags_admin_delete" on public.team_member_tags
  for delete to authenticated using (public.has_admin_permission('team_members', 'delete'));

-- 4.5 Chaves e auditoria: somente super_admin enxerga/gerencia; consumo via RPC
create policy "access_keys_super_admin_manage" on public.access_keys
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "access_key_redemptions_super_admin_read" on public.access_key_redemptions
  for select to authenticated using (public.is_super_admin());
create policy "audit_logs_super_admin_read" on public.audit_logs
  for select to authenticated using (public.is_super_admin());
create policy "audit_log_changes_super_admin_read" on public.audit_log_changes
  for select to authenticated using (public.is_super_admin());

-- 4.6 Posts: público lê publicados não deletados; admin com módulo posts
create policy "posts_public_read" on public.posts
  for select to anon, authenticated using (published_at is not null and deleted_at is null);
create policy "posts_admin_read" on public.posts
  for select to authenticated using (public.has_admin_module_access('posts'));
create policy "posts_admin_insert" on public.posts
  for insert to authenticated with check (
    public.has_admin_permission('posts', 'create') and author_id = auth.uid()
  );
create policy "posts_admin_update" on public.posts
  for update to authenticated
  using (public.has_admin_permission('posts', 'update'))
  with check (public.has_admin_permission('posts', 'update'));
-- Sem policy de DELETE: exclusão é lógica (deleted_at) via Server Action com
-- service_role, após validar has_admin_permission('posts', 'delete').

-- 4.6.1 Canais sociais da home: leitura pública dos ativos; módulo channels
create policy "social_channels_public_read" on public.social_channels
  for select to anon, authenticated using (is_active);
create policy "social_channels_admin_read" on public.social_channels
  for select to authenticated using (public.has_admin_module_access('channels'));
create policy "social_channels_admin_insert" on public.social_channels
  for insert to authenticated with check (public.has_admin_permission('channels', 'create'));
create policy "social_channels_admin_update" on public.social_channels
  for update to authenticated
  using (public.has_admin_permission('channels', 'update'))
  with check (public.has_admin_permission('channels', 'update'));
create policy "social_channels_admin_delete" on public.social_channels
  for delete to authenticated using (public.has_admin_permission('channels', 'delete'));

-- 4.7 Projetos: público vê não deletados/não arquivados; dono cria/edita/soft-deleta
-- os próprios (limite de 5 via trigger); admin só com permissão do módulo.
create policy "projects_public_read" on public.projects
  for select to anon, authenticated using (deleted_at is null and status <> 'arquivado');
create policy "projects_owner_read" on public.projects
  for select to authenticated using (author_id = auth.uid() and deleted_at is null);
create policy "projects_admin_read" on public.projects
  for select to authenticated using (public.has_admin_module_access('projects'));
create policy "projects_user_insert" on public.projects
  for insert to authenticated with check (
    deleted_at is null
    and author_id = auth.uid()
    and public.is_active_profile()
  );
create policy "projects_user_update_own" on public.projects
  for update to authenticated
  using (author_id = auth.uid() and deleted_at is null and public.is_active_profile())
  with check (author_id = auth.uid() and public.is_active_profile());
create policy "projects_admin_insert" on public.projects
  for insert to authenticated with check (
    public.has_admin_permission('projects', 'create') and author_id = auth.uid()
  );
create policy "projects_admin_update" on public.projects
  for update to authenticated
  using (public.has_admin_permission('projects', 'update'))
  with check (public.has_admin_permission('projects', 'update'));
-- Sem policy de DELETE: exclusão é lógica (deleted_at) via Server Action com
-- service_role, após validar has_admin_permission('projects', 'delete') ou autoria.

-- 4.8 Cursos: leitura pública; escrita somente com permissão do módulo courses
create policy "courses_public_read" on public.courses
  for select to anon, authenticated using (true);
create policy "courses_admin_insert" on public.courses
  for insert to authenticated with check (public.has_admin_permission('courses', 'create'));
create policy "courses_admin_update" on public.courses
  for update to authenticated
  using (public.has_admin_permission('courses', 'update'))
  with check (public.has_admin_permission('courses', 'update'));
create policy "courses_admin_delete" on public.courses
  for delete to authenticated using (public.has_admin_permission('courses', 'delete'));
create policy "course_curriculum_items_public_read" on public.course_curriculum_items
  for select to anon, authenticated using (true);
create policy "course_curriculum_items_admin_insert" on public.course_curriculum_items
  for insert to authenticated with check (public.has_admin_permission('courses', 'create'));
create policy "course_curriculum_items_admin_update" on public.course_curriculum_items
  for update to authenticated
  using (public.has_admin_permission('courses', 'update'))
  with check (public.has_admin_permission('courses', 'update'));
create policy "course_curriculum_items_admin_delete" on public.course_curriculum_items
  for delete to authenticated using (public.has_admin_permission('courses', 'delete'));

-- 4.9 Cursos complementares: público vê ativos; escrita módulo complementary_courses
create policy "complementary_courses_public_read" on public.complementary_courses
  for select to anon, authenticated using (is_active);
create policy "complementary_courses_admin_read" on public.complementary_courses
  for select to authenticated using (public.has_admin_module_access('complementary_courses'));
create policy "complementary_courses_admin_insert" on public.complementary_courses
  for insert to authenticated with check (public.has_admin_permission('complementary_courses', 'create'));
create policy "complementary_courses_admin_update" on public.complementary_courses
  for update to authenticated
  using (public.has_admin_permission('complementary_courses', 'update'))
  with check (public.has_admin_permission('complementary_courses', 'update'));
create policy "complementary_courses_admin_delete" on public.complementary_courses
  for delete to authenticated using (public.has_admin_permission('complementary_courses', 'delete'));
create policy "complementary_course_tags_public_read" on public.complementary_course_tags
  for select to anon, authenticated using (
    exists (
      select 1 from public.complementary_courses c
      where c.id = complementary_course_id and c.is_active
    )
  );
create policy "complementary_course_tags_admin_read" on public.complementary_course_tags
  for select to authenticated using (public.has_admin_module_access('complementary_courses'));
create policy "complementary_course_tags_admin_insert" on public.complementary_course_tags
  for insert to authenticated with check (public.has_admin_permission('complementary_courses', 'create'));
create policy "complementary_course_tags_admin_update" on public.complementary_course_tags
  for update to authenticated
  using (public.has_admin_permission('complementary_courses', 'update'))
  with check (public.has_admin_permission('complementary_courses', 'update'));
create policy "complementary_course_tags_admin_delete" on public.complementary_course_tags
  for delete to authenticated using (public.has_admin_permission('complementary_courses', 'delete'));

-- 4.10 Biblioteca: itens públicos; metadados de arquivos só para logado ativo;
-- escrita somente com permissão do módulo library.
create policy "library_items_public_read" on public.library_items
  for select to anon, authenticated using (true);
create policy "library_items_admin_insert" on public.library_items
  for insert to authenticated with check (public.has_admin_permission('library', 'create'));
create policy "library_items_admin_update" on public.library_items
  for update to authenticated
  using (public.has_admin_permission('library', 'update'))
  with check (public.has_admin_permission('library', 'update'));
create policy "library_items_admin_delete" on public.library_items
  for delete to authenticated using (public.has_admin_permission('library', 'delete'));
create policy "library_files_active_user_read" on public.library_files
  for select to authenticated using (public.is_active_profile());
create policy "library_files_admin_read" on public.library_files
  for select to authenticated using (public.has_admin_module_access('library'));
create policy "library_files_admin_insert" on public.library_files
  for insert to authenticated with check (public.has_admin_permission('library', 'create'));
create policy "library_files_admin_update" on public.library_files
  for update to authenticated
  using (public.has_admin_permission('library', 'update'))
  with check (public.has_admin_permission('library', 'update'));
create policy "library_files_admin_delete" on public.library_files
  for delete to authenticated using (public.has_admin_permission('library', 'delete'));

-- 4.11 Calendário: somente usuário autenticado ativo lê (página /inicio/calendario);
-- anon não acessa eventos globais; escrita módulo calendar (prazos locais no browser).
create policy "calendar_events_authenticated_read" on public.calendar_events
  for select to authenticated using (public.is_active_profile());
create policy "calendar_events_admin_insert" on public.calendar_events
  for insert to authenticated with check (public.has_admin_permission('calendar', 'create'));
create policy "calendar_events_admin_update" on public.calendar_events
  for update to authenticated
  using (public.has_admin_permission('calendar', 'update'))
  with check (public.has_admin_permission('calendar', 'update'));
create policy "calendar_events_admin_delete" on public.calendar_events
  for delete to authenticated using (public.has_admin_permission('calendar', 'delete'));

-- 4.12 Avisos: somente usuário autenticado ativo vê os não expirados;
-- admin com módulo notices vê todos (inclusive expirados) para gestão.
create policy "notices_authenticated_read" on public.notices
  for select to authenticated using (public.is_active_profile() and expires_at > now());
create policy "notices_admin_read" on public.notices
  for select to authenticated using (public.has_admin_module_access('notices'));
create policy "notices_admin_insert" on public.notices
  for insert to authenticated with check (public.has_admin_permission('notices', 'create'));
create policy "notices_admin_update" on public.notices
  for update to authenticated
  using (public.has_admin_permission('notices', 'update'))
  with check (public.has_admin_permission('notices', 'update'));
create policy "notices_admin_delete" on public.notices
  for delete to authenticated using (public.has_admin_permission('notices', 'delete'));

-- 4.12.1 Leitura de avisos: cada usuário ativo lê/registra apenas a própria
-- leitura (read_at); sem update/delete (marcar como lido é definitivo).
create policy "notice_reads_select_own" on public.notice_reads
  for select to authenticated using (profile_id = auth.uid() and public.is_active_profile());
create policy "notice_reads_insert_own" on public.notice_reads
  for insert to authenticated with check (profile_id = auth.uid() and public.is_active_profile());

-- 4.13 Categorias de perguntas: leitura pública dos ativos; gestão módulo questions
create policy "question_categories_public_read" on public.question_categories
  for select to anon, authenticated using (is_active);
create policy "question_categories_admin_read" on public.question_categories
  for select to authenticated using (public.has_admin_module_access('questions'));
create policy "question_categories_admin_insert" on public.question_categories
  for insert to authenticated with check (public.has_admin_permission('questions', 'create'));
create policy "question_categories_admin_update" on public.question_categories
  for update to authenticated
  using (public.has_admin_permission('questions', 'update'))
  with check (public.has_admin_permission('questions', 'update'));
create policy "question_categories_admin_delete" on public.question_categories
  for delete to authenticated using (public.has_admin_permission('questions', 'delete'));

-- 4.14 Perguntas: público lê 'public'; usuário ativo envia (sem editar/excluir);
-- admin responde/gerencia public/admins; somente Super Admin exclui e vê ocultas.
create policy "questions_public_read" on public.questions
  for select to anon, authenticated using (visibility = 'public');
create policy "questions_admin_read" on public.questions
  for select to authenticated
  using (public.has_admin_module_access('questions') and visibility <> 'super_admin');
create policy "questions_authenticated_insert" on public.questions
  for insert to authenticated with check (
    public.is_active_profile()
    and author_id = auth.uid()
    and visibility = 'admins'
    and answer is null
    and answered_by is null
    and answered_at is null
    and exists (
      select 1 from public.question_categories qc
      where qc.id = category_id and qc.is_active
    )
  );
create policy "questions_admin_insert" on public.questions
  for insert to authenticated with check (
    public.has_admin_permission('questions', 'create')
    and visibility <> 'super_admin'
  );
create policy "questions_admin_update" on public.questions
  for update to authenticated
  using (public.has_admin_permission('questions', 'update') and visibility <> 'super_admin')
  with check (public.has_admin_permission('questions', 'update') and visibility <> 'super_admin');
create policy "questions_super_admin_manage" on public.questions
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.14.1 Suporte e feedback: membro ativo envia e lê apenas as próprias
-- solicitações; módulo 'support' lê, responde/atualiza e exclui.
create policy "support_messages_select_own" on public.support_messages
  for select to authenticated using (profile_id = auth.uid() and public.is_active_profile());
create policy "support_messages_insert_own" on public.support_messages
  for insert to authenticated with check (
    profile_id = auth.uid()
    and public.is_active_profile()
    and status = 'aberto'
    and reply is null
    and replied_by is null
    and replied_at is null
  );
create policy "support_messages_admin_read" on public.support_messages
  for select to authenticated using (public.has_admin_module_access('support'));
create policy "support_messages_admin_update" on public.support_messages
  for update to authenticated
  using (public.has_admin_permission('support', 'update'))
  with check (public.has_admin_permission('support', 'update'));
create policy "support_messages_admin_delete" on public.support_messages
  for delete to authenticated using (public.has_admin_permission('support', 'delete'));
create policy "support_messages_super_admin_manage" on public.support_messages
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 4.15 View pública do FAQ: resolve o nome do autor via profiles e a categoria
-- via question_categories, sem expor profiles para anon. Só visibility='public'.
-- security_invoker = true: respeita RLS e privilégios do papel consultante
-- (sem SECURITY DEFINER implícito). O app consulta a view apenas no servidor
-- com service_role (getPublicQuestions), que resolve author_name via profiles.
create or replace view public.public_questions
with (security_barrier = true, security_invoker = true) as
select
  q.id,
  q.question,
  q.answer,
  q.category_id,
  qc.label as category,
  coalesce(p.full_name, q.author_label, 'Anônimo') as author_name,
  q.created_at,
  q.answered_at
from public.questions q
left join public.profiles p on p.id = q.author_id
left join public.question_categories qc on qc.id = q.category_id
where q.visibility = 'public';

revoke all on public.public_questions from public;
revoke all on public.public_questions from anon, authenticated;
grant select on public.public_questions to service_role;

-- ============================================================
-- 5. STORAGE (imagens do site no Supabase Storage)
-- Bucket público para capas, avatares e fotos da equipe.
-- Upload real é feito pelo servidor com service_role após validar admin.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'public-assets',
  'public-assets',
  true,
  5242880, -- 5 MB de entrada; o servidor comprime com sharp antes de salvar
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "public_assets_public_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'public-assets');
-- Upload/remoção de imagens é feito pelas Server Actions com service_role
-- (após validar módulo/permissão). Escrita direta só para Super Admin.
create policy "public_assets_super_admin_manage" on storage.objects
  for all to authenticated
  using (bucket_id = 'public-assets' and public.is_super_admin())
  with check (bucket_id = 'public-assets' and public.is_super_admin());

-- ============================================================
-- 6. TTL / LIMPEZA AUTOMÁTICA
-- Habilitar a extensão pg_cron no Supabase Dashboard → Database → Extensions
-- e agendar (executa em UTC; 03:00 UTC = 00:00 BRT):
-- ============================================================
-- select cron.schedule(
--   'cleanup-expired-notices',
--   '0 3 * * *',
--   $$delete from public.notices where expires_at < now();$$
-- );
--
-- Posts têm limite de 50 ativos (trigger); a página pública usa
-- ORDER BY published_at DESC LIMIT 100 (com paginação) apenas na exibição.
-- Exclusão de posts/projetos é lógica (deleted_at) via servidor.
-- Chaves expiradas/revogadas permanecem para auditoria.

-- ============================================================
-- 7. BOOTSTRAP DO PRIMEIRO SUPER ADMIN (manual, uma vez)
-- 1) Supabase Dashboard → Authentication → Users → Add user
--    (e-mail confirmado). O trigger cria o profile automaticamente.
-- 2) Copie o UUID do usuário e rode no SQL Editor:
--    update public.profiles
--       set profile_type = 'super_admin', status = 'ativo', approved_at = now()
--     where id = 'COLE-O-UUID-DO-USUARIO';
-- ============================================================

-- ============================================================
-- 8. MAPEAMENTO DOS DADOS ATUAIS (main/js/dados/*.js) PARA O SEED
-- Regra geral: o seed é sanitizado (sem HTML/placeholders/segredos do legado,
-- URLs válidas, datas em timestamptz e slugs únicos). O conteúdo próprio do
-- site novo (posts) começa vazio; abaixo estão os únicos dados migrados.
-- • cursos-dados.js                → courses + course_curriculum_items.
--                                    Mapear: nome→name, tipo→degree_type
--                                    ('Tecnólogo'→'tecnologo', 'Bacharelado'→'bacharelado'),
--                                    semestres→semesters, resumo→summary, objetivo→objective,
--                                    exemplo→example_project, onde→work_areas,
--                                    pontoForte→strengths, grade→itens ordenados (position).
--                                    12 cursos (8 tecnólogo/4 bacharelado), ícones 'bi-*';
--                                    duração ("2,5 anos" etc.) é derivada de semesters no front;
--                                    rótulos/ícones das áreas ficam em constante do front.
-- • cursos-complementares-dados.js → complementary_courses + complementary_course_tags.
--                                    60 itens, 7 categorias; mapear titulo→title, plataforma→platform,
--                                    categoria→category, descricao→description, nivel→level,
--                                    duracao→duration_label, acesso→access_type, idioma→language,
--                                    link/url→url (UNIQUE; validar https no servidor), tags (2–3 cada).
-- • projetos-dados.js              → projects: validar cada repo_url na API do GitHub e obter
--                                    github_repo_id; só semear repositório público existente
--                                    (descartar/avisar se 404/privado). Capa sempre derivada de
--                                    repo_url (opengraph.githubassets.com; descartar URLs Unsplash).
--                                    Normalizar slugs: 'estrada-na-programacao', 'trilhas-de-nivelamento',
--                                    'networking-perfil'. Mapear titulo→title, github→repo_url,
--                                    descricao→description; status inicial 'em_andamento'.
-- • biblioteca-dados.js            → apenas library_items (9 itens; corrigir slug 'programação'→
--                                    'programacao' e 'matematia'→'matematica'; revisar títulos/descrições).
--                                    Descartar URLs do Google Drive e as listas `arquivos` (desalinhadas
--                                    entre pastas e duplicadas nas duas últimas). NÃO criar library_files
--                                    sem arquivo real no B2; inventariar/migrar os arquivos reais antes de
--                                    preencher b2_file_id, b2_object_key, mime_type, size_bytes.
-- • calendario-dados.js            → calendar_events (somente eventos globais; visível só em
--                                    /inicio/calendario para logados ativos). Revisar as 6 datas
--                                    (nov/2026 já passaram antes do lançamento — atualizar ou iniciar
--                                    vazio), converter hora '00:00' em start_time NULL (dia inteiro),
--                                    revisar '00:59' e '23:59' ('23:59' tende a ser prazo de entrega),
--                                    normalizar local 'online'→'Online', descricao vazia→NULL e corrigir
--                                    typos ('Pensamento Computacional e Algoritmo', 'Entrega de atividades
--                                    práticas'). Mapear titulo→title, tipo→event_type, data→event_date,
--                                    hora→start_time, disciplina→subject, local→location.
-- • duvidas-dados.js               → question_categories (9 categorias: Biblioteca, Acesso, Redes,
--                                    Eventos, Trilhas, Geral, Atividade, Prova, Complementares; slugs
--                                    sem acento, display_order) + questions (13 itens, visibility 'public',
--                                    answer preenchida, author_label do legado, author_id NULL,
--                                    answered_by/answered_at NULL). Converter data DD/MM/AAAA em
--                                    created_at timestamptz (America/Sao_Paulo). Revisão editorial
--                                    obrigatória: typos/concordância e respostas desatualizadas
--                                    (#1 Google Drive → Biblioteca/vitrine + login para baixar via B2;
--                                    #2/#5 entrada/sugestões por WhatsApp/Discord → fluxo por chave e
--                                    canais oficiais). Os exemplos do ACAO-PLANO §7 são ilustrativos
--                                    e NÃO entram no seed junto com os 13 do legado.
-- • adms-dados.js                  → team_members + team_member_tags. 10 membros; mapear
--                                    nome→name, cargo→role_title, descricao→bio, iniciais→initials,
--                                    foto→photo_url, github→github_url, linkedin→linkedin_url,
--                                    instagram→instagram_url, tags→team_member_tags. Enviar as 8 fotos
--                                    de main/img/adms/ para public-assets/team/ via script server-only
--                                    (sharp) e gravar a URL pública; os 2 sem foto usam iniciais
--                                    estilizadas (remover unavatar.io e seu crédito no footer).
-- • profile_avatars                → avatar padrão (slug 'generico', is_default = true,
--                                    display_order = 0, image_url = '/avatares/generico.png';
--                                    copiar icon_perfil/perfil_padrão.png para public/avatares/generico.png)
--                                    + 10 avatares fornecidos (icon_perfil/perfil01.png..perfil10.png;
--                                    seed/manual; is_default = false)
-- • social_channels                → 6 canais de main/js/scripts/data.js (ordem do legado):
--                                    Instagram Oficial, LinkedIn Página Oficial, LinkedIn Grupo Oficial,
--                                    Discord, Biblioteca (substitui "Google Drive Coletivo":
--                                    name 'Biblioteca da Comunidade', url '/biblioteca',
--                                    icon 'bi-journal-bookmark', badge 'Material Acadêmico',
--                                    descrição atualizada, cta 'Acessar Biblioteca') e WhatsApp.
--                                    badge = tagline visível; followers/colorClass NÃO são migrados.
--                                    Navbar usa os 3 primeiros canais ativos por display_order.
-- • assets estáticos               → copiar main/img/{logo.png,logo-128.png,favicon.ico,
--                                    favicon-32x32.png,apple-touch-icon.png} para public/
--                                    (logo/navbar, metadata.icons e OG). Nunca publicar main/:
--                                    remover main/vercel.json, config.js, config.js.example,
--                                    generate-config.js e helpers de Drive, e revogar a chave Google Drive.
-- • groups                         → ADS, Engenharia de Software, Redes etc. (manual/seed)
-- ============================================================
