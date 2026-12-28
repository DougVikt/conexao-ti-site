/*
 * Utilidades de interface, cabeçalho e inicialização das páginas.
 * Todo conteúdo de usuário é inserido como TEXTO (nunca innerHTML), o que
 * evita XSS.
 */
(function () {
  'use strict';

  /* Cria elementos: h('a', { href: '...' }, 'texto', outroElemento) */
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === false || value === null || value === undefined) return;
      if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else el.setAttribute(key, value === true ? '' : value);
    });
    children.flat(Infinity).forEach((child) => {
      if (child !== null && child !== undefined && child !== false) el.append(child);
    });
    return el;
  }

  const params = new URLSearchParams(location.search);
  const base = () => (document.body.dataset.admin !== undefined ? '../' : '');
  const date = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  const roles = { member: 'Membro', moderator: 'Moderador', admin: 'Administrador' };

  const userLink = (u) => (u && u.id
    ? h('a', { href: `${base()}perfil.html?id=${u.id}` }, u.username)
    : h('span', { class: 'f-muted' }, u ? u.username : '—'));
  const topicLink = (topicId, label, postId) => h('a', {
    href: `${base()}topico.html?id=${topicId}${postId ? `&post=${postId}` : ''}`
  }, label);

  function flash(message, ok) {
    const box = document.getElementById('f-aviso');
    box.textContent = message;
    box.className = `f-alert ${ok ? 'f-alert--ok' : 'f-alert--erro'}`;
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest' });
  }

  /* Executa uma ação e mostra o erro (se houver) sem quebrar a página. */
  async function run(action) {
    try {
      await action();
      return true;
    } catch (error) {
      flash(error.message);
      return false;
    }
  }

  function panel(title, ...content) {
    return h('section', { class: 'f-panel' }, title ? h('h2', { class: 'f-head' }, title) : null, ...content);
  }

  function table(headers, rows, empty, extra) {
    return h('table', { class: extra ? `f-table ${extra}` : 'f-table' },
      h('thead', {}, h('tr', {}, headers.map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, rows.length
        ? rows.map((cells) => h('tr', {}, cells.map((c, i) => h('td', { 'data-label': headers[i] }, c))))
        : h('tr', {}, h('td', { colspan: headers.length, class: 'f-muted' }, empty || 'Nada por aqui ainda.'))));
  }

  /* Paginação tradicional: Primeira | Anterior | 1 2 3 | Próxima | Última */
  function pager(result) {
    if (result.pages < 2) return null;
    const link = (label, page, disabled) => {
      const q = new URLSearchParams(location.search);
      q.delete('post');
      q.set('p', page);
      return disabled ? h('span', {}, label) : h('a', { href: `?${q}` }, label);
    };
    const { page, pages } = result;
    const numbers = [];
    for (let n = Math.max(page - 2, 1); n <= Math.min(page + 2, pages); n++) {
      numbers.push(n === page ? h('strong', { 'aria-current': 'page' }, n) : link(n, n));
    }
    return h('nav', { class: 'f-pager', 'aria-label': 'Paginação' },
      link('Primeira', 1, page === 1), link('Anterior', page - 1, page === 1), numbers,
      link('Próxima', page + 1, page === pages), link('Última', pages, page === pages));
  }

  function badges(t) {
    return [['pinned', 'Fixado'], ['locked', 'Fechado'], ['announcement', 'Anúncio'], ['solved', 'Resolvido'], ['moved_from', 'Movido'], ['hidden', 'Oculto']]
      .filter(([key]) => t[key]).map(([, label]) => h('span', { class: 'f-badge' }, label));
  }

  function topicTable(items, empty) {
    return table(['Assunto', 'Autor', 'Respostas', 'Visualizações', 'Última mensagem'], items.map((t) => [
      h('div', {}, badges(t), topicLink(t.id, t.title),
        h('div', { class: 'f-muted' }, `por ${t.author.username} em ${t.category.name}`)),
      userLink(t.author), String(t.replies), String(t.views || 0),
      t.lastPost ? h('div', {}, userLink(t.lastPost.author), h('div', {}, topicLink(t.id, date(t.lastPost.created_at), t.lastPost.id))) : '—'
    ]), empty, 'f-topics');
  }

  function crumbs(...items) {
    return h('nav', { class: 'f-crumbs', 'aria-label': 'Você está em' },
      h('a', { href: `${base()}index.html` }, 'Fórum'),
      items.map(([label, href]) => [' » ', href ? h('a', { href }, label) : h('span', {}, label)]));
  }

  function header(me) {
    const b = base();
    const link = (href, label) => h('a', { href: b + href }, label);
    const account = me
      ? [link(`perfil.html?id=${me.id}`, `Meu perfil (${me.username})`),
        link('notificacoes.html', `Notificações (${me.unread})`),
        h('button', { type: 'button', class: 'f-linkbtn', onclick: async () => { await ForumAPI.logout(); location.href = `${b}index.html`; } }, 'Sair')]
      : [link('login.html', 'Entrar'), link('cadastro.html', 'Registrar-se')];

    return h('header', {},
      h('div', { class: 'f-top' }, h('div', { class: 'f-wrap f-bar' },
        h('a', { class: 'f-brand', href: `${b}../index.html` },
          h('img', { src: `${b}../img/logo-128.png`, alt: '', width: 28, height: 28 }), 'Conexão TI'),
        h('nav', { 'aria-label': 'Site' },
          link('../index.html', 'Início'), link('../biblioteca.html', 'Biblioteca'),
          link('../calendario.html', 'Calendário'), link('index.html', 'Fórum')),
        h('div', { class: 'f-account' }, account))),
      h('div', { class: 'f-sub' }, h('div', { class: 'f-wrap f-bar' },
        h('details', { class: 'f-menu', open: window.matchMedia('(min-width: 768px)').matches },
          h('summary', {}, 'Menu do fórum'),
          h('nav', { 'aria-label': 'Fórum' },
            link('index.html', 'Índice'), link('pesquisa.html?lista=meus', 'Meus tópicos'),
            link('pesquisa.html?lista=favoritos', 'Favoritos'), link('pesquisa.html?lista=acompanhados', 'Acompanhados'),
            link('membros.html', 'Membros'), link('pesquisa.html', 'Pesquisa'),
            me && (me.role !== 'member' || me.isModerator) ? link('admin/index.html', 'Moderação') : null)),
        h('form', { class: 'f-search', action: `${b}pesquisa.html`, role: 'search' },
          h('input', { type: 'search', name: 'q', placeholder: 'Buscar no fórum', 'aria-label': 'Buscar no fórum' }),
          h('button', { class: 'f-btn' }, 'Buscar')))),
      h('div', { class: 'f-test' }, h('div', { class: 'f-wrap' },
        h('strong', {}, 'MODO DE TESTE: '),
        'dados de um arquivo JSON, salvos só neste navegador. Não use senha real. Em produção será usado um banco de dados Supabase. ',
        h('button', { type: 'button', class: 'f-linkbtn', onclick: async () => { await ForumAPI.resetTestData(); location.reload(); } }, 'Restaurar dados'))));
  }

  const pages = {};
  window.ForumUI = { h, params, date, roles, userLink, topicLink, flash, run, panel, table, pager, badges, topicTable, crumbs, pages };

  document.addEventListener('DOMContentLoaded', () => run(async () => {
    const main = document.getElementById('f-main');
    const me = await ForumAPI.me();
    document.body.prepend(header(me));
    await pages[document.body.dataset.page](main, me);
  }));
})();
