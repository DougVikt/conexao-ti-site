-- ============================================================
-- Conexão TI — 0003: view pública do FAQ com security_invoker
-- Corrige o aviso do Database Linter ("security_definer_view"): no Postgres,
-- views rodam por padrão com os privilégios do dono (SECURITY DEFINER),
-- ignorando RLS. Com security_invoker = true, a view passa a aplicar as
-- permissões e a RLS do papel consultante.
--
-- A view continua expondo somente perguntas com visibility = 'public' e
-- colunas selecionadas. O app a consulta apenas no servidor (getPublicQuestions)
-- com service_role, para resolver o nome do autor via profiles sem expor a
-- tabela profiles para anon/authenticated.
--
-- Idempotente: pode ser executado mais de uma vez com segurança.
-- ============================================================
begin;

alter view public.public_questions set (security_barrier = true, security_invoker = true);

revoke all on public.public_questions from public;
revoke all on public.public_questions from anon, authenticated;
grant select on public.public_questions to service_role;

commit;
