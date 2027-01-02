# Conexão TI — site e área de membros

Nova versão do site da comunidade **Conexão TI**, construída com **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + Supabase (Postgres, Auth, RLS e Storage)** e **Backblaze B2** para os arquivos privados da biblioteca.

O site é dividido em três áreas:

- **Pública** (`/`, `/cursos`, `/cursos-complementares`, `/projetos`, `/biblioteca`, `/duvidas`, `/adms`): home com canais sociais e posts publicados, páginas de conteúdo com busca/filtros e expansão inline. Páginas institucionais e legais: `/sobre`, `/contato`, `/termos` e `/privacidade` (LGPD).
- **Área do membro** (`/inicio/...`): home logada, avisos com TTL, calendário (eventos globais + prazos locais), biblioteca com download via Backblaze B2, dúvidas, **fórum** (`/inicio/forum`: índice por áreas/subfóruns, tópicos, respostas, busca/filtros, notificações, perfil do fórum e lista de membros) e configurações (perfil, avatares, meus projetos, conta). Na página `/contato`, membros com sessão ativa dispõem do canal de **suporte e feedback** integrado ao painel administrativo.
- **Painel administrativo** (`/admin/...`): CRUDs com permissões granulares por módulo/ação, módulo **Fórum** (`/admin/forum`: visão geral, denúncias, advertências, histórico e categorias), e telas exclusivas do Super Admin (`/admin/usuarios`, `/admin/permissoes`, `/admin/chaves`, `/admin/auditoria`).

> Toda a interface, mensagens de erro e documentação estão em **português do Brasil**.

---

## Stack e decisões principais

- **Next.js 16.5** (App Router, Server Components, Server Actions, Route Handlers), **React 19**, **TypeScript** e **Tailwind CSS v4** (substituindo Bootstrap 5.3 do legado).
- **Zod** para validação de toda entrada no servidor; **isomorphic-dompurify** para sanitização de HTML de posts, avisos e respostas.
- **Supabase Auth via `@supabase/ssr` no servidor** (sem `createBrowserClient`, sem JWT manual e sem `NEXT_PUBLIC_SUPABASE_JWT_SECRET`). O `service_role` fica restrito a módulos server-only (`src/lib/supabase/admin.ts`) e nunca chega ao cliente.
- **RLS habilitada em todas as tabelas**; escrita de conteúdo exige permissão granular (`admin_permissions`: módulo × `create/update/delete`). O **Super Admin** tem acesso total e não depende de permissões.
- **Middlewares/Proxy** (`src/proxy.ts`): renova sessão, aplica o timeout de inatividade por perfil, gera nonce de CSP e faz redirects otimistas; a autorização real é revalidada em cada Server Action, Route Handler e página com `requireActiveProfile()` / `authorizeAdminAction()`.
- **Timeout de inatividade:** `super_admin` 5 min, `admin` 15 min, `user` 30 min, com aviso de 60 s e cookie `ct_last_activity` assinado por HMAC (`SESSION_IDLE_HMAC_SECRET`), fail-closed.
- **Imagens do site → Supabase Storage** (bucket público `public-assets`, upload no servidor com `sharp` → WebP ≤ 150 KB). **Arquivos da biblioteca → Backblaze B2** (bucket privado, download apenas para usuário logado ativo via URL assinada curta).

---

## Requisitos

- **Node.js 22+** (recomendado; o Next.js 16 exige Node 20.9+)
- Uma conta/projeto no **Supabase** (Postgres, Auth, Storage)
- Um bucket privado no **Backblaze B2** com Application Key (S3-compatible) para os arquivos da biblioteca
- Conta no **Resend** (e-mail transacional) com domínio/remetente verificado
- (Opcional) Token read-only do GitHub para aumentar o rate limit da validação de projetos na API do GitHub
- (Recomendado em produção) Upstash Redis REST para rate limiting distribuído

---

## Instalação local

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (veja abaixo)
npm run dev
```

Acesse `http://localhost:3000`.

Scripts disponíveis:

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção (após o build) |
| `npm run lint` | ESLint (inclui regras do Next.js) |
| `npm run typecheck` | Verificação de tipos (`tsc --noEmit`) |

---

## Variáveis de ambiente

Copie `.env.example` para `.env.local` (nunca commite valores reais; `.env*.local` está no `.gitignore`).

