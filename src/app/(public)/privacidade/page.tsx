import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/public/legal-page";
import { getContactEmail } from "@/lib/env";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.privacidade, path: "/privacidade" });

const LAST_UPDATED = "31 de dezembro de 2026";

export default function PrivacidadePage() {
  const contactEmail = getContactEmail();
  const contactLink = contactEmail ? (
    <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
  ) : (
    <Link href="/contato">página de contato</Link>
  );

  return (
    <LegalPage
      eyebrow="Privacidade e LGPD"
      title="Política de Privacidade"
      intro="Saiba quais dados pessoais a Conexão TI trata, para quais finalidades, com quem compartilha, por quanto tempo os guarda e como você pode exercer os direitos previstos na Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). O documento tem duas partes: a Parte A trata do site e da área de membros; a Parte B trata especificamente do fórum."
      updatedAt={LAST_UPDATED}
    >
      <LegalSection id="controlador" title="1. Quem é o controlador dos seus dados">
        <p>
          O controlador dos dados pessoais tratados neste site e no fórum é a <strong>Conexão TI</strong>, comunidade
          de estudantes e profissionais de tecnologia mantida por sua administração voluntária. Para assuntos de
          privacidade e proteção de dados, o canal oficial é {contactLink} (veja também a página{" "}
          <Link href="/contato">Contato</Link>).
        </p>
        <p>
          Para os fins do art. 41 da LGPD, o encarregado pelo tratamento de dados pessoais (“DPO”) é a administração da
          Conexão TI, que pode ser acionada pelo mesmo canal.
        </p>
      </LegalSection>

      <LegalSection id="parte-a-site" title="Parte A — Site e área de membros">
        <p>
          As seções 2 a 8 desta Política tratam dos dados pessoais tratados no site e na área de membros fora do
          fórum. Os dados específicos do fórum, suas finalidades, bases legais, visibilidade, prazos de retenção e
          medidas de segurança estão descritos na <a href="#parte-b-forum">Parte B</a>.
        </p>
      </LegalSection>

      <LegalSection id="dados" title="2. Quais dados tratamos e para quê">
        <h3>2.1. Cadastro, conta e acesso</h3>
        <ul>
          <li>
            <strong>Identificação e contato:</strong> nome completo e e-mail.
          </li>
          <li>
            <strong>Credenciais:</strong> senha (armazenada de forma protegida pelo Supabase Auth; o site não tem
            acesso à senha em texto puro) e código de acesso (guardado apenas como hash SHA-256 e um prefixo visual de 4
            caracteres; o código puro nunca é salvo, registrado em log ou enviado para a URL).
          </li>
          <li>
            <strong>Perfil e permissões:</strong> tipo de perfil (usuário, administrador ou super administrador), grupo,
            status (pendente, ativo ou inativo), avatar escolhido, datas de cadastro/aprovação e permissões
            administrativas.
          </li>
          <li>
            <strong>Registros de acesso e auditoria:</strong> data/hora de uso de cada chave de acesso, confirmação de
            leitura de avisos e logs de ações administrativas relevantes (quem fez, o que fez, quando e quais valores
            foram alterados). As ações de moderação do fórum também geram registros de auditoria, conforme a Parte B.
          </li>
        </ul>
        <p>
          <strong>Finalidades:</strong> criar e autenticar a conta, aplicar o grupo ou perfil administrativo
          correspondente ao código de acesso, aprovar administradores, controlar permissões, manter a segurança da
          comunidade e cumprir obrigações legais.
        </p>
        <p>
          <strong>Bases legais:</strong> execução de contrato ou procedimentos preliminares (art. 7º, V), legítimo
          interesse para segurança e prevenção a abuso (art. 7º, IX) e cumprimento de obrigação legal ou regulatória
          (art. 7º, II), quando aplicável.
        </p>

        <h3>2.2. Conteúdo e interações na comunidade (fora do fórum)</h3>
        <ul>
          <li>
            <strong>Projetos:</strong> título, descrição, link público do repositório no GitHub, identificador do
            repositório, status e autoria.
          </li>
          <li>
            <strong>Perguntas:</strong> texto da pergunta, categoria, visibilidade (pública, visível para administradores
            ou apenas para super administradores), resposta, autoria e datas.
          </li>
          <li>
            <strong>Suporte e feedback:</strong> tipo da mensagem (suporte, feedback, sugestão ou outro), texto enviado,
            status de atendimento, resposta da administração, autoria, identificação de quem respondeu e datas. As
            mensagens são visíveis para você e para administradores autorizados no módulo de suporte; elas não são
            exibidas publicamente.
          </li>
          <li>
            <strong>Conteúdo administrativo:</strong> posts, cursos, cursos complementares, itens e arquivos da
            biblioteca, eventos do calendário, avisos e dados da equipe (ADMs) publicados por administradores, incluindo
            autoria e datas.
          </li>
          <li>
            <strong>Preferências locais:</strong> prazos pessoais do calendário salvos no seu próprio navegador (chave{" "}
            <code>conexao-ti:prazos:v1</code>), que não são enviados ao servidor.
          </li>
        </ul>
        <p>
          <strong>Finalidades:</strong> hospedar e exibir o conteúdo, responder perguntas, atender solicitações de
          suporte e feedback, organizar o calendário e os avisos, moderar a comunidade e dar crédito à autoria. Conteúdo
          marcado como público (como perguntas públicas e projetos) fica visível a qualquer visitante e pode exibir o
          nome do autor. Perguntas com visibilidade restrita e mensagens de suporte ficam acessíveis apenas aos perfis
          autorizados. O conteúdo do fórum é tratado separadamente na Parte B e não é exibido publicamente.
        </p>
        <p>
          <strong>Bases legais:</strong> execução de contrato (art. 7º, V) e legítimo interesse na moderação e no
          funcionamento da comunidade (art. 7º, IX).
        </p>

        <h3>2.3. Segurança, logs e prevenção a abuso</h3>
        <ul>
          <li>
            Endereço IP, data/hora, user agent e dados técnicos da requisição, tratados para limitação de taxa (rate
            limiting) e segurança.
          </li>
          <li>
            Para o rate limiting, o identificador (IP ou e-mail) é convertido em hash SHA-256 antes de ser armazenado
            no Upstash Redis; quando o Upstash não está configurado, os contadores ficam apenas na memória do servidor.
          </li>
          <li>Logs técnicos dos provedores de infraestrutura (Vercel e Supabase), como erros, requisições e acessos.</li>
        </ul>
        <p>
          <strong>Bases legais:</strong> legítimo interesse na segurança da aplicação e na prevenção a fraude e abuso
          (art. 7º, IX) e exercício regular de direitos.
        </p>

        <h3>2.4. E-mails transacionais</h3>
        <p>
          Usamos nome e e-mail para enviar mensagens estritamente relacionadas ao serviço: confirmação de cadastro, aviso
          de novo administrador pendente para o e-mail da administração, recuperação de senha e avisos sobre suporte e
          feedback. Quando você envia uma mensagem de suporte ou feedback, a administração pode receber um aviso por
          e-mail com o seu nome, o seu e-mail e o conteúdo da mensagem; quando a administração responde, você pode
          receber um aviso por e-mail com o texto da resposta. O fórum <strong>não envia e-mails de notificação</strong>:
          suas notificações de respostas e tópicos acompanhados aparecem apenas no próprio site. Não enviamos newsletter,
          publicidade ou comunicações promocionais e não usamos seus dados para marketing.
        </p>
        <p>
          <strong>Bases legais:</strong> execução de contrato (art. 7º, V) e legítimo interesse na segurança da conta e
          na comunicação operacional (art. 7º, IX).
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="3. Cookies e armazenamento local">
        <p>
          Não utilizamos cookies de publicidade, análise, redes sociais ou rastreamento de terceiros. Os únicos cookies
          usados são estritamente necessários para autenticação e segurança:
        </p>
        <ul>
          <li>
            <strong>
              Cookies <code>sb-*</code> (Supabase Auth):
            </strong>{" "}
            mantêm sua sessão autenticada e permitem renovar o acesso com segurança.
          </li>
          <li>
            <strong>
              Cookie <code>ct_last_activity</code>:
            </strong>{" "}
            cookie <code>HttpOnly</code>, <code>Secure</code> em produção e <code>SameSite=Lax</code>, com identificador
            do usuário e data/hora da última atividade, assinado por HMAC-SHA-256 e com validade de até 12 horas. É
            usado para aplicar o logout automático por inatividade (5 minutos para super administrador, 15 para
            administrador e 30 para usuário) e não contém senha nem dados sensíveis.
          </li>
          <li>
            <strong>
              Armazenamento local (<code>localStorage</code>):
            </strong>{" "}
            a chave <code>conexao-ti:prazos:v1</code> guarda somente os prazos pessoais que você cria no calendário, no
            seu dispositivo. Eles não são enviados à Conexão TI e podem ser apagados limpando os dados do site no
            navegador.
          </li>
        </ul>
        <p>
          O fórum não utiliza cookies próprios, pixels, contadores de visualização ou ferramentas de análise: ele apenas
          reaproveita a sessão autenticada do site descrita acima. Como esses recursos são necessários para o
          funcionamento e a segurança do serviço, não exibimos banner de consentimento de cookies. Se no futuro forem
          adicionadas ferramentas de análise ou marketing, esta Política será atualizada e o consentimento será
          solicitado quando exigido pela LGPD.
        </p>
      </LegalSection>

      <LegalSection id="compartilhamento" title="4. Compartilhamento e operadores">
        <p>
          Não vendemos, alugamos nem cedemos seus dados pessoais para publicidade. Compartilhamos apenas o necessário
          com prestadores de serviço que operam a infraestrutura e o envio de e-mails, além de autoridades públicas
          quando houver obrigação legal ou ordem judicial:
        </p>
        <ul>
          <li>
            <strong>Supabase:</strong> banco de dados (incluindo as tabelas do fórum), autenticação e Storage público de
            imagens (avatares, capas de posts e fotos da equipe).
          </li>
          <li>
            <strong>Vercel:</strong> hospedagem e execução do site, com logs técnicos de acesso e erros.
          </li>
          <li>
            <strong>Backblaze B2:</strong> armazenamento privado dos arquivos da biblioteca, acessados apenas por URLs
            assinadas de curta duração (cerca de 5 minutos) para membros ativos. O fórum não armazena arquivos nem
            imagens nesse serviço.
          </li>
          <li>
            <strong>Resend:</strong> envio dos e-mails de confirmação de cadastro, aviso de administrador pendente e
            avisos de suporte e feedback (nova mensagem para a administração e resposta para o membro); o Supabase Auth
            também utiliza esse provedor via SMTP para recuperação de senha. O fórum não dispara e-mails de
            notificação.
          </li>
          <li>
            <strong>Upstash Redis (opcional):</strong> contadores de rate limiting com identificadores em hash, sem o
            valor original do IP ou e-mail.
          </li>
          <li>
            <strong>GitHub:</strong> consulta à API pública para validar links de repositórios enviados em projetos e
            carregamento das imagens de capa (Open Graph) diretamente dos servidores do GitHub no seu navegador.
          </li>
        </ul>
        <p>
          <strong>Transferência internacional:</strong> alguns desses provedores podem processar e armazenar dados em
          servidores fora do Brasil, inclusive nos Estados Unidos. Nesses casos, a transferência ocorre para a execução
          do serviço e com base em cláusulas contratuais e termos de proteção adotados pelos provedores, nos termos do
          art. 33 da LGPD.
        </p>
        <p>
          Administradores autorizados acessam dados conforme as permissões do seu perfil, e suas ações relevantes ficam
          registradas em logs de auditoria.
        </p>
      </LegalSection>

      <LegalSection id="retencao" title="5. Retenção e eliminação">
        <ul>
          <li>
            <strong>Dados da conta e conteúdo:</strong> mantidos enquanto a conta existir ou enquanto forem necessários
            às finalidades desta Política.
          </li>
          <li>
            <strong>Pedido de exclusão:</strong> após a confirmação da sua identidade, eliminamos ou anonimizamos os
            dados pessoais vinculados à conta. Conteúdos públicos já publicados (como perguntas respondidas e projetos)
            podem permanecer no site com a autoria anonimizada. No fórum, aplica-se o disposto no item B.4.
          </li>
          <li>
            <strong>Suporte e feedback:</strong> as mensagens e respostas ficam armazenadas enquanto necessário para
            atender à solicitação e manter o histórico de suporte. Ao excluir a conta, as mensagens podem ser anonimizadas
            (vínculo com o perfil removido) ou eliminadas, conforme o seu pedido e as obrigações aplicáveis.
          </li>
          <li>
            <strong>Registros de segurança e auditoria:</strong> podem ser mantidos pelo prazo necessário ao cumprimento
            de obrigações legais, à segurança e ao exercício regular de direitos, ainda que a conta seja encerrada.
          </li>
          <li>
            <strong>Prazos legais:</strong> quando houver obrigação legal de guarda, o dado será mantido pelo prazo
            exigido, com acesso restrito.
          </li>
          <li>
            <strong>Armazenamento local:</strong> os prazos pessoais do calendário permanecem no navegador até você
            limpá-los.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="direitos" title="6. Seus direitos como titular (art. 18 da LGPD)">
        <p>Você pode exercer, gratuitamente, os seguintes direitos:</p>
        <ul>
          <li>confirmação da existência de tratamento e acesso aos dados;</li>
          <li>correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>
            anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a
            lei;
          </li>
          <li>eliminação de dados tratados com base em consentimento, quando essa for a base aplicável;</li>
          <li>portabilidade dos dados, nos termos da regulamentação da ANPD;</li>
          <li>
            informação sobre a possibilidade de não consentir e sobre as consequências da recusa, quando aplicável;
          </li>
          <li>informação sobre as entidades com as quais compartilhamos dados;</li>
          <li>revogação do consentimento, quando aplicável;</li>
          <li>oposição a tratamentos realizados sem amparo legal;</li>
          <li>petição à Autoridade Nacional de Proteção de Dados (ANPD).</li>
        </ul>
        <p>
          <strong>Como solicitar:</strong> envie sua solicitação para {contactLink} com o assunto “LGPD” e o e-mail
          cadastrado na conta. Você também pode usar a página <Link href="/contato">Contato</Link>. Para proteger seus
          dados, podemos pedir uma confirmação de identidade. Responderemos em até 15 dias, contados do recebimento do
          pedido, conforme o art. 19 da LGPD.
        </p>
        <p>
          Você pode corrigir nome e avatar diretamente em <strong>Configurações → Perfil</strong>, editar a biografia e a
          assinatura do fórum em <strong>Perfil do fórum</strong> e acompanhar as suas mensagens de suporte e feedback em{" "}
          <Link href="/contato">Contato</Link>. O e-mail da conta, a exclusão ou inativação da conta e pedidos sobre
          mensagens de suporte e conteúdo do fórum são tratados pelo suporte, pelo canal acima. Os direitos aplicados ao
          fórum estão detalhados no item B.5.
        </p>
      </LegalSection>

      <LegalSection id="seguranca" title="7. Segurança da informação">
        <p>
          Adotamos medidas técnicas e administrativas para proteger os dados, entre elas: HTTPS e cabeçalhos de
          segurança; autenticação e renovação de sessão no servidor; Row Level Security (RLS) em todas as tabelas; acesso
          administrativo restrito por permissões e registrado em auditoria; senhas protegidas pelo Supabase Auth; códigos
          de acesso armazenados apenas como hash; cookies <code>HttpOnly</code>; bucket privado no Backblaze B2 com
          links temporários; e logout automático por inatividade. O fórum aplica ainda as medidas específicas descritas
          no item B.6.
        </p>
        <p>
          Nenhum sistema é totalmente imune a incidentes. Se ocorrer um incidente relevante que possa acarretar risco ou
          dano aos titulares, comunicaremos você e a ANPD nos termos do art. 48 da LGPD. Mantenha sua senha e seu código
          de acesso em segredo e avise-nos imediatamente se suspeitar de uso indevido da sua conta.
        </p>
      </LegalSection>

      <LegalSection id="menores" title="8. Crianças e adolescentes">
        <p>
          A comunidade é voltada a estudantes e profissionais de TI. Menores de 18 anos devem usar o site com ciência e
          assistência de seus responsáveis legais. Não coletamos intencionalmente dados de crianças sem o consentimento
          específico de pelo menos um responsável legal; se identificarmos esse tipo de tratamento, os dados serão
          eliminados. Para solicitar a remoção de dados de um menor, use o canal de contato acima.
        </p>
      </LegalSection>

      <LegalSection id="parte-b-forum" title="Parte B — Fórum">
        <p>
          O fórum funciona dentro da área do membro em <Link href="/inicio/forum">/inicio/forum</Link> e só é acessível
          a membros ativos com sessão autenticada. Esta parte descreve os dados pessoais tratados especificamente no
          fórum, complementando, no que couber, as disposições da Parte A.
        </p>
      </LegalSection>

      <LegalSection id="forum-dados" title="B.1. Quais dados tratamos no fórum">
        <ul>
          <li>
            <strong>Identidade e autoria:</strong> o fórum não tem cadastro, login nem nome de usuário próprios. Ele
            utiliza o <strong>nome completo</strong>, o <strong>avatar</strong> escolhido entre as opções predefinidas do
            site (nunca upload ou URL livre no fórum) e o <strong>tipo de perfil</strong> da sua conta da Conexão TI,
            com selos visuais de Super Admin e Administrador. Também são tratados a autoria dos tópicos e mensagens
            publicados, a indicação de quem marcou um tópico como resolvido e de quem editou cada mensagem.
          </li>
          <li>
            <strong>Perfil do fórum:</strong> biografia (até 500 caracteres) e assinatura (até 200 caracteres, com
            formatação BBCode simples) preenchidas voluntariamente por você. Esses campos são opcionais e ficam
            armazenados separadamente da conta do site.
          </li>
          <li>
            <strong>Conteúdo publicado:</strong> título do tópico, tipo (discussão, dúvida, tutorial,
            compartilhamento de material ou apresentação de projeto), tags normalizadas (até 5, com até 30 caracteres
            cada), subfórum, corpo das mensagens em BBCode limitado (sem imagens e sem HTML), citações e referências à
            mensagem respondida, indicação de edição (data e responsável), estado de ocultação, marcação de “resolvido”
            e, no caso de movimentação entre subfóruns, o subfórum de origem. O fórum não mantém contadores de
            visualizações nem indicador de “online agora”.
          </li>
          <li>
            <strong>Interações:</strong> curtidas em tópicos, favoritos, acompanhamentos de tópicos (para receber
            notificações de todas as respostas) e notificações internas, do tipo <strong>resposta</strong> (alguém
            respondeu à sua mensagem) ou <strong>acompanhado</strong> (nova resposta em tópico que você acompanha),
            incluindo o tópico, a mensagem, quem gerou a notificação e a data de leitura.
          </li>
          <li>
            <strong>Denúncias:</strong> mensagem denunciada, motivo informado (5 a 500 caracteres), autor da denúncia,
            data, situação (aberta ou resolvida), identificação de quem resolveu e data da resolução. Não é possível
            denunciar a própria mensagem nem manter mais de uma denúncia aberta por pessoa para a mesma mensagem.
          </li>
          <li>
            <strong>Advertências:</strong> membro advertido, motivo (5 a 500 caracteres), moderador responsável e data.
            As advertências não suspendem nem inativam a conta automaticamente.
          </li>
          <li>
            <strong>Moderação e auditoria:</strong> registros das ações de moderação do fórum (quem fez, quando, ação,
            alvo e alterações relevantes), tais como moderação de tópicos e mensagens, edições e exclusões feitas pela
            equipe, advertências, denúncias e alterações de categorias. Esses registros são visíveis apenas para a equipe
            com acesso ao módulo Fórum e não contêm senhas, hashes de chaves ou tokens.
          </li>
          <li>
            <strong>Dados técnicos e limites:</strong> para coibir abuso, o fórum aplica limites calculados no banco de
            dados a partir da autoria e das datas de criação das publicações (intervalo mínimo de 30 segundos entre
            tópicos e de 10 segundos entre respostas; tetos diários de 20 tópicos e 300 mensagens por pessoa no fuso de
            Brasília). O fórum não mantém base própria de endereços IP; controles gerais de segurança e rate limiting
            do site estão descritos no item 2.3.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="forum-finalidades" title="B.2. Finalidades e bases legais do fórum">
        <p>
          <strong>Finalidades:</strong> permitir que membros ativos publiquem tópicos e respostas, exibir a identidade e
          a autoria do conteúdo, entregar notificações internas de respostas e tópicos acompanhados, registrar curtidas,
          favoritos e acompanhamentos, receber e apurar denúncias, aplicar advertências, moderar conteúdo e manter o
          histórico de moderação, garantir a segurança do fórum e a prevenção a abuso, cumprir obrigações legais e
          exercer direitos.
        </p>
        <p>
          <strong>Bases legais:</strong> execução de contrato ou procedimentos preliminares (art. 7º, V) para a
          participação no fórum; legítimo interesse na moderação, na segurança, na prevenção a abuso e no funcionamento
          da comunidade (art. 7º, IX); cumprimento de obrigação legal ou regulatória (art. 7º, II) e exercício regular
          de direitos (art. 7º, VI), inclusive para a guarda de registros de auditoria e defesa em processos. A
          biografia e a assinatura são preenchidas por sua iniciativa e permanecem enquanto você as mantiver.
        </p>
      </LegalSection>

      <LegalSection id="forum-compartilhamento" title="B.3. Visibilidade, compartilhamento e notificações no fórum">
        <ul>
          <li>
            <strong>Visibilidade restrita aos membros:</strong> o conteúdo do fórum não é exibido nas páginas públicas
            nem indexado por mecanismos de busca, pois as rotas ficam na área do membro (<code>/inicio</code> é
            bloqueado no <code>robots.txt</code>). Dentro do fórum, o conteúdo fica visível apenas a membros ativos
            autenticados, conforme as regras de cada categoria.
          </li>
          <li>
            <strong>Áreas e conteúdos restritos:</strong> categorias ocultas, tópicos e mensagens ocultos e subfóruns
            “só equipe abre tópicos” têm visibilidade restrita à equipe do fórum. Sua biografia e assinatura ficam
            visíveis aos membros nas páginas de perfil e ao lado das suas mensagens.
          </li>
          <li>
            <strong>Interações privadas:</strong> favoritos, acompanhamentos e notificações ficam acessíveis apenas a
            você. As curtidas podem ser exibidas aos demais membros que conseguem ver o tópico. As denúncias ficam
            visíveis para quem denunciou e para a equipe com acesso ao módulo Fórum; as advertências ficam visíveis para
            a equipe do fórum.
          </li>
          <li>
            <strong>Sem e-mails de notificação:</strong> as notificações do fórum são exibidas apenas no próprio site e
            não são enviadas por e-mail. Os dados do fórum são armazenados no banco do Supabase e processados na
            hospedagem da Vercel, nos mesmos termos do item 4, inclusive quanto à transferência internacional (art. 33
            da LGPD).
          </li>
          <li>
            <strong>Sem venda ou cessão:</strong> não vendemos, alugamos nem cedemos dados do fórum para publicidade.
            Administradores com acesso ao módulo Fórum acessam os dados de moderação estritamente conforme as
            permissões concedidas (criar, editar e/ou excluir), com registro de auditoria.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="forum-retencao" title="B.4. Retenção, limpeza e exclusão no fórum">
        <ul>
          <li>
            <strong>Conteúdo publicado:</strong> tópicos e mensagens permanecem armazenados enquanto publicados e
            enquanto a conta existir. A exclusão feita pela moderação (ação <strong>excluir</strong>) é definitiva e
            remove o tópico ou a mensagem do fórum, bem como seus vínculos (tags, curtidas, favoritos, acompanhamentos e
            notificações relacionados); a exclusão de um tópico remove também todas as suas mensagens. Se a mensagem
            excluída estava citada por outra, a referência é desfeita. As denúncias abertas vinculadas à mensagem
            excluída são marcadas automaticamente como resolvidas, e os registros de auditoria permanecem como histórico
            de moderação, sem o conteúdo excluído.
          </li>
          <li>
            <strong>Notificações:</strong> as notificações do fórum lidas são eliminadas após <strong>90 dias</strong> e
            as não lidas após <strong>180 dias</strong>, por meio da rotina de limpeza{" "}
            <code>cleanup_forum_notifications</code>, agendada pela administração para execução diária no banco de dados
            (você também pode marcá-las como lidas ou removê-las pelos próprios controles do fórum).
          </li>
          <li>
            <strong>Pedido de exclusão da conta:</strong> a exclusão ou inativação da conta é solicitada pelo canal de
            contato indicado no item 1 (não há pedido de exclusão pelo próprio fórum). Após a confirmação da identidade e
            o processamento do pedido, as <strong>mensagens e tópicos publicados são anonimizados</strong>: o vínculo com
            o seu perfil é removido e a autoria passa a ser exibida como “Conta removida”, preservando a continuidade
            das discussões, salvo se a remoção do conteúdo for exigida por lei ou solicitada com fundamento jurídico
            aplicável.
          </li>
          <li>
            <strong>Demais dados do fórum na exclusão da conta:</strong> a biografia e a assinatura do perfil do fórum
            são apagadas; curtidas, favoritos, acompanhamentos e notificações são eliminados; os registros de denúncias,
            advertências e auditoria perdem o vínculo com a pessoa (identificadores de denunciante, moderador, advertido
            ou autor são anulados), permanecendo apenas como histórico de moderação. O nome, o avatar e o e-mail da
            conta seguem o disposto no item 5.
          </li>
          <li>
            <strong>Limite de armazenamento:</strong> para preservar o funcionamento do serviço, a administração
            acompanha o uso do banco de dados com limite de referência de <strong>400 MB</strong> (aviso à equipe a
            partir de 80%, ou 320 MB, e bloqueio de novas publicações e respostas ao atingir 100%). Nenhum conteúdo é
            apagado automaticamente em razão desse limite; a liberação de espaço depende de exclusão pela moderação ou
            de ampliação da infraestrutura.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="forum-direitos" title="B.5. Seus direitos no fórum">
        <p>
          Aplicam-se ao fórum todos os direitos do titular descritos no item 6 (art. 18 da LGPD). Além das ações
          disponíveis no site, você pode, diretamente no fórum: editar a biografia e a assinatura em{" "}
          <strong>Perfil do fórum</strong>; editar as suas próprias mensagens (e o título do tópico, na primeira
          mensagem) em até 24 horas após a publicação, quando o tópico não estiver fechado e a mensagem não estiver
          oculta; marcar notificações como lidas; e remover curtidas, favoritos e acompanhamentos.
        </p>
        <p>
          Para acesso, correção, portabilidade, oposição, anonimização, bloqueio ou eliminação de dados do fórum, envie
          sua solicitação para {contactLink} com o assunto “LGPD” ou use a página <Link href="/contato">Contato</Link>.
          Pedidos de remoção de conteúdo publicado por terceiros ou que envolvam direitos de personalidade serão
          analisados pela administração e podem resultar em ocultação ou exclusão pela moderação, conforme a legislação
          aplicável. Responderemos em até 15 dias, contados do recebimento do pedido, nos termos do art. 19 da LGPD, e
          você pode peticionar à ANPD.
        </p>
      </LegalSection>

      <LegalSection id="forum-seguranca" title="B.6. Segurança, moderação e auditoria do fórum">
        <ul>
          <li>
            <strong>Controles de acesso e integridade:</strong> todas as tabelas do fórum têm Row Level Security (RLS)
            habilitada; a criação de tópicos e respostas e as ações de moderação passam por funções no banco com
            validação de permissões, limites, sanitização de tags e proteção contra abuso; a identidade dos autores é
            exposta por funções restritas, sem abrir a tabela de perfis; o acesso exige sessão ativa e é encerrado pelo
            logout automático por inatividade (5, 15 ou 30 minutos, conforme o perfil).
          </li>
          <li>
            <strong>Conteúdo seguro:</strong> as mensagens usam BBCode limitado às tags <code>b</code>, <code>i</code>,{" "}
            <code>u</code>, <code>list</code>, <code>quote</code>, <code>url</code> e <code>code</code>, renderizado de
            forma segura sem HTML nem <code>dangerouslySetInnerHTML</code>; não há suporte a imagens (
            <code>[img]</code>), scripts ou conteúdo embutido de terceiros; links externos aceitam apenas http ou https
            e recebem atributos de segurança (<code>noopener noreferrer nofollow ugc</code>); não há CDN de realce de
            código.
          </li>
          <li>
            <strong>Moderação:</strong> a moderação é exercida pelo Super Admin e por administradores com acesso ao
            módulo Fórum, conforme as permissões de criar, editar e/ou excluir. A criação, edição e exclusão de
            categorias e subfóruns, os papéis das contas e a suspensão ou inativação de usuários são exclusivos do Super
            Admin e ficam na área administrativa de usuários. Advertências não suspendem a conta automaticamente.
          </li>
          <li>
            <strong>Auditoria:</strong> as ações de moderação são registradas em trilha de auditoria com autor, data,
            ação, alvo e alterações relevantes; a leitura desses registros é restrita à equipe do fórum (e, na auditoria
            geral, ao Super Admin).
          </li>
          <li>
            <strong>Incidentes:</strong> se ocorrer um incidente relevante que possa acarretar risco ou dano aos
            titulares, comunicaremos você e a ANPD nos termos do art. 48 da LGPD. Avise-nos imediatamente pelo canal de
            contato se suspeitar de uso indevido da sua conta ou de conteúdo irregular no fórum.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="alteracoes" title="9. Alterações desta Política">
        <p>
          Esta Política pode ser atualizada para refletir mudanças no site, no fórum, nos provedores ou na legislação. A
          data da última atualização aparece no topo da página. Mudanças relevantes serão comunicadas no próprio site ou
          por aviso na área de membros; o uso continuado após a entrada em vigor significa que você tomou ciência da
          versão atualizada.
        </p>
      </LegalSection>

      <LegalSection id="contato-lgpd" title="10. Contato e ANPD">
        <p>
          Dúvidas sobre esta Política ou pedidos de titulares podem ser enviados para {contactLink} ou pelos canais
          oficiais listados em <Link href="/contato">Contato</Link>.
        </p>
        <p>
          Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD), pelo site{" "}
          <a href="https://www.gov.br/anpd/" target="_blank" rel="noopener noreferrer">
            www.gov.br/anpd
          </a>
          .
        </p>
        <p>
          Veja também os <Link href="/termos">Termos de Uso</Link>, que fazem parte das regras de uso da Conexão TI,
          incluindo a Parte B específica do fórum.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
