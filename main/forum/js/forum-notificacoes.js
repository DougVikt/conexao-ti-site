/* Notificações. Em produção, o Supabase Realtime pode atualizá-las ao vivo. */
(function () {
  'use strict';
  const { h, pages, panel, table, topicLink, userLink, date, crumbs, run } = window.ForumUI;
  const TYPES = { mencao: 'mencionou você', resposta: 'respondeu sua mensagem', acompanhado: 'respondeu um tópico acompanhado' };

  pages.notificacoes = async (main, me) => {
    if (!me) {
      location.href = 'login.html?voltar=notificacoes.html';
      return;
    }
    const list = await ForumAPI.notifications();
    main.append(crumbs(['Notificações']), h('h1', {}, 'Notificações'),
      h('p', {}, h('button', {
        type: 'button', class: 'f-btn',
        onclick: () => run(async () => { await ForumAPI.markNotificationsRead(); location.reload(); })
      }, 'Marcar todas como lidas')),
      panel('Avisos', table(['Aviso', 'Data'], list.map((n) => [
        h('div', {}, n.read ? null : h('span', { class: 'f-badge' }, 'Nova'), userLink(n.actor), ` ${TYPES[n.type]}: `, topicLink(n.topic_id, n.title, n.post_id)),
        date(n.created_at)
      ]), 'Nenhuma notificação.')));
  };
})();