| Variável | Escopo | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | pública | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | pública | Leituras sujeitas à RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **somente servidor** | Admin API, cadastro, operações privilegiadas |
| `SESSION_IDLE_HMAC_SECRET` | **somente servidor** | Segredo HMAC-SHA-256 (32+ bytes aleatórios, ex.: `openssl rand -hex 32`) do cookie de inatividade |
| `NEXT_PUBLIC_SITE_URL` | pública | URL canônica do site, links de confirmação de e-mail e OG |
| `RESEND_API_KEY` | **somente servidor** | Envio dos e-mails transacionais (confirmação de cadastro, admin pendente, suporte e feedback) |
| `EMAIL_FROM` | **somente servidor** | Remetente verificado no Resend |
| `SUPER_ADMIN_NOTIFICATION_EMAIL` | **somente servidor** | E-mail que recebe o aviso de admin pendente; também é o fallback de `CONTACT_EMAIL` |
| `CONTACT_EMAIL` | pública | E-mail de suporte, privacidade/LGPD e aviso interno de novo suporte/feedback. Se ausente/inválido, cai para `SUPER_ADMIN_NOTIFICATION_EMAIL`; sem nenhum dos dois, os textos apontam para `/contato` e os e-mails de suporte não são enviados |
| `B2_APPLICATION_KEY_ID` | **somente servidor** | Backblaze B2 (download de arquivos da biblioteca) |
| `B2_APPLICATION_KEY` | **somente servidor** | Backblaze B2 |
| `B2_BUCKET_ID` | **somente servidor** | ID do bucket privado da biblioteca |
| `B2_BUCKET_NAME` | **somente servidor** | Nome do bucket privado da biblioteca |
| `B2_ENDPOINT` | **somente servidor** | Endpoint S3-compatible do B2 (ex.: `https://s3.us-west-004.backblazeb2.com`) |
| `B2_REGION` | **somente servidor** | Região S3 do B2 (opcional; padrão derivado do endpoint) |
| `GITHUB_TOKEN` | **somente servidor** | (Opcional) token read-only para validar repositórios de projetos |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | **somente servidor** | (Recomendado em produção) rate limiting distribuído; sem elas o servidor usa limitador em memória (apenas dev) |

### Configuração do Supabase Auth (Dashboard)

1. **Authentication → Sessions → JWT Expiry (opcional):** se o seu plano/painel permitir, definir `5 minutos` como defesa extra contra tokens roubados. **Não é obrigatório:** o timeout de inatividade (5/15/30 min) é aplicado pelo próprio app via cookie `ct_last_activity` assinado por HMAC + verificação no `proxy.ts` e em `requireActiveProfile()`; os tokens são renovados de forma transparente pelo `@supabase/ssr`.
2. **Authentication → Sign In / Providers → Email:** desabilitar o **signup público** (contas são criadas apenas pelo servidor via Admin API, após validação da chave de acesso).
3. **Authentication → SMTP:** configurar SMTP com o Resend para o e-mail de recuperação de senha (veja a seção **Resend e domínio de e-mail** abaixo).
4. **Authentication → URL Configuration:** adicionar a URL do site (`NEXT_PUBLIC_SITE_URL`) em Redirect URLs.

### Resend e domínio de e-mail

O Resend exige um **domínio próprio cujo DNS você controle** para verificar SPF/DKIM e enviar para qualquer destinatário. Domínios de plataforma como `conexao-ti.vercel.app` **não** podem ser adicionados ao Resend (o DNS de `vercel.app` é da Vercel). O domínio do remetente não precisa ser o mesmo do site: o site pode continuar em `conexao-ti.vercel.app` e os e-mails saírem de `contato@seudominio.com.br`, por exemplo.

