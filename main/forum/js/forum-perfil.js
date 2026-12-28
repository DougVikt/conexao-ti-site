/* Perfil público e lista de membros. */
(function () {
  'use strict';
  const { h, params, pages, panel, table, pager, userLink, topicLink, date, roles, crumbs, run, flash } = window.ForumUI;

  pages.perfil = async (main, me) => {
    const id = Number(params.get('id')) || (me && me.id);
    if (!id) {
      location.href = 'login.html?voltar=perfil.html';
      return;
    }
    const { user, recent } = await ForumAPI.profile(id);
    main.append(crumbs(['Membros', 'membros.html'], [user.username]), h('h1', {}, user.username),
      panel('Perfil', h('div', { class: 'f-pad' },
        user.avatar ? h('img', { src: user.avatar, alt: '', class: 'f-avatar', referrerpolicy: 'no-referrer' }) : null,
        h('p', {}, `${roles[user.role]}${user.suspended ? ' (suspenso)' : ''} · Registro: ${date(user.created_at)} · Mensagens: ${user.posts} · Última atividade: ${date(user.last_seen_at)}`),
        h('p', {}, user.bio || 'Sem biografia.'),
        user.signature ? h('div', { class: 'f-signature' }, window.ForumBB.render(user.signature, ['b', 'i', 'u', 'url'])) : null)),
      panel('Mensagens recentes', table(['Tópico', 'Data'], recent.map((p) => [topicLink(p.topic_id, p.title, p.id), date(p.created_at)]))));

    if (!me || me.id !== id) return;
    const bio = h('textarea', { rows: 3, maxlength: 500 });
    bio.value = user.bio;
    const signature = h('textarea', { rows: 2, maxlength: window.FORUM_CONFIG.limiteAssinatura });
    signature.value = user.signature;
    const avatar = h('input', { type: 'url', value: user.avatar, placeholder: 'https://…' });
    main.append(panel('Editar meu perfil', h('form', {
      class: 'f-form f-form--wide',
      onsubmit: (e) => {
        e.preventDefault();
        run(async () => {
          await ForumAPI.saveProfile({ bio: bio.value, signature: signature.value, avatar: avatar.value });
          location.reload();
        });
      }
    },
    h('label', { class: 'f-field' }, 'Biografia', bio),
    h('label', { class: 'f-field' }, 'Assinatura', signature),
    h('label', { class: 'f-field' }, 'Endereço da imagem do avatar', avatar),
    h('button', { class: 'f-btn' }, 'Salvar'))),
    h('p', {}, h('button', {
      type: 'button', class: 'f-linkbtn',
      onclick: () => run(async () => {
        await ForumAPI.requestDeletion();
        flash('Pedido de exclusão registrado para a administração.', true);
      })
    }, 'Solicitar exclusão da minha conta e dados')));
  };

  pages.membros = async (main) => {
    const result = await ForumAPI.members(params.get('q'), params.get('p'));
    main.append(crumbs(['Membros']), h('h1', {}, 'Membros'),
      h('form', { class: 'f-filters' },
        h('input', { type: 'search', name: 'q', value: params.get('q') || '', placeholder: 'Nome de usuário', 'aria-label': 'Nome de usuário' }),
        h('button', { class: 'f-btn' }, 'Filtrar')),
      panel('Lista de membros', table(['Usuário', 'Nível', 'Registro', 'Mensagens'],
        result.items.map((u) => [userLink(u), roles[u.role], date(u.created_at), String(u.posts)]))),
      pager(result) || '');
  };
})();
