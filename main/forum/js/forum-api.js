/*
 * ============================================================================
 *  CAMADA DE DADOS DO FÓRUM  —  SOMENTE PARA TESTES
 * ============================================================================
 *  Lê dados/forum-teste.json e guarda as alterações no localStorage DESTE
 *  navegador. Nada é compartilhado entre pessoas.
 *
 *  EM PRODUÇÃO ESTE ARQUIVO SERÁ REESCRITO PARA USAR UM BANCO DE DADOS
 *  SUPABASE. As páginas só conversam com o objeto `ForumAPI`, então basta
 *  manter os mesmos métodos (todos assíncronos) para trocar o backend.
 *
 *  Correspondência prevista: users → forum_profiles + Supabase Auth,
 *  categories → forum_categories, topics → forum_topics, posts → forum_posts,
 *  bookmarks → forum_bookmarks, subscriptions → forum_subscriptions,
 *  reactions → forum_reactions, notifications → forum_notifications,
 *  reports → forum_reports, warnings → forum_warnings,
 *  logs → forum_moderation_logs.
 *
 *  ATENÇÃO: as permissões verificadas aqui NÃO são segurança real (quem usa o
 *  navegador pode alterá-las). No Supabase elas precisam ser RLS e funções no
 *  servidor.
 * ============================================================================
 */
