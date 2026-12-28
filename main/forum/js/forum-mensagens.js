/* Página de discussão: mensagens, respostas, citações e ações. */
(function () {
  'use strict';
  const { h, params, pages, panel, pager, badges, userLink, date, roles, crumbs, run, flash } = window.ForumUI;
  const BB = window.ForumBB;

  pages.topico = async (main, me) => {
    const id = Number(params.get('id'));
    const wanted = Number(params.get('post'));
    const page = wanted ? await ForumAPI.pageOfPost(id, wanted) : params.get('p');
    const seen = `forum-visto-${id}`;
    const data = await ForumAPI.topic(id, page, !sessionStorage.getItem(seen));
    sessionStorage.setItem(seen, '1');
    const { topic, posts } = data;
    const cats = await ForumAPI.categories();

    const act = (fn) => () => run(async () => { await fn(); location.reload(); });
    const small = (label, onclick) => h('button', { type: 'button', class: 'f-tool', onclick }, label);
    let replyTo = null;
    const editor = BB.editor();
    const replyInfo = h('p', { class: 'f-muted', hidden: true });

    function setReply(post, quote) {
      replyTo = post.id;
      replyInfo.hidden = false;
      replyInfo.textContent = `Respondendo à mensagem #${post.id} de ${post.author.username}.`;
      if (quote) editor.area.value += `[quote=${post.author.username}]${post.body.replace(/\[quote[\s\S]*\[\/quote\]\n?/gi, '').trim().slice(0, 600)}[/quote]\n`;
      editor.area.focus();
    }

    function startEdit(post, box) {
      const edit = BB.editor(post.body);
      const title = post.isFirst ? h('input', { value: topic.title, maxlength: 120, 'aria-label': 'Título' }) : null;
      box.replaceChildren(h('form', {
        class: 'f-form f-form--wide',
        onsubmit: (e) => {
          e.preventDefault();
          run(async () => {
            await ForumAPI.editPost(post.id, edit.area.value, title ? title.value : undefined);
            location.reload();
          });
        }
      }, title, edit.element, h('div', {}, h('button', { class: 'f-btn' }, 'Salvar'), ' ', small('Cancelar', () => location.reload()))));
    }

    function message(post) {
      const a = post.author;
      const content = h('div', {}, BB.render(post.body));
      const canReply = data.canReply;
      return h('article', { class: `f-post${post.hidden ? ' f-post--hidden' : ''}`, id: `post-${post.id}` },
        h('div', { class: 'f-author' },
          a.avatar ? h('img', { src: a.avatar, alt: '', class: 'f-avatar', referrerpolicy: 'no-referrer' })
            : h('div', { class: 'f-avatar', 'aria-hidden': 'true' }, a.username.slice(0, 1).toUpperCase()),
          h('strong', {}, userLink(a)),
          h('div', { class: 'f-muted' }, roles[a.role]),
          a.created_at ? h('div', { class: 'f-muted' }, `Registro: ${new Date(a.created_at).toLocaleDateString('pt-BR')}`) : null,
          h('div', { class: 'f-muted' }, `Mensagens: ${a.posts}`)),
        h('div', { class: 'f-content' },
          h('div', { class: 'f-meta' }, h('span', {}, date(post.created_at), post.hidden ? ' · OCULTA' : ''),
            h('a', { href: `topico.html?id=${id}&post=${post.id}` }, `#${post.id}`)),
          post.reply_to ? h('div', { class: 'f-muted' }, 'Em resposta a ', h('a', { href: `topico.html?id=${id}&post=${post.reply_to}` }, `#${post.reply_to}`)) : null,
          content,
          post.edited_at ? h('div', { class: 'f-muted f-edited' }, `Editada por ${post.edited_by} em ${date(post.edited_at)}`) : null,
          a.signature ? h('div', { class: 'f-signature' }, BB.render(a.signature, ['b', 'i', 'u', 'url'])) : null,
          me ? h('div', { class: 'f-postactions' },
            canReply ? small('Citar', () => setReply(post, true)) : null,
            canReply ? small('Responder', () => setReply(post, false)) : null,
            post.canEdit ? small('Editar', () => startEdit(post, content)) : null,
            a.id !== me.id ? small('Denunciar', () => {
              const reason = prompt('Motivo da denúncia:');
              if (reason) run(async () => { await ForumAPI.report(post.id, reason); flash('Denúncia enviada à moderação.', true); });
            }) : null,
            data.canModerate && !post.isFirst ? small(post.hidden ? 'Reexibir' : 'Ocultar', act(() => ForumAPI.moderatePost(post.id, 'hide'))) : null,
            data.canModerate && !post.isFirst ? small('Excluir', () => {
              if (confirm(`Excluir definitivamente a mensagem #${post.id}?`)) act(() => ForumAPI.moderatePost(post.id, 'delete'))();
            }) : null) : null));
    }

    const moderation = [];
    if (data.canSolve) moderation.push(small(topic.solved ? 'Desmarcar resolvido' : 'Marcar resolvido', act(() => ForumAPI.moderateTopic(id, 'solved'))));
    if (data.canModerate) {
      const toggle = (key, on, off) => small(topic[key] ? off : on, act(() => ForumAPI.moderateTopic(id, key)));
      const move = h('select', {
        'aria-label': 'Mover tópico',
        onchange: (e) => { if (e.target.value) act(() => ForumAPI.moderateTopic(id, 'move', Number(e.target.value)))(); }
      }, h('option', { value: '' }, 'Mover para…'), cats.filter((c) => c.parent_id && c.id !== topic.category_id).map((c) => h('option', { value: c.id }, c.name)));
      moderation.push(toggle('pinned', 'Fixar', 'Desafixar'), toggle('locked', 'Fechar', 'Reabrir'),
        toggle('announcement', 'Tornar anúncio', 'Remover anúncio'), toggle('hidden', 'Ocultar tópico', 'Reexibir tópico'), move);
    }

    const tools = [small('Compartilhar', () => run(async () => {
      await navigator.clipboard.writeText(location.href.split('#')[0]);
      flash('Endereço do tópico copiado.', true);
    }))];
    if (me) {
      tools.push(
        small(data.bookmarked ? 'Remover dos favoritos' : 'Favoritar', act(() => ForumAPI.toggle('bookmark', id))),
        small(`${data.liked ? 'Descurtir' : 'Curtir'} (${data.likes})`, act(() => ForumAPI.toggle('like', id))),
        h('select', { 'aria-label': 'Acompanhamento', onchange: (e) => act(() => ForumAPI.subscribe(id, e.target.value))() },
          [['', 'Não acompanhar'], ['all', 'Acompanhar todas as respostas'], ['mentions', 'Só quando me mencionarem']]
            .map(([v, t]) => h('option', { value: v, selected: data.subscription === v }, t))));
    }

    const parent = cats.find((c) => c.id === (cats.find((x) => x.id === topic.category_id) || {}).parent_id);
    main.append(
      crumbs(...(parent ? [[parent.name, `categoria.html?id=${parent.id}`]] : []), [topic.category.name, `categoria.html?id=${topic.category_id}`], [topic.title]),
      h('h1', {}, badges(topic), topic.title),
      (topic.tags || []).length ? h('p', { class: 'f-muted' }, 'Tags: ', topic.tags.map((t) => [h('a', { href: `pesquisa.html?q=${encodeURIComponent(t)}` }, t), ' '])) : '',
      data.movedFrom ? h('p', { class: 'f-muted' }, `Movido de ${data.movedFrom}.`) : '',
      data.rules ? h('p', { class: 'f-rules' }, h('strong', {}, 'Regras: '), data.rules) : '',
      h('div', { class: 'f-toolbar' }, tools),
      moderation.length ? h('div', { class: 'f-toolbar' }, moderation) : '',
      pager(posts) || '',
      h('div', { class: 'f-panel' }, posts.items.map(message)),
      pager(posts) || '');

    if (data.canReply) {
      main.append(panel('Responder', h('form', {
        class: 'f-form f-form--wide',
        onsubmit: (e) => {
          e.preventDefault();
          run(async () => {
            const postId = await ForumAPI.reply(id, editor.area.value, replyTo);
            location.href = `topico.html?id=${id}&post=${postId}`;
          });
        }
      }, replyInfo, editor.element, h('button', { class: 'f-btn' }, 'Enviar resposta'))));
    } else {
      main.append(h('p', { class: 'f-rules' }, me ? 'Este tópico está fechado para respostas.'
        : h('a', { href: `login.html?voltar=${encodeURIComponent('topico.html?id=' + id)}` }, 'Entre para responder.')));
    }

    if (wanted) document.getElementById(`post-${wanted}`)?.scrollIntoView();
  };
})();
