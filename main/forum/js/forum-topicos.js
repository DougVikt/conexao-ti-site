/* Índice do fórum, página de categoria e criação de tópicos. */
(function () {
  'use strict';
  const { h, params, pages, panel, table, pager, topicTable, topicLink, userLink, date, crumbs, run } = window.ForumUI;

  function forumRows(forums) {
    return table(['Fórum', 'Tópicos', 'Mensagens', 'Última mensagem'], forums.map((c) => [
      h('div', {}, h('a', { href: `categoria.html?id=${c.id}` }, c.name),
        c.hidden ? h('span', { class: 'f-badge' }, 'Oculto') : null,
        c.archived ? h('span', { class: 'f-badge' }, 'Arquivado') : null,
        h('div', { class: 'f-muted' }, c.description)),
      String(c.topicCount), String(c.postCount),
      c.lastPost ? h('div', {}, topicLink(c.lastPost.topic_id, c.lastPost.title, c.lastPost.id),
        h('div', { class: 'f-muted' }, 'por ', userLink(c.lastPost.author), ` · ${date(c.lastPost.created_at)}`)) : h('span', { class: 'f-muted' }, 'Sem mensagens')
    ]));
  }

  pages.indice = async (main) => {
    const [cats, stats, recent] = await Promise.all([ForumAPI.categories(), ForumAPI.stats(), ForumAPI.topics({ size: 5 })]);
    main.append(h('h1', {}, 'Fórum Conexão TI'),
      h('p', { class: 'f-muted' }, 'Dúvidas, conhecimento, projetos e oportunidades para estudantes e interessados em TI.'));
    cats.filter((c) => !c.parent_id).forEach((area) => {
      main.append(panel(area.name, forumRows(cats.filter((c) => c.parent_id === area.id))));
    });
    main.append(
      panel('Tópicos recentes', topicTable(recent.items)),
      panel('Estatísticas da comunidade', h('p', { class: 'f-pad' },
        `Membros: ${stats.members} · Tópicos: ${stats.topics} · Mensagens: ${stats.posts} · Online: ${stats.online} · Último membro: `,
        userLink(stats.newest))));
  };

  pages.categoria = async (main, me) => {
    const cats = await ForumAPI.categories();
    const cat = cats.find((c) => c.id === Number(params.get('id')));
    if (!cat) throw new Error('Fórum não encontrado.');
    const parent = cats.find((c) => c.id === cat.parent_id);
    const children = cats.filter((c) => c.parent_id === cat.id);
    const result = await ForumAPI.topics({
      categoryId: cat.id, pinnedFirst: true, page: params.get('p'),
      filter: params.get('filtro'), sort: params.get('ordem')
    });

    const select = (name, label, options) => h('label', {}, label, ' ', h('select', { name },
      options.map(([v, t]) => h('option', { value: v, selected: params.get(name) === v }, t))));

    main.append(
      crumbs(...(parent ? [[parent.name, `categoria.html?id=${parent.id}`], [cat.name]] : [[cat.name]])),
      h('h1', {}, cat.name), h('p', { class: 'f-muted' }, cat.description),
      cat.rules ? h('p', { class: 'f-rules' }, h('strong', {}, 'Regras: '), cat.rules) : '',
      cat.moderators.length ? h('p', { class: 'f-muted' }, 'Moderadores: ', cat.moderators.map((m) => [userLink(m), ' '])) : '',
      children.length ? panel('Subfóruns', forumRows(children)) : '',
      h('div', { class: 'f-bar f-actions' },
        cat.canPost ? h('a', { class: 'f-btn', href: `criar-topico.html?categoria=${cat.id}` }, 'Novo tópico')
          : (!me ? h('a', { href: `login.html?voltar=${encodeURIComponent('categoria.html?id=' + cat.id)}` }, 'Entre para criar tópicos') : h('span')),
        h('form', { class: 'f-filters' },
          h('input', { type: 'hidden', name: 'id', value: cat.id }),
          select('filtro', 'Filtro', [['', 'Todos'], ['sem-respostas', 'Sem respostas'], ['com-respostas', 'Com respostas']]),
          select('ordem', 'Ordem', [['recentes', 'Mais recentes'], ['antigos', 'Mais antigos']]),
          h('button', { class: 'f-btn' }, 'Aplicar'))),
      panel('Tópicos', topicTable(result.items, 'Nenhum tópico neste fórum.')),
      pager(result) || '');
  };

  pages.criar = async (main, me) => {
    if (!me) {
      location.href = `login.html?voltar=${encodeURIComponent('criar-topico.html' + location.search)}`;
      return;
    }
    const cats = await ForumAPI.categories();
    const category = h('select', { name: 'categoryId', required: true },
      h('option', { value: '' }, 'Selecione…'),
      cats.filter((c) => !c.parent_id).map((area) => h('optgroup', { label: area.name },
        cats.filter((c) => c.parent_id === area.id && c.canPost)
          .map((c) => h('option', { value: c.id, selected: String(c.id) === params.get('categoria') }, c.name)))));
    const title = h('input', { name: 'title', required: true, minlength: 5, maxlength: 120 });
    const type = h('select', { name: 'type' }, [['discussao', 'Discussão'], ['duvida', 'Dúvida'], ['tutorial', 'Tutorial'], ['material', 'Compartilhamento de material'], ['projeto', 'Apresentação de projeto']]
      .map(([v, t]) => h('option', { value: v }, t)));
    const tags = h('input', { name: 'tags', maxlength: 160, placeholder: 'ex.: css, html' });
    const editor = window.ForumBB.editor();

    main.append(crumbs(['Novo tópico']), panel('Novo tópico', h('form', {
      class: 'f-form f-form--wide',
      onsubmit: (e) => {
        e.preventDefault();
        run(async () => {
          const id = await ForumAPI.createTopic({
            categoryId: Number(category.value), title: title.value, type: type.value, tags: tags.value, body: editor.area.value
          });
          location.href = `topico.html?id=${id}`;
        });
      }
    },
    h('label', { class: 'f-field' }, 'Fórum', category),
    h('label', { class: 'f-field' }, 'Título', title),
    h('label', { class: 'f-field' }, 'Tipo', type),
    h('label', { class: 'f-field' }, 'Tags (opcional, separadas por vírgula)', tags),
    editor.element,
    h('button', { class: 'f-btn' }, 'Publicar tópico'))));
  };
})();