(function () {
  'use strict';

  const CFG = window.FORUM_CONFIG;
  const SESSION = CFG.chaveArmazenamento + ':sessao';
  const COLLECTIONS = ['bookmarks', 'subscriptions', 'reactions', 'notifications', 'reports', 'warnings', 'logs', 'categoryModerators'];
  let db = null;

  const now = () => new Date().toISOString();
  const fail = (msg) => { throw new Error(msg); };
  const nextId = (list) => list.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;

  async function load() {
    const saved = localStorage.getItem(CFG.chaveArmazenamento);
    if (saved) {
      db = JSON.parse(saved);
      return;
    }
    if (location.protocol === 'file:') {
      fail('O fórum em modo de teste precisa de um servidor local (ex.: "npx serve main"). Abrindo por duplo clique o navegador bloqueia o arquivo JSON.');
    }
    const res = await fetch((document.body.dataset.admin !== undefined ? '../' : '') + CFG.dadosDeTeste);
    if (!res.ok) fail('Não foi possível carregar os dados de teste.');
    db = await res.json();
    COLLECTIONS.forEach((key) => { db[key] = db[key] || []; });
    db.users.forEach((u) => { u.passwordHash = null; });
    save();
  }

  function save() {
    localStorage.setItem(CFG.chaveArmazenamento, JSON.stringify(db));
  }

  async function hash(text) {
    if (!window.crypto || !crypto.subtle) fail('Use o fórum em https ou localhost.');
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  /* ---------- Buscas internas e permissões ---------- */
  const userById = (id) => db.users.find((u) => u.id === id);
  const catById = (id) => db.categories.find((c) => c.id === id);
  const topicById = (id) => db.topics.find((t) => t.id === id);
  const postById = (id) => db.posts.find((p) => p.id === id);
  const current = () => userById(Number(localStorage.getItem(SESSION))) || null;

  const isStaff = (u) => !!u && (u.role === 'admin' || u.role === 'moderator');
  const isAdmin = (u) => !!u && u.role === 'admin';

  function canModerate(u, categoryId) {
    if (!u) return false;
    if (isStaff(u)) return true;
    const cat = catById(categoryId);
    return db.categoryModerators.some((m) => m.user_id === u.id &&
      (m.category_id === categoryId || (cat && m.category_id === cat.parent_id)));
  }

  function categoryHidden(cat) {
    if (!cat) return true;
    return !!cat.hidden || (cat.parent_id ? categoryHidden(catById(cat.parent_id)) : false);
  }

  const canSeeCategory = (u, cat) => !!cat && (!categoryHidden(cat) || canModerate(u, cat.id));
  const canSeeTopic = (u, t) => !!t && canSeeCategory(u, catById(t.category_id)) && (!t.hidden || canModerate(u, t.category_id));
  const visiblePosts = (u, t) => db.posts
    .filter((p) => p.topic_id === t.id && (!p.hidden || canModerate(u, t.category_id)))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);

  function requireUser() {
    const u = current();
    if (!u) fail('Entre na sua conta para continuar.');
    return u;
  }

  function requireActive() {
    const u = requireUser();
    if (u.suspended_until && u.suspended_until > now()) {
      fail('Sua conta está suspensa até ' + new Date(u.suspended_until).toLocaleString('pt-BR') + '.');
    }
    return u;
  }

  function requireAdmin() {
    const u = requireUser();
    if (!isAdmin(u)) fail('Ação restrita a administradores.');
    return u;
  }

  function log(actor, action, target) {
    db.logs.push({ id: nextId(db.logs), actor_id: actor.id, action, target, created_at: now() });
  }

  /* Limite de frequência (no Supabase: trigger ou função no servidor). */
  function rateLimit(list, userId, seconds, label) {
    const limit = Date.now() - seconds * 1000;
    if (list.some((i) => i.author_id === userId && Date.parse(i.created_at) > limit)) {
      fail(`Aguarde ${seconds} segundos antes de ${label} novamente.`);
    }
  }

  function text(value, min, max, label) {
    const v = String(value || '').trim();
    if (v.length < min || v.length > max) fail(`${label}: use de ${min} a ${max} caracteres.`);
    return v;
  }

  function webUrl(value) {
    const v = String(value || '').trim();
    if (v && !/^https?:\/\/[^\s"'<>]+$/i.test(v)) fail('O avatar deve ser um endereço http(s).');
    return v;
  }

  /* ---------- Montagem de objetos para a interface ---------- */
  function publicUser(u) {
    if (!u) return { id: 0, username: 'Conta removida', role: 'member', bio: '', signature: '', avatar: '', posts: 0 };
    return {
      id: u.id, username: u.username, role: u.role, bio: u.bio || '', signature: u.signature || '',
      avatar: u.avatar || '', created_at: u.created_at, last_seen_at: u.last_seen_at,
      suspended: !!(u.suspended_until && u.suspended_until > now()),
      posts: db.posts.filter((p) => p.author_id === u.id && !p.hidden).length
    };
  }

  function topicView(u, t) {
    const posts = visiblePosts(u, t);
    const last = posts[posts.length - 1];
    const cat = catById(t.category_id);
    return Object.assign({}, t, {
      author: publicUser(userById(t.author_id)),
      category: { id: cat.id, name: cat.name },
      replies: Math.max(posts.length - 1, 0),
      lastPost: last ? { id: last.id, created_at: last.created_at, author: publicUser(userById(last.author_id)) } : null
    });
  }

  function paginate(list, page, size) {
    const pages = Math.max(Math.ceil(list.length / size), 1);
    const p = Math.min(Math.max(Number(page) || 1, 1), pages);
    return { items: list.slice((p - 1) * size, p * size), page: p, pages, total: list.length };
  }

  function notify(userId, type, topic, postId, actorId) {
    if (userId === actorId || !canSeeTopic(userById(userId), topic)) return;
    if (db.notifications.some((n) => n.user_id === userId && n.post_id === postId)) return;
    db.notifications.push({ id: nextId(db.notifications), user_id: userId, type, topic_id: topic.id, post_id: postId, actor_id: actorId, read: false, created_at: now() });
  }

  function notifyPost(topic, post) {
    const mentioned = new Set((post.body.match(/@[\w.-]{3,24}/g) || []).map((m) => m.slice(1).replace(/\.+$/, '').toLowerCase()));
    db.users.filter((u) => mentioned.has(u.username.toLowerCase()))
      .forEach((u) => notify(u.id, 'mencao', topic, post.id, post.author_id));
    const replied = post.reply_to && postById(post.reply_to);
    if (replied) notify(replied.author_id, 'resposta', topic, post.id, post.author_id);
    db.subscriptions.filter((s) => s.topic_id === topic.id && s.mode === 'all')
      .forEach((s) => notify(s.user_id, 'acompanhado', topic, post.id, post.author_id));
  }

  function canEdit(u, post) {
    const t = topicById(post.topic_id);
    if (!u) return false;
    if (canModerate(u, t.category_id)) return true;
    return post.author_id === u.id && !t.locked && !post.hidden &&
      Date.now() - Date.parse(post.created_at) < CFG.horasParaEditar * 3600000;
  }

  const methods = {
    /* ---------- Sessão e contas (no Supabase: Supabase Auth) ---------- */
    async me() {
      const u = current();
      if (!u) return null;
      return Object.assign(publicUser(u), {
        email: u.email,
        unread: db.notifications.filter((n) => n.user_id === u.id && !n.read).length
      });
    },

    async register({ username, email, password }) {
      username = String(username || '').trim();
      email = String(email || '').trim().toLowerCase();
      if (!/^[A-Za-z0-9_.-]{3,24}$/.test(username)) fail('Nome de usuário: 3 a 24 letras, números, ponto, hífen ou sublinhado.');
      if (!/^\S+@\S+\.\S+$/.test(email)) fail('E-mail inválido.');
      if (String(password || '').length < 8) fail('A senha precisa de pelo menos 8 caracteres.');
      if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase() || u.email === email)) {
        fail('Nome de usuário ou e-mail já cadastrado.');
      }
      db.users.push({
        id: nextId(db.users), username, email, passwordHash: await hash(password), role: 'member',
        bio: '', signature: '', avatar: '', created_at: now(), confirmed: false
      });
    },

    /* Simulação: no Supabase a confirmação chega por e-mail. */
    async confirmEmail(email) {
      const u = db.users.find((x) => x.email === String(email).trim().toLowerCase());
      if (u) u.confirmed = true;
    },

    async login(email, password) {
      const u = db.users.find((x) => x.email === String(email || '').trim().toLowerCase());
      const ok = u && (u.passwordHash ? u.passwordHash === await hash(password) : password === db.senhaDeTeste);
      if (!ok) fail('E-mail ou senha incorretos.');
      if (!u.confirmed) fail('Confirme seu e-mail antes de entrar.');
      u.last_seen_at = now();
      localStorage.setItem(SESSION, u.id);
    },

    /* Simulação: no Supabase a recuperação usa um link enviado por e-mail. */
    async resetPassword(email, password) {
      if (String(password || '').length < 8) fail('A senha precisa de pelo menos 8 caracteres.');
      const u = db.users.find((x) => x.email === String(email || '').trim().toLowerCase());
      if (u) u.passwordHash = await hash(password);
    },

    async logout() { localStorage.removeItem(SESSION); },

    async resetTestData() {
      localStorage.removeItem(CFG.chaveArmazenamento);
      localStorage.removeItem(SESSION);
      db = null;
    },

    /* ---------- Categorias e índice ---------- */
    async categories() {
      const u = current();
      return db.categories.filter((c) => canSeeCategory(u, c))
        .sort((a, b) => a.position - b.position || a.id - b.id)
        .map((c) => {
          const topics = db.topics.filter((t) => t.category_id === c.id && canSeeTopic(u, t));
          const posts = topics.flatMap((t) => visiblePosts(u, t));
          const last = posts.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)[0];
          return Object.assign({}, c, {
            topicCount: topics.length,
            postCount: posts.length,
            canPost: !!u && !c.archived && !!c.parent_id && (!c.staff_only || canModerate(u, c.id)),
            moderators: db.categoryModerators.filter((m) => m.category_id === c.id).map((m) => publicUser(userById(m.user_id))),
            lastPost: last ? { id: last.id, topic_id: last.topic_id, title: topicById(last.topic_id).title, created_at: last.created_at, author: publicUser(userById(last.author_id)) } : null
          });
        });
    },

    async stats() {
      const u = current();
      if (u) u.last_seen_at = now();
      const topics = db.topics.filter((t) => canSeeTopic(null, t));
      const newest = db.users.filter((x) => x.confirmed).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      const online = Date.now() - 5 * 60000;
      return {
        members: db.users.filter((x) => x.confirmed).length,
        topics: topics.length,
        posts: topics.reduce((sum, t) => sum + visiblePosts(null, t).length, 0),
        online: db.users.filter((x) => Date.parse(x.last_seen_at) > online).length,
        newest: newest ? publicUser(newest) : null
      };
    },

    /* ---------- Listagem e busca de tópicos ---------- */
    async topics(o = {}) {
      const u = current();
      const q = String(o.q || '').trim().toLowerCase();
      const author = String(o.author || '').trim().toLowerCase();
      const mine = { favoritos: db.bookmarks, acompanhados: db.subscriptions }[o.list];
      if (o.list && !u) fail('Entre na sua conta para ver esta lista.');
      let list = db.topics.filter((t) => canSeeTopic(u, t)).map((t) => topicView(u, t));
      list = list.filter((t) => {
        const cat = catById(t.category_id);
        if (o.categoryId && t.category_id !== o.categoryId && cat.parent_id !== o.categoryId) return false;
        if (o.list === 'meus' && t.author_id !== u.id) return false;
        if (mine && !mine.some((m) => m.user_id === u.id && m.topic_id === t.id)) return false;
        if (author && t.author.username.toLowerCase() !== author) return false;
        if (o.filter === 'sem-respostas' && t.replies > 0) return false;
        if (o.filter === 'com-respostas' && t.replies === 0) return false;
        if (!q) return true;
        const posts = visiblePosts(u, t);
        return [t.title, cat.name, t.author.username, (t.tags || []).join(' ')]
          .concat(posts.map((p) => p.body), posts.map((p) => publicUser(userById(p.author_id)).username))
          .some((s) => s.toLowerCase().includes(q));
      });
      const date = (t) => (t.lastPost ? t.lastPost.created_at : t.created_at);
      list.sort((a, b) => {
        if (o.pinnedFirst && !!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return o.sort === 'antigos' ? a.created_at.localeCompare(b.created_at) : date(b).localeCompare(date(a));
      });
      return paginate(list, o.page, o.size || CFG.topicosPorPagina);
    },

    async topic(id, page, countView) {
      const u = current();
      const t = topicById(id);
      if (!canSeeTopic(u, t)) fail('Tópico não encontrado.');
      if (countView) t.views = (t.views || 0) + 1;
      const result = paginate(visiblePosts(u, t), page, CFG.mensagensPorPagina);
      const mine = (list) => !!u && list.some((i) => i.user_id === u.id && i.topic_id === t.id);
      const sub = u && db.subscriptions.find((s) => s.user_id === u.id && s.topic_id === t.id);
      result.items = result.items.map((p) => {
        const author = userById(p.author_id);
        return Object.assign({}, p, { author: publicUser(author), canEdit: canEdit(u, p), isFirst: db.posts.find((x) => x.topic_id === t.id).id === p.id });
      });
      return {
        topic: topicView(u, t),
        posts: result,
        movedFrom: t.moved_from ? (catById(t.moved_from) || {}).name : null,
        rules: catById(t.category_id).rules || '',
        canModerate: canModerate(u, t.category_id),
        canReply: !!u && (!t.locked || canModerate(u, t.category_id)) && !catById(t.category_id).archived,
        canSolve: !!u && (u.id === t.author_id || canModerate(u, t.category_id)),
        bookmarked: mine(db.bookmarks),
        liked: mine(db.reactions),
        likes: db.reactions.filter((r) => r.topic_id === t.id).length,
        subscription: sub ? sub.mode : ''
      };
    },

    /* Página em que uma mensagem aparece (links de "última mensagem"). */
    async pageOfPost(topicId, postId) {
      const t = topicById(topicId);
      if (!canSeeTopic(current(), t)) return 1;
      const index = visiblePosts(current(), t).findIndex((p) => p.id === postId);
      return index < 0 ? 1 : Math.floor(index / CFG.mensagensPorPagina) + 1;
    },

    /* ---------- Publicação ---------- */
    async createTopic({ categoryId, title, body, type, tags }) {
      const u = requireActive();
      const cat = catById(categoryId);
      if (!cat || !cat.parent_id || cat.archived || !canSeeCategory(u, cat)) fail('Escolha um fórum válido.');
      if (cat.staff_only && !canModerate(u, cat.id)) fail('Somente a equipe abre tópicos neste fórum.');
      title = text(title, 5, 120, 'Título');
      body = text(body, 2, 20000, 'Mensagem');
      rateLimit(db.topics, u.id, 30, 'criar outro tópico');
      const list = String(tags || '').split(',').map((s) => s.trim().toLowerCase().slice(0, 30)).filter(Boolean).slice(0, 5);
      const t = { id: nextId(db.topics), category_id: cat.id, author_id: u.id, title, type: type || 'discussao', tags: list, views: 0, announcement: cat.id === 11, created_at: now(), updated_at: now() };
      db.topics.push(t);
      const post = { id: nextId(db.posts), topic_id: t.id, author_id: u.id, body, created_at: t.created_at };
      db.posts.push(post);
      db.subscriptions.push({ user_id: u.id, topic_id: t.id, mode: 'all' });
      notifyPost(t, post);
      return t.id;
    },

    async reply(topicId, body, replyTo) {
      const u = requireActive();
      const t = topicById(topicId);
      if (!canSeeTopic(u, t)) fail('Tópico não encontrado.');
      if (t.locked && !canModerate(u, t.category_id)) fail('Este tópico está fechado.');
      if (catById(t.category_id).archived) fail('Este fórum está arquivado.');
      body = text(body, 2, 20000, 'Mensagem');
      rateLimit(db.posts, u.id, 10, 'enviar outra mensagem');
      const ref = replyTo && postById(replyTo);
      const post = { id: nextId(db.posts), topic_id: t.id, author_id: u.id, body, reply_to: ref && ref.topic_id === t.id ? ref.id : null, created_at: now() };
      db.posts.push(post);
      notifyPost(t, post);
      return post.id;
    },

    async editPost(postId, body, title) {
      const u = requireActive();
      const p = postById(postId);
      if (!p || !canEdit(u, p)) fail('Você não pode editar esta mensagem.');
      p.body = text(body, 2, 20000, 'Mensagem');
      if (title !== undefined) topicById(p.topic_id).title = text(title, 5, 120, 'Título');
      p.edited_at = now();
      p.edited_by = u.username;
      if (p.author_id !== u.id) log(u, 'editar mensagem', `#${p.id}`);
    },

    /* ---------- Interações ---------- */
    async toggle(kind, topicId) {
      const u = requireUser();
      const list = kind === 'like' ? db.reactions : db.bookmarks;
      const i = list.findIndex((x) => x.user_id === u.id && x.topic_id === topicId);
      if (i >= 0) list.splice(i, 1);
      else list.push({ user_id: u.id, topic_id: topicId });
    },

    async subscribe(topicId, mode) {
      const u = requireUser();
      db.subscriptions = db.subscriptions.filter((s) => !(s.user_id === u.id && s.topic_id === topicId));
      if (mode === 'all' || mode === 'mentions') db.subscriptions.push({ user_id: u.id, topic_id: topicId, mode });
    },

    async report(postId, reason) {
      const u = requireActive();
      const p = postById(postId);
      if (!p || !canSeeTopic(u, topicById(p.topic_id))) fail('Mensagem não encontrada.');
      if (db.reports.some((r) => r.post_id === postId && r.reporter_id === u.id && r.status === 'aberta')) fail('Você já denunciou esta mensagem.');
      db.reports.push({ id: nextId(db.reports), post_id: postId, reporter_id: u.id, reason: text(reason, 5, 500, 'Motivo'), status: 'aberta', created_at: now() });
    },

    async notifications() {
      const u = requireUser();
      return db.notifications.filter((n) => n.user_id === u.id && canSeeTopic(u, topicById(n.topic_id)))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((n) => Object.assign({}, n, { title: topicById(n.topic_id).title, actor: publicUser(userById(n.actor_id)) }));
    },

    async markNotificationsRead() {
      const u = requireUser();
      db.notifications.filter((n) => n.user_id === u.id).forEach((n) => { n.read = true; });
    },

    /* ---------- Perfis ---------- */
    async members(q, page) {
      const s = String(q || '').trim().toLowerCase();
      const list = db.users.filter((u) => u.confirmed && u.username.toLowerCase().includes(s))
        .sort((a, b) => a.username.localeCompare(b.username)).map(publicUser);
      return paginate(list, page, 20);
    },

    async profile(id) {
      const viewer = current();
      const u = userById(id);
      if (!u) fail('Membro não encontrado.');
      const recent = db.posts.filter((p) => p.author_id === id && !p.hidden && canSeeTopic(viewer, topicById(p.topic_id)))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10)
        .map((p) => ({ id: p.id, topic_id: p.topic_id, title: topicById(p.topic_id).title, created_at: p.created_at }));
      return { user: publicUser(u), recent };
    },

    async saveProfile({ bio, signature, avatar }) {
      const u = requireUser();
      u.signature = text(signature, 0, CFG.limiteAssinatura, 'Assinatura');
      u.bio = text(bio, 0, 500, 'Biografia');
      u.avatar = webUrl(avatar);
    },

    async requestDeletion() {
      const u = requireUser();
      u.deletion_requested_at = now();
      log(u, 'pedido de exclusão de conta', u.username);
    },

    /* ---------- Moderação ---------- */
    async moderateTopic(topicId, action, value) {
      const u = requireActive();
      const t = topicById(topicId);
      if (!t) fail('Tópico não encontrado.');
      const authorSolving = action === 'solved' && t.author_id === u.id;
      if (!authorSolving && !canModerate(u, t.category_id)) fail('Sem permissão para moderar este fórum.');
      if (['pinned', 'locked', 'solved', 'hidden', 'announcement'].includes(action)) {
        t[action] = !t[action];
      } else if (action === 'move') {
        const dest = catById(value);
        if (!dest || !dest.parent_id || !canModerate(u, dest.id)) fail('Destino inválido.');
        if (dest.id === t.category_id) return;
        t.moved_from = t.category_id;
        t.category_id = dest.id;
      } else fail('Ação desconhecida.');
      log(u, `tópico: ${action} = ${t[action] !== undefined ? t[action] : value}`, `#${t.id} ${t.title}`);
    },

    async moderatePost(postId, action) {
      const u = requireActive();
      const p = postById(postId);
      const t = p && topicById(p.topic_id);
      if (!t || !canModerate(u, t.category_id)) fail('Sem permissão para moderar.');
      const first = db.posts.find((x) => x.topic_id === t.id).id === p.id;
      if (first) fail('A primeira mensagem faz parte do tópico: oculte o tópico inteiro.');
      if (action === 'hide') p.hidden = !p.hidden;
      else if (action === 'delete') {
        db.posts = db.posts.filter((x) => x.id !== p.id);
        db.posts.forEach((x) => { if (x.reply_to === p.id) x.reply_to = null; });
        db.reports.forEach((r) => { if (r.post_id === p.id) r.status = 'resolvida'; });
      } else fail('Ação desconhecida.');
      log(u, action === 'delete' ? 'excluir mensagem' : (p.hidden ? 'ocultar mensagem' : 'reexibir mensagem'), `#${p.id}`);
    },

    async adminData() {
      const u = requireUser();
      const reports = db.reports.filter((r) => {
        const p = postById(r.post_id);
        return p ? canModerate(u, topicById(p.topic_id).category_id) : isStaff(u);
      });
      if (!isStaff(u) && !db.categoryModerators.some((m) => m.user_id === u.id)) fail('Área restrita à moderação.');
      return {
        isAdmin: isAdmin(u),
        isStaff: isStaff(u),
        reports: reports.slice().reverse().map((r) => {
          const p = postById(r.post_id);
          return Object.assign({}, r, { reporter: publicUser(userById(r.reporter_id)), topic_id: p && p.topic_id, excerpt: p ? p.body.slice(0, 200) : '(mensagem excluída)' });
        }),
        logs: isStaff(u) ? db.logs.slice(-50).reverse().map((l) => Object.assign({}, l, { actor: publicUser(userById(l.actor_id)) })) : [],
        users: isStaff(u) ? db.users.map((x) => Object.assign(publicUser(x), {
          deletion_requested_at: x.deletion_requested_at,
          warnings: db.warnings.filter((w) => w.user_id === x.id).length
        })) : []
      };
    },

    async resolveReport(id) {
      const u = requireActive();
      const r = db.reports.find((x) => x.id === id);
      const p = r && postById(r.post_id);
      if (!r || !(p ? canModerate(u, topicById(p.topic_id).category_id) : isStaff(u))) fail('Sem permissão.');
      r.status = 'resolvida';
      log(u, 'resolver denúncia', `#${r.id}`);
    },

    async warn(userId, reason, days) {
      const u = requireActive();
      const target = userById(userId);
      const rank = { member: 0, moderator: 1, admin: 2 };
      if (!isStaff(u) || !target || rank[target.role] >= rank[u.role]) fail('Sem permissão para advertir este membro.');
      reason = text(reason, 5, 500, 'Motivo');
      const n = Math.max(Math.min(Number(days) || 0, 365), 0);
      if (n) target.suspended_until = new Date(Date.now() + n * 86400000).toISOString();
      db.warnings.push({ id: nextId(db.warnings), user_id: target.id, moderator_id: u.id, reason, days: n, created_at: now() });
      log(u, n ? `suspensão de ${n} dia(s)` : 'advertência', target.username);
    },

    /* Remove o e-mail e a senha, mas preserva as mensagens (anonimizadas). */
    async removeAccount(userId) {
      const u = requireAdmin();
      if (userId === u.id) fail('Você não pode remover a própria conta.');
      db.users = db.users.filter((x) => x.id !== userId);
      db.categoryModerators = db.categoryModerators.filter((m) => m.user_id !== userId);
      log(u, 'remover conta', `#${userId}`);
    },

    async setRole(userId, role) {
      const u = requireAdmin();
      const target = userById(userId);
      if (!target || !['member', 'moderator', 'admin'].includes(role)) fail('Dados inválidos.');
      if (target.id === u.id) fail('Você não pode alterar o próprio papel.');
      target.role = role;
      log(u, `papel: ${role}`, target.username);
    },

    async saveCategory(data) {
      const u = requireAdmin();
      const parent = data.parent_id ? catById(Number(data.parent_id)) : null;
      if (data.parent_id && (!parent || parent.parent_id || parent.id === data.id)) fail('Categoria-pai inválida.');
      let cat = data.id ? catById(data.id) : null;
      if (cat && parent && db.categories.some((c) => c.parent_id === cat.id)) fail('Uma categoria com fóruns não pode virar subfórum.');
      if (cat && !parent && db.topics.some((t) => t.category_id === cat.id)) fail('Um fórum com tópicos não pode virar categoria principal.');
      const fields = {
        name: text(data.name, 3, 60, 'Nome'),
        description: text(data.description, 0, 200, 'Descrição'),
        rules: text(data.rules, 0, 1000, 'Regras'),
        parent_id: parent ? parent.id : null,
        position: Number(data.position) || 1,
        hidden: !!data.hidden, archived: !!data.archived, staff_only: !!data.staff_only
      };
      const moderator = String(data.moderator || '').trim().toLowerCase();
      const found = moderator && db.users.find((x) => x.username.toLowerCase() === moderator);
      if (moderator && !found) fail('Moderador não encontrado.');
      if (cat) Object.assign(cat, fields);
      else db.categories.push(cat = Object.assign({ id: nextId(db.categories) }, fields));
      if (data.moderator !== undefined) {
        db.categoryModerators = db.categoryModerators.filter((m) => m.category_id !== cat.id);
        if (found) db.categoryModerators.push({ category_id: cat.id, user_id: found.id });
      }
      log(u, data.id ? 'editar fórum' : 'criar fórum', cat.name);
    }
  };

  /* Toda chamada carrega o JSON, executa e grava. Em caso de erro nada é salvo. */
  window.ForumAPI = {};
  Object.keys(methods).forEach((name) => {
    window.ForumAPI[name] = async (...args) => {
      await load();
      const result = await methods[name](...args);
      if (db) save();
      return result;
    };
  });
})();
