/* Pesquisa, "Meus tópicos", "Favoritos" e "Acompanhados". */
(function () {
  'use strict';
  const { h, params, pages, panel, pager, topicTable, crumbs } = window.ForumUI;
  const LISTS = { meus: 'Meus tópicos', favoritos: 'Favoritos', acompanhados: 'Acompanhados' };

  pages.pesquisa = async (main, me) => {
    const list = LISTS[params.get('lista')] ? params.get('lista') : '';
    if (list && !me) {
      location.href = `login.html?voltar=${encodeURIComponent('pesquisa.html?lista=' + list)}`;
      return;
    }
    const cats = await ForumAPI.categories();
    const result = await ForumAPI.topics({
      list, q: params.get('q'), author: params.get('autor'), categoryId: Number(params.get('categoria')),
      filter: params.get('filtro'), sort: params.get('ordem'), page: params.get('p')
    });
    const title = LISTS[list] || 'Pesquisa';
    const option = (name, v, t) => h('option', { value: v, selected: params.get(name) === String(v) }, t);

    main.append(crumbs([title]), h('h1', {}, title));
    if (!list) {
      main.append(h('form', { class: 'f-filters' },
        h('input', { type: 'search', name: 'q', value: params.get('q') || '', placeholder: 'Palavra, usuário ou tag', 'aria-label': 'Termo' }),
        h('input', { name: 'autor', value: params.get('autor') || '', placeholder: 'Autor do tópico', 'aria-label': 'Autor' }),
        h('select', { name: 'categoria', 'aria-label': 'Categoria' }, option('categoria', '', 'Todas as categorias'),
          cats.map((c) => option('categoria', c.id, c.parent_id ? `— ${c.name}` : c.name))),
        h('select', { name: 'filtro', 'aria-label': 'Respostas' }, option('filtro', '', 'Com ou sem respostas'),
          option('filtro', 'sem-respostas', 'Sem respostas'), option('filtro', 'com-respostas', 'Com respostas')),
        h('select', { name: 'ordem', 'aria-label': 'Ordem' }, option('ordem', 'recentes', 'Mais recentes'), option('ordem', 'antigos', 'Mais antigos')),
        h('button', { class: 'f-btn' }, 'Pesquisar')));
    }
    main.append(panel(`${result.total} tópico(s)`, topicTable(result.items, 'Nenhum tópico encontrado.')), pager(result) || '');
  };
})();
