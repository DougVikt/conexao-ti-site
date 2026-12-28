/*
 * Painel de moderação e administração.
 * No modo de teste as permissões são apenas no navegador; em produção elas
 * PRECISAM ser verificadas no banco (Supabase RLS e funções).
 */
(function () {
  'use strict';
  const { h, pages, panel, table, userLink, date, roles, run, flash } = window.ForumUI;

  async function start(main, me, title) {
    if (!me) {
      location.href = '../login.html';
      return null;
    }
    const data = await ForumAPI.adminData();
    main.append(h('h1', {}, title), h('nav', { class: 'f-toolbar', 'aria-label': 'Painel' },
      h('a', { href: 'index.html' }, 'Histórico'), h('a', { href: 'denuncias.html' }, 'Denúncias'),
      data.isStaff ? h('a', { href: 'usuarios.html' }, 'Usuários') : null,
      data.isAdmin ? h('a', { href: 'categorias.html' }, 'Fóruns') : null));
    return data;
  }

  const small = (label, onclick) => h('button', { type: 'button', class: 'f-tool', onclick }, label);
  const act = (fn) => () => run(async () => { await fn(); location.reload(); });

  pages['admin-inicio'] = async (main, me) => {
    const data = await start(main, me, 'Moderação');
    if (!data) return;
    const open = data.reports.filter((r) => r.status === 'aberta').length;
    main.append(h('p', {}, `Denúncias abertas: ${open}`),
      panel('Histórico de ações', table(['Data', 'Quem', 'Ação', 'Alvo'],
        data.logs.map((l) => [date(l.created_at), userLink(l.actor), l.action, l.target]), 'Nenhuma ação registrada.')));
  };

  pages['admin-denuncias'] = async (main, me) => {
    const data = await start(main, me, 'Denúncias');
    if (!data) return;
    main.append(panel('Denúncias', table(['Data', 'Por', 'Motivo', 'Mensagem', 'Situação'], data.reports.map((r) => [
      date(r.created_at), userLink(r.reporter), r.reason,
      h('div', {}, r.topic_id ? h('a', { href: `../topico.html?id=${r.topic_id}&post=${r.post_id}` }, `#${r.post_id}`) : null, h('div', { class: 'f-muted' }, r.excerpt)),
      r.status === 'aberta' ? small('Marcar como resolvida', act(() => ForumAPI.resolveReport(r.id))) : 'Resolvida'
    ]), 'Nenhuma denúncia.')));
  };

  pages['admin-usuarios'] = async (main, me) => {
    const data = await start(main, me, 'Usuários');
    if (!data) return;
    main.append(panel('Membros', table(['Usuário', 'Papel', 'Advertências', 'Ações'], data.users.map((u) => [
      h('div', {}, userLink(u), u.suspended ? h('span', { class: 'f-badge' }, 'Suspenso') : null,
        u.deletion_requested_at ? h('span', { class: 'f-badge' }, 'Pediu exclusão') : null),
      data.isAdmin && u.id !== me.id
        ? h('select', { 'aria-label': `Papel de ${u.username}`, onchange: (e) => act(() => ForumAPI.setRole(u.id, e.target.value))() },
          Object.entries(roles).map(([v, t]) => h('option', { value: v, selected: u.role === v }, t)))
        : roles[u.role],
      String(u.warnings),
      u.id === me.id ? '' : h('div', {},
        small('Advertir / suspender', () => {
          const reason = prompt(`Motivo para advertir ${u.username}:`);
          if (!reason) return;
          const days = prompt('Dias de suspensão (0 = só advertência):', '0');
          if (days !== null) act(() => ForumAPI.warn(u.id, reason, days))();
        }),
        data.isAdmin ? small('Remover conta', () => {
          if (confirm(`Remover a conta de ${u.username}? As mensagens ficam anonimizadas.`)) act(() => ForumAPI.removeAccount(u.id))();
        }) : null)
    ]))));
  };

  pages['admin-categorias'] = async (main, me) => {
    const data = await start(main, me, 'Categorias e fóruns');
    if (!data) return;
    if (!data.isAdmin) {
      flash('Ação restrita a administradores.');
      return;
    }
    const cats = await ForumAPI.categories();
    const box = h('div');

    function edit(c) {
      const input = (name, label, value, type) => h('label', { class: 'f-field' }, label, h('input', { name, type: type || 'text', value: value ?? '' }));
      const check = (name, label) => h('label', {}, h('input', { type: 'checkbox', name, checked: !!c[name] }), ` ${label}`);
      box.replaceChildren(panel(c.id ? `Editar: ${c.name}` : 'Novo fórum', h('form', {
        class: 'f-form f-form--wide',
        onsubmit: (e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.target));
          run(async () => {
            await ForumAPI.saveCategory(Object.assign(values, { id: c.id }));
            location.reload();
          });
        }
      },
      input('name', 'Nome', c.name), input('description', 'Descrição', c.description), input('rules', 'Regras', c.rules),
      h('label', { class: 'f-field' }, 'Categoria-pai', h('select', { name: 'parent_id' },
        h('option', { value: '' }, 'Nenhuma (categoria principal)'),
        cats.filter((x) => !x.parent_id && x.id !== c.id).map((x) => h('option', { value: x.id, selected: c.parent_id === x.id }, x.name)))),
      input('position', 'Ordem', c.position || 1, 'number'),
      input('moderator', 'Moderador designado (nome de usuário)', c.moderators && c.moderators[0] ? c.moderators[0].username : ''),
      h('div', { class: 'f-toolbar' }, check('hidden', 'Oculto'), check('archived', 'Arquivado'), check('staff_only', 'Só a equipe abre tópicos')),
      h('button', { class: 'f-btn' }, 'Salvar'))));
      box.scrollIntoView();
    }

    const ordered = cats.filter((c) => !c.parent_id).flatMap((a) => [a, ...cats.filter((c) => c.parent_id === a.id)]);
    main.append(h('p', {}, small('Novo fórum ou categoria', () => edit({}))), box,
      panel('Estrutura', table(['Nome', 'Ordem', 'Situação', 'Ações'], ordered.map((c) => [
        c.parent_id ? `— ${c.name}` : h('strong', {}, c.name), String(c.position),
        [c.hidden ? 'Oculto' : 'Visível', c.archived ? 'arquivado' : ''].filter(Boolean).join(', '),
        small('Editar', () => edit(c))
      ]))));
  };
})();
