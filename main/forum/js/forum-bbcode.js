/*
 * BBCode seguro e editor de mensagens.
 * O texto é convertido direto em nós do DOM: HTML digitado pelo usuário
 * aparece como texto e nunca é executado.
 */
(function () {
  'use strict';
  const { h } = window.ForumUI;

  const SIMPLE = { b: 'strong', i: 'em', u: 'u', list: 'ul' };
  const LANGS = ['javascript', 'python', 'java', 'html', 'css', 'sql'];
  const TOKEN = /\[code(?:=(\w+))?\]([\s\S]*?)\[\/code\]|\[img\]\s*(https?:\/\/[^\s\[\]"'<>]+)\s*\[\/img\]|\[(\/?)(b|i|u|list|quote|url)(?:=([^\]\n]*))?\]|\[\*\]/gi;
  const safeUrl = (v) => /^https?:\/\/[^\s"'<>]+$/i.test(v || '');

  function codeBlock(lang, content) {
    const code = h('code', { class: LANGS.includes(lang) ? `language-${lang}` : null }, content.replace(/^\n/, ''));
    if (window.hljs && LANGS.includes(lang)) window.hljs.highlightElement(code);
    return h('pre', {}, code);
  }

  /* `allowed` limita as tags (usado nas assinaturas). */
  function render(source, allowed) {
    const root = h('div', { class: 'f-body' });
    const stack = [{ tag: '', el: root }];
    const top = () => stack[stack.length - 1];
    const add = (node) => top().el.append(node);
    const text = String(source || '');
    let last = 0;
    let match;
    TOKEN.lastIndex = 0;
    const can = (tag) => !allowed || allowed.includes(tag);

    while ((match = TOKEN.exec(text))) {
      if (match.index > last) add(text.slice(last, match.index));
      last = TOKEN.lastIndex;
      const [raw, lang, code, img, closing, name, arg] = match;
      const tag = (name || '').toLowerCase();

      if (code !== undefined && can('code')) add(codeBlock((lang || '').toLowerCase(), code));
      else if (img && can('img')) add(h('img', { src: img, alt: 'imagem enviada pelo usuário', loading: 'lazy', referrerpolicy: 'no-referrer' }));
      else if (raw === '[*]' && top().tag === 'li') {
        stack.pop();
        const li = h('li');
        add(li);
        stack.push({ tag: 'li', el: li });
      } else if (raw === '[*]' && top().tag === 'list') {
        const li = h('li');
        add(li);
        stack.push({ tag: 'li', el: li });
      } else if (tag && !closing && can(tag) && stack.length < 12) {
        let el;
        if (tag === 'quote') el = h('blockquote', {}, arg ? h('cite', {}, `${arg} escreveu:`) : null);
        else if (tag === 'url') el = safeUrl(arg) ? h('a', { href: arg, target: '_blank', rel: 'noopener noreferrer nofollow ugc' }) : h('span');
        else el = h(SIMPLE[tag]);
        add(el);
        stack.push({ tag, el, bare: tag === 'url' && !arg });
      } else if (tag && closing && stack.some((s) => s.tag === tag)) {
        while (top().tag !== tag) stack.pop();
        const done = stack.pop();
        const address = done.el.textContent.trim();
        if (done.bare && safeUrl(address)) {
          done.el.replaceWith(h('a', { href: address, target: '_blank', rel: 'noopener noreferrer nofollow ugc' }, address));
        }
      } else add(raw);
    }
    if (last < text.length) add(text.slice(last));
    return root;
  }

  function editor(initial) {
    const area = h('textarea', { rows: 8, maxlength: 20000, required: true, 'aria-label': 'Mensagem' });
    area.value = initial || '';
    const preview = h('div', { class: 'f-preview', hidden: true });

    function wrap(open, close) {
      const { selectionStart: a, selectionEnd: b, value } = area;
      area.value = value.slice(0, a) + open + value.slice(a, b) + close + value.slice(b);
      area.focus();
      area.setSelectionRange(a + open.length, b + open.length);
    }
    const button = (label, title, fn) => h('button', { type: 'button', class: 'f-tool', title, 'aria-label': title, onclick: fn }, label);
    const langSelect = h('select', {
      'aria-label': 'Inserir bloco de código',
      onchange: (e) => { if (e.target.value) wrap(`[code=${e.target.value}]\n`, '\n[/code]'); e.target.value = ''; }
    }, h('option', { value: '' }, 'Código…'), LANGS.map((l) => h('option', { value: l }, l)));

    const element = h('div', { class: 'f-editor' },
      h('div', { class: 'f-toolbar' },
        button('B', 'Negrito', () => wrap('[b]', '[/b]')),
        button('I', 'Itálico', () => wrap('[i]', '[/i]')),
        button('U', 'Sublinhado', () => wrap('[u]', '[/u]')),
        button('Citar', 'Citação', () => wrap('[quote]', '[/quote]')),
        button('Lista', 'Lista', () => wrap('[list]\n[*]', '\n[/list]')),
        button('Link', 'Link', () => wrap('[url=https://]', '[/url]')),
        button('Imagem', 'Imagem por endereço', () => wrap('[img]', '[/img]')),
        langSelect,
        button('Pré-visualizar', 'Pré-visualizar', () => {
          preview.hidden = !preview.hidden;
          preview.replaceChildren(render(area.value));
        })),
      area, preview);

    return { element, area, wrap };
  }

  window.ForumBB = { render, editor };
})();
