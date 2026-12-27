import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/public/legal-page";
import { getContactEmail } from "@/lib/env";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.privacidade, path: "/privacidade" });

const LAST_UPDATED = "26 de dezembro de 2026";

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
      intro="Saiba quais dados pessoais a Conexão TI trata, para quais finalidades, com quem compartilha, por quanto tempo os guarda e como você pode exercer os direitos previstos na Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018)."
      updatedAt={LAST_UPDATED}
    >
      <LegalSection id="controlador" title="1. Quem é o controlador dos seus dados">
        <p>
          O controlador dos dados pessoais tratados neste site é a <strong>Conexão TI</strong>, comunidade de estudantes
          e profissionais de tecnologia mantida por sua administração voluntária. Para assuntos de privacidade e
          proteção de dados, o canal oficial é {contactLink} (veja também a página{" "}
          <Link href="/contato">Contato</Link>).
        </p>
        <p>
          Para os fins do art. 41 da LGPD, o encarregado pelo tratamento de dados pessoais (“DPO”) é a administração da
          Conexão TI, que pode ser acionada pelo mesmo canal.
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
            foram alterados).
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

        <h3>2.2. Conteúdo e interações na comunidade</h3>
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
          autorizados.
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
          receber um aviso por e-mail com o texto da resposta. Não enviamos newsletter, publicidade ou comunicações
          promocionais e não usamos seus dados para marketing.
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
          Como esses recursos são necessários para o funcionamento e a segurança do serviço, não exibimos banner de
          consentimento de cookies. Se no futuro forem adicionadas ferramentas de análise ou marketing, esta Política
          será atualizada e o consentimento será solicitado quando exigido pela LGPD.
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
            <strong>Supabase:</strong> banco de dados, autenticação e Storage público de imagens (avatares, capas de
            posts e fotos da equipe).
          </li>
          <li>
            <strong>Vercel:</strong> hospedagem e execução do site, com logs técnicos de acesso e erros.
          </li>
          <li>
            <strong>Backblaze B2:</strong> armazenamento privado dos arquivos da biblioteca, acessados apenas por URLs
            assinadas de curta duração (cerca de 5 minutos) para membros ativos.
          </li>
          <li>
            <strong>Resend:</strong> envio dos e-mails de confirmação de cadastro, aviso de administrador pendente e
            avisos de suporte e feedback (nova mensagem para a administração e resposta para o membro); o Supabase Auth
            também utiliza esse provedor via SMTP para recuperação de senha.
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
            podem permanecer no site com a autoria anonimizada.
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
          Você pode corrigir nome e avatar diretamente em <strong>Configurações → Perfil</strong> e acompanhar as suas
          mensagens de suporte e feedback em <Link href="/contato">Contato</Link>. O e-mail da conta, a exclusão ou
          inativação da conta e pedidos sobre mensagens de suporte são tratados pelo suporte, pelo canal acima.
        </p>
      </LegalSection>

      <LegalSection id="seguranca" title="7. Segurança da informação">
        <p>
          Adotamos medidas técnicas e administrativas para proteger os dados, entre elas: HTTPS e cabeçalhos de
          segurança; autenticação e renovação de sessão no servidor; Row Level Security (RLS) em todas as tabelas;
          acesso administrativo restrito por permissões e registrado em auditoria; senhas protegidas pelo Supabase Auth;
          códigos de acesso armazenados apenas como hash; cookies <code>HttpOnly</code>; bucket privado no Backblaze B2
          com links temporários; e logout automático por inatividade.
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

      <LegalSection id="alteracoes" title="9. Alterações desta Política">
        <p>
          Esta Política pode ser atualizada para refletir mudanças no site, nos provedores ou na legislação. A data da
          última atualização aparece no topo da página. Mudanças relevantes serão comunicadas no próprio site ou por
          aviso na área de membros; o uso continuado após a entrada em vigor significa que você tomou ciência da versão
          atualizada.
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
          Veja também os <Link href="/termos">Termos de Uso</Link>, que fazem parte das regras de uso da Conexão TI.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
