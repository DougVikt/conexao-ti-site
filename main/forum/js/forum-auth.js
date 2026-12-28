/*
 * Entrar, registrar-se e recuperar senha.
 * SIMULAÇÃO para testes: em produção será usado o Supabase Auth, com envio
 * real de e-mail de confirmação e de recuperação.
 */
(function () {
  'use strict';
  const { h, params, pages, panel, crumbs, run, flash } = window.ForumUI;

  function field(label, type, name, extra) {
    return h('label', { class: 'f-field' }, label, h('input', Object.assign({ type, name, required: true }, extra)));
  }

  function form(fields, button, onSubmit) {
    return h('form', {
      class: 'f-form',
      onsubmit: (e) => {
        e.preventDefault();
        run(() => onSubmit(Object.fromEntries(new FormData(e.target))));
      }
    }, fields, h('button', { class: 'f-btn' }, button));
  }

  /* Só aceita voltar para uma página do próprio fórum. */
  const destination = () => (/^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(params.get('voltar') || '') ? params.get('voltar') : 'index.html');

  pages.login = (main) => {
    main.append(crumbs(['Entrar']),
      panel('Entrar',
        form([field('E-mail', 'email', 'email', { autocomplete: 'username' }), field('Senha', 'password', 'password', { autocomplete: 'current-password' })], 'Entrar', async (d) => {
          await ForumAPI.login(d.email, d.password);
          location.href = destination();
        }),
        h('p', { class: 'f-pad f-muted' }, 'Contas de teste: admin@forum.test, moderador@forum.test e membro@forum.test. Senha: teste123.')),
      panel('Recuperar senha (simulação)',
        form([field('E-mail', 'email', 'email'), field('Nova senha', 'password', 'password', { minlength: 8, autocomplete: 'new-password' })], 'Redefinir', async (d) => {
          await ForumAPI.resetPassword(d.email, d.password);
          flash('Se o e-mail existir, a senha foi redefinida.', true);
        })));
  };

  pages.cadastro = (main) => {
    main.append(crumbs(['Registrar-se']), panel('Registrar-se',
      form([
        field('Nome de usuário', 'text', 'username', { minlength: 3, maxlength: 24, pattern: '[A-Za-z0-9_.\\-]+' }),
        field('E-mail', 'email', 'email'),
        field('Senha (mínimo 8 caracteres)', 'password', 'password', { minlength: 8, autocomplete: 'new-password' })
      ], 'Criar conta', async (d) => {
        await ForumAPI.register(d);
        flash('Conta criada. Confirme o e-mail para entrar.', true);
        document.getElementById('f-main').append(panel('Confirmação de e-mail (simulação)',
          h('p', { class: 'f-pad' }, 'No modo de teste nenhum e-mail é enviado. ',
            h('button', { type: 'button', class: 'f-btn', onclick: () => run(async () => { await ForumAPI.confirmEmail(d.email); location.href = 'login.html'; }) }, 'Confirmar e-mail'))));
      })));
  };
})();
