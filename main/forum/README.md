# Fórum Conexão TI

> **Versão de teste.** Os dados vêm de `dados/forum-teste.json` e as alterações ficam no `localStorage` do navegador. Nada é compartilhado entre pessoas e as permissões **não são segurança real**. Em produção o JSON será substituído por um banco de dados **Supabase**. Não divulgue como fórum aberto antes disso.

## Como rodar

O navegador não carrega JSON por duplo clique (`file://`). Use um servidor local:

```
npx serve main
```

Depois abra `/forum/` no endereço exibido.

Contas de teste (senha `teste123`): `admin@forum.test`, `moderador@forum.test`, `membro@forum.test`.

O botão **Restaurar dados**, no topo, apaga as alterações e recarrega o JSON.

## Organização

| Arquivo | Função |
|---|---|
| `js/forum-api.js` | Única camada de dados. É o arquivo a reescrever para o Supabase. |
| `js/forum-config.js` | Paginação, prazo de edição e caminho do JSON. |
| `js/forum-ui.js`, `js/forum-bbcode.js` | Cabeçalho, tabelas, paginação, editor e BBCode seguro. |
| `js/forum-*.js` | Uma parte do fórum cada (tópicos, mensagens, perfil, busca, admin...). |

## O que já funciona (modo de teste)

Categorias e subfóruns, tópicos, respostas, citações, edição (autor: 24 h), busca e filtros, paginação, fixar/fechar/mover/ocultar, favoritos, acompanhamento, notificações, curtidas, denúncias, advertências e suspensões, histórico de ações, gestão de fóruns e papéis, perfil e assinatura, layout para celular.

## Falta para produção

- Projeto Supabase: tabelas `forum_*`, Row Level Security em todas e funções no servidor para publicar e moderar.
- Supabase Auth: cadastro, confirmação de e-mail e recuperação de senha reais (hoje são simulados).
- Supabase Storage: envio de avatar e anexos (hoje o avatar é um endereço de imagem; não há anexos).
- Limite de frequência, validação e contagem de visualizações no servidor.
- Variáveis de ambiente na Vercel: `SUPABASE_URL` e `SUPABASE_ANON_KEY`. A chave `service_role` nunca vai para o navegador.
