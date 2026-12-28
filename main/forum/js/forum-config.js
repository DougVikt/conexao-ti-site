/*
 * Configuração do Fórum Conexão TI.
 *
 * MODO DE TESTE: os dados vêm de dados/forum-teste.json.
 * EM PRODUÇÃO o JSON será SUBSTITUÍDO por um banco de dados Supabase
 * (PostgreSQL, Auth, Storage e RLS). Veja forum/README.md.
 */
window.FORUM_CONFIG = {
  dadosDeTeste: 'dados/forum-teste.json',
  chaveArmazenamento: 'conexao-ti:forum-teste:v1',
  topicosPorPagina: 10,
  mensagensPorPagina: 10,
  horasParaEditar: 24,
  limiteAssinatura: 200
};