1. No [Resend](https://resend.com) → **Domains → Add Domain**, informe um domínio próprio (recomendado usar um subdomínio só para envio, ex.: `mail.seudominio.com.br`).
2. Adicione na zona DNS do domínio (Registro.br, Cloudflare, Vercel DNS etc.) os registros **MX**, **TXT (SPF)** e **TXT (DKIM)** exibidos pelo Resend, sem remover os registros atuais do site. No Cloudflare, use **DNS only** (nuvem cinza).
3. Clique em **Verify DNS Records** e aguarde o status **Verified**.
4. Crie uma API key (**Sending access**) → `RESEND_API_KEY`.
5. Use um remetente do domínio verificado em `EMAIL_FROM` (ex.: `Conexão TI <nao-responda@seudominio.com.br>` ou `@mail.seudominio.com.br` se verificou o subdomínio).
6. Para recuperação de senha (SMTP do Supabase Auth): host `smtp.resend.com`, porta `465` (SSL) ou `587`, usuário `resend`, senha = `RESEND_API_KEY`, remetente = o mesmo e-mail/domínio verificado.

> Sem domínio verificado, para testes locais é possível usar `EMAIL_FROM=Conexão TI <onboarding@resend.dev>`, mas o Resend só entrega para o e-mail dono da conta — não serve para usuários reais em produção.

---

## Banco de dados (migrations e seed)

O schema completo está em `supabase/migrations/0001_init.sql` (espelho versionado de `PLANO_BANCO.sql`): 25 tabelas (incluindo `support_messages`), view `public_questions`, funções/triggers de proteção e limite, policies de RLS, RPC `consume_access_key` e criação do bucket `public-assets`.

Os arquivos `0002_support_feedback.sql`, `0003_fix_public_questions_view.sql` e `0004_forum.sql` são **deltas idempotentes** para bancos que já tinham a versão anterior de `0001_init.sql`:

- `0002_support_feedback.sql`: adiciona a tabela `support_messages` e o módulo `support` em `admin_permissions`.
- `0003_fix_public_questions_view.sql`: recria/ajusta a view `public_questions` com `security_invoker = true` (corrige o aviso `security_definer_view` do Database Linter), revoga o acesso direto de `anon`/`authenticated` e mantém `select` apenas para `service_role` (consumida no servidor por `getPublicQuestions`).
- `0004_forum.sql`: adiciona o **fórum** com 12 tabelas `forum_*` (`forum_profiles`, `forum_categories`, `forum_topics`, `forum_posts`, `forum_tags`, `forum_topic_tags`, `forum_reactions`, `forum_bookmarks`, `forum_subscriptions`, `forum_notifications`, `forum_reports`, `forum_warnings`), triggers de integridade, funções/RPCs (`security definer`, `search_path = ''`), policies de RLS, grants, módulo `forum` em `admin_permissions` (com backfill das 3 ações para os admins existentes e trigger `grant_default_forum_permission` para novos admins promovidos), leitura de auditoria restrita ao staff do fórum e a função `cleanup_forum_notifications()`.

Em banco novo, rode `0001`, `0002`, `0003` e `0004` em ordem (os deltas não alteram nada); em banco existente, rode apenas os deltas pendentes no SQL Editor.

O seed com os dados migrados e revisados do legado está em `supabase/seed.sql` (gerado por `scripts/generate-seed.mjs`). Para o fórum, o seed carrega de forma idempotente (por `slug`) apenas as **30 categorias/subfóruns** do legado — 5 áreas principais (`comunidade`, `tecnologia`, `vida-academica`, `projetos`, `carreira`) e 25 subfóruns, com `avisos-e-comunicados` marcado como `staff_only` — **sem tópicos, mensagens ou usuários fictícios**.

### Via Supabase CLI

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push            # aplica 0001, 0002, 0003 e 0004 em ordem
npx supabase db execute --file supabase/seed.sql   # ou cole o seed no SQL Editor
```

> O `seed.sql` pode ser executado pelo **SQL Editor** do Dashboard caso você ainda não use a CLI. Se o banco recebeu o `0001_init.sql` antes dos recursos de suporte/feedback e fórum, **não** rode o `0001` novamente: aplique somente os deltas pendentes (`0002_support_feedback.sql`, `0003_fix_public_questions_view.sql` e/ou `0004_forum.sql`). O `seed.sql` pode ser reexecutado com segurança: usa `on conflict do nothing` / `where not exists`.

### Via Dashboard (SQL Editor)

1. Abra o **SQL Editor** e execute o conteúdo de `supabase/migrations/0001_init.sql` (em banco já existente com o schema anterior, pule para o passo 1b).
1b. Execute `supabase/migrations/0002_support_feedback.sql` para adicionar `support_messages` e o módulo `support`.
1c. Execute `supabase/migrations/0003_fix_public_questions_view.sql` para colocar a view `public_questions` em `security_invoker = true` (corrige o aviso de segurança do Database Linter).
1d. Execute `supabase/migrations/0004_forum.sql` para adicionar as 12 tabelas do fórum, funções/RLS/triggers e o módulo `forum` em `admin_permissions`.
2. Em seguida execute o conteúdo de `supabase/seed.sql` (recria/atualiza os dados iniciais, incluindo as 30 categorias do fórum).

### Limpeza automática (avisos e notificações do fórum) — `pg_cron`

Os avisos têm `expires_at` obrigatório (padrão 1 mês). As notificações do fórum lidas são removidas após 90 dias e as não lidas após 180 dias. Habilite a extensão **pg_cron** em **Database → Extensions** e agende as duas limpezas diárias no SQL Editor:

```sql
select cron.schedule(
  'cleanup-expired-notices',
  '0 3 * * *',
  $$delete from public.notices where expires_at < now();$$
);

select cron.schedule(
  'cleanup-forum-notifications',
  '30 3 * * *',
  $$select public.cleanup_forum_notifications();$$
);
```

Se preferir, a limpeza do fórum também pode ser executada manualmente no SQL Editor com `select public.cleanup_forum_notifications();` (a função é restrita ao `service_role`).

### Primeiro Super Admin (manual, uma vez)

1. **Authentication → Users → Add user** (e-mail confirmado). O trigger `on_auth_user_created` cria o `profiles` correspondente com o avatar padrão.
2. Copie o UUID do usuário e rode no SQL Editor:

```sql
update public.profiles
   set profile_type = 'super_admin', status = 'ativo', approved_at = now()
 where id = 'COLE-O-UUID-DO-USUARIO';
```

Depois disso, tudo é feito pelo painel em `/admin` (chaves, grupos, permissões, aprovação de admins, auditoria).

---

## Fotos da equipe (ADMs) no Storage

Os 8 ADMs com foto têm imagem em `public/equipe/*.jpg` (cópia local usada pelo seed) e `team_members.photo_url` aponta inicialmente para `/equipe/<slug>.jpg`. Para enviar as versões otimizadas ao bucket `public-assets/team/` e atualizar o banco:

```bash
node scripts/upload-team-photos.mjs
```

O script usa `sharp` para converter para WebP (≤ 150 KB), faz upload com `service_role` e atualiza `team_members.photo_url`. Os 2 ADMs sem foto continuam com as iniciais estilizadas.

---

## Arquivos da biblioteca (Backblaze B2)

- A vitrine pública (`/biblioteca` e `library_items`) não expõe arquivos: o seed **não** cria `library_files` fictícios.
- Os arquivos reais devem ser enviados ao bucket **privado** do B2 e registrados em `library_files` (`library_item_id`, `b2_file_id`, `b2_object_key`, `file_name`, `mime_type`, `size_bytes`), conforme o schema em `0001_init.sql`.
- O download (`/api/biblioteca/arquivos/[fileId]/download`) exige usuário autenticado com `status = 'ativo'`, gera uma URL assinada temporária no B2 e redireciona com `Cache-Control: private, no-store`.
- Nenhum fluxo do site usa Google Drive; a API do Drive e a chave do legado foram removidas.

---

## Estrutura do projeto

```
src/
  app/
    (public)/              # Home externa e páginas públicas
    (auth)/                # /login (abas Entrar/Criar conta), recuperar/redefinir senha
    (app)/
      layout.tsx           # AppShell persistente + guard de sessão + IdleSessionGuard + badges (avisos, fórum)
      inicio/              # Home logada, avisos, calendário, biblioteca, dúvidas, fórum, projetos, configurações
        forum/             # Índice, categoria, tópico, novo tópico, notificações, pesquisa, membros, perfil
      admin/               # Painel admin (CRUDs), fórum (visão geral/denúncias/advertências/histórico/categorias), usuários, permissões, chaves, auditoria
    auth/confirm/          # Confirmação de e-mail (verifyOtp)
    api/                   # Route Handlers (cadastro, auth, upload, download B2, etc.)
    sitemap.ts, robots.ts, not-found.tsx
  components/              # Shell, admin, auth, conteúdo, fórum (editor BBCode, tópico, forms) e componentes públicos
  lib/
    auth/                  # Sessão, inatividade, permissões, chaves de acesso, next-path
    actions/               # Helpers de Server Actions (runAdminAction, runSuperAdminAction, mapForumError)
    validations/           # Schemas Zod (inclui forum.ts)
    supabase/              # Clientes server/ssr/admin (service_role server-only)
    data/                  # Leituras server-side (inclui forum.ts)
    forum.ts, forum-bbcode.tsx # Constantes/labels/tipos do fórum e renderer BBCode → React
    audit.ts, format.ts, seo.ts, storage.ts, b2.ts, rate-limit.ts, ...
  proxy.ts                 # Sessão, inatividade, CSP nonce e redirects otimistas
scripts/
  generate-seed.mjs        # Gera supabase/seed.sql a partir dos dados revisados (inclui 30 categorias do fórum)
  upload-team-photos.mjs   # Envia fotos dos ADMs ao Storage e atualiza photo_url
supabase/
  migrations/0001_init.sql             # Schema completo, RLS, triggers, RPC e bucket
  migrations/0002_support_feedback.sql # Delta idempotente: suporte/feedback (banco existente)
  migrations/0003_fix_public_questions_view.sql # Delta idempotente: view FAQ com security_invoker
  migrations/0004_forum.sql            # Delta idempotente: fórum (12 tabelas, RPCs, RLS, triggers, módulo forum)
  seed.sql                             # Dados iniciais (inclui categorias/subfóruns do fórum)
.github/workflows/ci.yml   # Lint, typecheck, build e auditoria informativa
```

### Perfis e permissões

| Perfil | Descrição |
|---|---|
| `super_admin` | Acesso total. Criado manualmente no Dashboard + SQL. Gerencia usuários, permissões, chaves/grupos, categorias do fórum e auditoria. |
| `admin` | Administrador padrão. Nasce com o módulo **Fórum** liberado nas 3 ações (`create`, `update`, `delete`) — admins existentes receberam via backfill na `0004_forum.sql` e novos admins recebem pelo trigger `grant_default_forum_permission`. Os demais módulos são liberados pelo Super Admin em `/admin/permissoes`. Fica `pendente` até confirmação de e-mail + aprovação. |
| `user` | Aluno/usuário padrão. Criado com chave de grupo; ativado após confirmação de e-mail. |

- **12 módulos:** posts, canais, projetos, equipe, cursos, cursos complementares, biblioteca, avisos, perguntas, suporte e feedback (`support`), fórum (`forum`) e calendário. Cada um com `create`, `update`, `delete`; em `support`, os membros enviam as mensagens, `update` cobre responder/alterar status e `delete` exclui (ambos auditados).
- **Chaves de acesso:** 22 caracteres Base32 sem `I/L/O/U`, exibidas uma única vez (hash SHA-256 + prefixo no banco). Chave de grupo (`group_id` preenchido, validade padrão 7 dias, `max_uses` opcional = ilimitado) vira `user`; chave de admin (`group_id` nulo, uso único, 48h) vira `admin` pendente.
- **Limites:** avisos com TTL obrigatório; posts máx. 50 ativos (soft delete libera espaço); projetos máx. 5 ativos por `user` (soft delete libera espaço); perguntas sem limite; no fórum, os limites descritos na seção **Fórum** abaixo.

---

## Páginas institucionais, LGPD e suporte/feedback

- **`/sobre`**: missão, recursos, valores e equipe/ADMs.
- **`/contato`**: canais oficiais (e-mail configurável por `CONTACT_EMAIL`, Discord, Instagram, LinkedIn), orientações de privacidade/LGPD e atalhos. Para membros com sessão ativa (sessão + cookie de atividade válidos), exibe o formulário de **suporte e feedback** e o histórico “Suas solicitações” com as respostas da administração; visitantes veem o convite para entrar. O formulário não aparece para sessões inativas/expiradas.
- **`/termos`** e **`/privacidade`**: documentos em PT-BR refletindo os fluxos reais (Supabase, Vercel, Backblaze B2, Resend, Upstash, GitHub; cookies essenciais `sb-*`/`ct_last_activity` e `localStorage` `conexao-ti:prazos:v1`; direitos do art. 18 e resposta em até 15 dias, art. 19). Ambos têm **Parte A (Site e área de membros)** e **Parte B (Fórum)** com seções distintas e completas para o fórum (dados tratados, finalidades/bases legais, visibilidade, notificações sem e-mail, retenção/limpeza, anonimização na exclusão da conta, direitos do titular, segurança/auditoria) e preservam o texto LGPD do site. Os textos são um ponto de partida e não substituem revisão jurídica; se houver CNPJ/associação, qualifique o controlador.
- **Suporte e feedback:** tabela `support_messages` com RLS (membro lê apenas as próprias mensagens e envia com status `aberto`; administradores com módulo `support` leem todas, respondem/alteram status e excluem). O trigger `protect_support_message_fields` impede que o admin padrão reescreva a mensagem ou troque o autor. Respostas e exclusões geram `audit_logs`. A página `/admin/suporte` tem filtros (todas/aguardando/respondidas/arquivadas), badge de pendências no menu e resumo em `/admin`; o envio e a resposta disparam e-mails via Resend quando `RESEND_API_KEY`/`EMAIL_FROM` estão configurados (best-effort, nunca bloqueiam a operação). Mensagens de suporte ficam anonimizadas se a conta do autor for excluída (`ON DELETE SET NULL`).
- **Aceite dos Termos:** o cadastro exige marcar o checkbox “Li e aceito os Termos de Uso e declaro ciência da Política de Privacidade”, validado no cliente e no servidor (`POST /api/cadastro` retorna `fieldErrors.accept_terms` se faltar); o login e o layout de autenticação também exibem aviso com links para os documentos legais, e o rodapé público e a página de Contato linkam as páginas legais.

---

## Fórum

O fórum fica dentro da área do membro, em `/inicio/forum`, acessível apenas a sessão ativa (`status = 'ativo'`), e o painel de moderação em `/admin/forum`. A implementação seguiu o legado (`main/forum/`) apenas como referência visual e funcional, sem alterar `main/`.

### Acesso, identidade e perfil

- Sem cadastro, login ou username próprios: o fórum usa a conta do site. A identidade exibida é **avatar** (sempre de `profile_avatars`, com fallback `FORUM_DEFAULT_AVATAR = /avatares/generico.png`; nunca URL livre ou upload no fórum), **nome completo** e selo de papel (**coroa** para Super Admin, **escudo** para Admin) ao lado do nome.
- A identidade dos autores é exposta por funções restritas (`forum_authors`, `forum_members` etc.), sem abrir `profiles` para os demais membros.
- `forum_profiles` guarda apenas **bio** (até 500 caracteres) e **assinatura** (até 200 caracteres, BBCode simples), editadas em `/inicio/forum/perfil`. Não há `@menções`, mensagens diretas, “online agora” nem contagem de visualizações.
- Item **Fórum** no menu lateral com badge de notificações não lidas; `/admin/forum` no grupo **Comunidade** do painel com badge de denúncias abertas.

### Estrutura e conteúdo

- **Categorias/subfóruns** em dois níveis (áreas principais + subfóruns), com `position`, descrição, regras e flags `is_hidden` (visível só para a equipe do fórum), `is_archived` (somente leitura) e `staff_only` (“só equipe abre tópicos”). O seed cria as 30 categorias do legado.
- **Tópicos** em 5 tipos: `discussao`, `duvida`, `tutorial`, `material`, `projeto`. Podem ser fixados, fechados, transformados em anúncio, resolvidos, ocultados e movidos de subfórum (guardando `moved_from`). A primeira mensagem fica em `forum_posts` e não pode ser excluída isoladamente: para removê-la, é preciso excluir o tópico inteiro.
- **Respostas** com citação (`reply_to`), edição pelo autor em até 24 h (somente se o tópico não estiver fechado/oculto; a equipe com `update` pode editar mesmo após a janela).
- **Tags** normalizadas em minúsculas, no máximo 5 por tópico, com até 30 caracteres cada.
- **Interações:** curtidas, favoritos, acompanhamento (notifica **todas as respostas** do tópico) e notificações internas nos tipos `resposta` e `acompanhado` (sem e-mail). Não há “pedido de exclusão” pelo fórum: exclusão de conta é solicitada pelo canal de contato/LGPD.
- **Busca e filtros** em `/inicio/forum/pesquisa`: `q`, `autor`, `categoria`, `tipo`, `filtro` (`sem-respostas`, `com-respostas`, `resolvidos`, `nao-resolvidos`), `ordem` (`recentes`, `antigos`), `lista` (`meus`, `favoritos`, `acompanhados`), `tag` e `p` (paginação de 10 tópicos; mensagens também em páginas de 10; membros em páginas de 20).
- **Editor BBCode seguro:** apenas `b`, `i`, `u`, `list`, `quote`, `url` e `code` (com linguagem), renderizados em nós React (sem `dangerouslySetInnerHTML`); sem `[img]` e sem HTML; links somente `http(s)` com `rel="noopener noreferrer nofollow ugc"`; bloco de código com estilo próprio, sem CDN de highlight.js. Toolbar com B/I/U, Citar, Lista, Link, Código (select de linguagem) e Pré-visualizar.

### Módulo `forum` e moderação

- O módulo `forum` tem três ações; **qualquer uma delas** dá acesso ao painel `/admin/forum` (visão geral, denúncias, advertências e histórico):
  - `create`: abrir tópicos e anúncios em subfóruns “só equipe” e mover tópicos para eles;
  - `update`: fixar, fechar, mover, ocultar/reexibir, editar mensagens e títulos, marcar/desmarcar como resolvido, advertir membros e resolver/reabrir denúncias;
  - `delete`: excluir definitivamente tópicos e mensagens (respeitada a proteção da primeira mensagem).
- **Admin padrão** nasce com `forum` nas 3 ações (backfill dos admins existentes + trigger `grant_default_forum_permission`); **Super Admin** tem todas e é o único que gerencia **categorias/estrutura** (`/admin/forum/categorias`). Papéis e suspensão de contas continuam exclusivos do Super Admin em `/admin/usuarios` (fora do fórum).
- **Denúncias** (`/admin/forum/denuncias`): qualquer membro ativo denuncia uma mensagem que não seja dele com motivo de 5–500 caracteres; uma única denúncia aberta por pessoa/mensagem; resolver/reabrir não oculta nem exclui a mensagem automaticamente. Excluir a mensagem resolve automaticamente as denúncias abertas vinculadas.
- **Advertências** (`/admin/forum/advertencias`): motivo de 5–500 caracteres; admin com `update` adverte usuários; Super Admin pode advertir admins e usuários; ninguém adverte a si mesmo; **não suspende a conta**.
- **Histórico de moderação** (`/admin/forum/historico`): lê `audit_logs`/`audit_log_changes` das entidades `forum_*` (restrito a quem tem acesso ao módulo `forum`), com autor, data, ação, alvo e alterações.
- **Visão geral** (`/admin/forum`): estatísticas (tópicos, mensagens, membros ativos, áreas, subfóruns, denúncias abertas, advertências), medidor de armazenamento e histórico recente.

### Limites, proteção contra abuso e armazenamento

- **Validação:** título 5–120 caracteres; mensagem 2–20.000; bio 500; assinatura 200; motivo de denúncia/advertência 5–500; até 5 tags de 30; nome de categoria 3–60; descrição 200; regras 1.000.
- **Rate limit e tetos (no banco, via advisory lock):** 30 s entre criar tópicos e 10 s entre respostas por pessoa; tetos diários de **20 tópicos** e **300 mensagens** por pessoa, no fuso `America/Sao_Paulo`. As notificações são criadas em lote e deduplicadas por destinatário/mensagem.
- **Disjuntor de armazenamento:** a função `forum_storage_status()` mede o banco do projeto Supabase contra o limite de referência de **400 MB** (`FORUM_STORAGE_LIMIT_BYTES`). A partir de **80% (320 MB)** a equipe vê aviso no painel; ao atingir **100%**, novas publicações e respostas são **bloqueadas** com aviso (o restante do fórum continua legível). **Nada é apagado automaticamente**: exclusões pela moderação (ação `delete`) removem o conteúdo definitivamente e liberam espaço; também é possível ampliar o plano do Supabase.
- **Retenção de notificações:** lidas há mais de 90 dias e não lidas há mais de 180 dias são removidas por `cleanup_forum_notifications()` (via `pg_cron`, veja a seção de banco de dados; também pode ser executada manualmente no SQL Editor).
- **Exclusão de conta:** mensagens e tópicos são **anonimizados** (`author_id = null`, exibidos como “Conta removida”); `forum_profiles`, curtidas, favoritos, acompanhamentos e notificações são apagados em cascata; denúncias, advertências e auditoria perdem o vínculo com a pessoa (FKs `on delete set null`).

---

## Segurança

- RLS em todas as tabelas; helpers `is_admin()`, `is_super_admin()`, `is_active_profile()`, `has_admin_permission()` e `has_admin_module_access()` com `security definer` e `search_path = ''`.
- **Fórum:** RLS nas 12 tabelas `forum_*`; criação de tópicos/respostas e moderação via RPCs `security definer` com `search_path = ''` (validação de permissão, limites, rate limit com `pg_advisory_xact_lock` e notificações em lote); triggers protegem campos (categoria/hierarquia, tags, citações, notificações, denúncias, perfil do fórum); `forum_reports` bloqueia denúncia da própria mensagem (`forum_report_self`) e duplicidade aberta por pessoa/mensagem; `audit_logs` das entidades `forum_*` tem leitura restrita ao staff do fórum; BBCode renderizado em nós React sem `dangerouslySetInnerHTML`.
- View `public.public_questions` com `security_invoker = true` (aplica a RLS do papel consultante, sem `SECURITY DEFINER` implícito), `select` apenas para `service_role` e consulta somente no servidor (`getPublicQuestions`); `profiles` nunca é exposta para `anon`.
- Server Actions e Route Handlers revalidam sessão, status `ativo`, perfil, permissão e inatividade; nunca confiam apenas no proxy ou em campos ocultos.
- Operações privilegiadas (Super Admin) usam `service_role` somente no servidor e registram `audit_logs` + `audit_log_changes` na mesma operação — nunca gravando códigos puros de chave, hashes, senhas ou tokens.
- `service_role` só é importado em `src/lib/supabase/admin.ts` (`import "server-only"`), nunca em componentes client.
- CSP com nonce gerada em `src/proxy.ts`; headers de segurança (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`) em `next.config.ts`; `poweredByHeader: false`.
- Imagens remotas restritas a `*.supabase.co` e `opengraph.githubassets.com`; sem iframes/embeds de terceiros, sem CDNs de fontes/ícones e sem `unavatar.io`.
- Upload de imagens valida permissão, MIME real (magic bytes) e tamanho (≤ 5 MB) no servidor, converte para WebP ≤ 150 KB e salva no bucket `public-assets`.
- Rate limiting em login, cadastro, perguntas, projetos, suporte/feedback, download, recuperação de senha e heartbeat de sessão (Upstash Redis em produção; memória só em dev).
- Chaves de acesso: hash SHA-256 no banco, consumo atômico via RPC `consume_access_key`, erros genéricos no cadastro e revogação imediata.
- Projetos: somente URL canônica `https://github.com/{owner}/{repo}` de repositório público existente, validada na API do GitHub com `github_repo_id` único; capa derivada do Open Graph do GitHub (sem upload de imagem).

---

## Deploy na Vercel

1. Conecte o repositório na Vercel (framework detectado automaticamente: Next.js).
2. Configure **todas** as variáveis de `.env.example` em **Preview** e **Production**. Nunca commite `.env.local`.
3. Aplique as migrations (`0001` a `0004`) e o seed no Supabase de produção (via CLI ou SQL Editor) e configure o Supabase Auth conforme acima.
4. Crie o bucket privado no Backblaze B2 e envie os arquivos reais da biblioteca (registrando `library_files`).
5. Rode `node scripts/upload-team-photos.mjs` apontando para o `.env.local` de produção (ou execute pelo SQL Editor/Storage após o upload).
6. Habilite `pg_cron` e agende a limpeza dos avisos (`cleanup-expired-notices`) e das notificações do fórum (`cleanup-forum-notifications`).
7. Antes de promover para produção, valide em Preview: cadastro com chave, confirmação de e-mail, aprovação de admin (com módulo `forum` liberado por padrão), permissões, chaves, inatividade por perfil, download da biblioteca, uploads, redirects e, no fórum, criação de tópico/resposta, edição em 24 h, curtidas/favoritos/acompanhamento, notificações, denúncias, advertências, moderação, categorias (Super Admin) e o disjuntor de armazenamento.
8. A Vercel faz build com `npm run build`; o CI do GitHub Actions roda lint, typecheck e build em PRs/push para `main`.

### Redirects e SEO

- URLs legadas `.html` (ex.: `/index.html`, `/cursos.html`, `/calendario.html`), `/calendar` e `/calendario` são redirecionadas com **308** em `next.config.ts`; `/calendario` vai para `/inicio/calendario` (exclusivo de logados).
- `/cadastro` redireciona para `/login?modo=cadastro` preservando `next` e `motivo`.
- `sitemap.ts` lista as rotas públicas; `robots.ts` bloqueia `/inicio`, `/admin`, `/api`, `/auth`, `/login`, `/cadastro`, `/recuperar-senha` e `/redefinir-senha`.
- Metadata, canonical, Open Graph e Twitter por página; `metadataBase` usa `NEXT_PUBLIC_SITE_URL`.

---

## Legado (`main/`)

- `main/` é mantido apenas como **backup local de referência** e **nunca é publicado** no deploy novo. Não há `main/vercel.json`, `config.js`, `config.js.example`, `generate-config.js` nem helpers da API do Google Drive.
- **Ação externa pendente:** revogar no Google Cloud Console a chave da API do Google Drive que estava commitada no legado. Se a chave já tiver sido compartilhada, verificar o uso no console.
- Bootstrap 5.3 (CSS/JS), CORS/embeds de Instagram/LinkedIn e `unavatar.io` não fazem parte do novo site.
- `main/` está ignorado pelo ESLint e pelo build do Next.js; aposente a pasta após o cutover validado.

---

## Checklist rápido de qualidade

```bash
npm run lint
npm run typecheck
npm run build
```

O workflow `.github/workflows/ci.yml` executa esses três passos (e `npm audit --audit-level=high` de forma informativa) em push/PR para `main`. O Dependabot (`.github/dependabot.yml`) abre PRs semanais agrupados para `npm` e `github-actions`.
