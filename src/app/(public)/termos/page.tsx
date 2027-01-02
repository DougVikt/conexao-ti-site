import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/public/legal-page";
import { getContactEmail } from "@/lib/env";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.termos, path: "/termos" });

const LAST_UPDATED = "31 de dezembro de 2026";

export default function TermosPage() {
  const contactEmail = getContactEmail();
  const contactLink = contactEmail ? (
    <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
  ) : (
    <Link href="/contato">página de contato</Link>
  );

  return (
    <LegalPage
      eyebrow="Regras da comunidade"
      title="Termos de Uso"
      intro="Estas são as regras para participar da Conexão TI. Ao navegar, criar uma conta ou usar qualquer funcionalidade do site ou do fórum, você declara que leu e concorda com estes Termos e com a Política de Privacidade. O documento tem duas partes: a Parte A trata do site e da área de membros; a Parte B trata especificamente do fórum."
      updatedAt={LAST_UPDATED}
    >
      <LegalSection id="aceitacao" title="1. Aceitação, objeto e estrutura">
        <p>
          Estes Termos de Uso regulam o acesso e a utilização da <strong>Conexão TI</strong>, comunidade de estudantes
          e profissionais de tecnologia mantida pela sua administração voluntária, abrangendo:
        </p>
        <ul>
          <li>
            <strong>Parte A — Site e área de membros:</strong> o site institucional e os recursos acessados por
            visitantes e membros, como conteúdos educacionais, canais oficiais, projetos, dúvidas, biblioteca de
            materiais, calendário, avisos e recursos administrativos.
          </li>
          <li>
            <strong>Parte B — Fórum:</strong> o espaço de discussão disponível dentro da área de membros, com
            categorias/subfóruns, tópicos, respostas, perfil do fórum, notificações, curtidas, favoritos e
            ferramentas de moderação.
          </li>
        </ul>
        <p>
          Se você não concordar com estes Termos ou com a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>, não utilize o site nem o fórum. O uso continuado
          após alterações significa que você concorda com a versão vigente.
        </p>
      </LegalSection>

      <LegalSection id="parte-a-site" title="Parte A — Site e área de membros">
        <p>
          As regras desta parte aplicam-se ao site e à área de membros fora do fórum. O conteúdo publicado no fórum,
          bem como a identidade, a moderação e os dados específicos do fórum, são tratados na{" "}
          <a href="#parte-b-forum">Parte B</a>.
        </p>
      </LegalSection>

      <LegalSection id="conta" title="A.1. Conta, códigos de acesso e elegibilidade">
        <ul>
          <li>
            O cadastro é destinado a participantes da comunidade que receberam um <strong>código de acesso</strong>{" "}
            emitido pela administração. O código tem prazo de validade e limite de usos definidos pela administração e
            não deve ser divulgado publicamente.
          </li>
          <li>
            Cada pessoa deve criar a sua própria conta com informações verdadeiras, completas e atualizadas. É proibido
            criar contas falsas, duplicadas ou se passar por outra pessoa.
          </li>
          <li>
            Você é responsável por manter a confidencialidade da sua senha e do seu código de acesso, bem como pelas
            atividades realizadas na sua conta. Avise-nos imediatamente em caso de suspeita de acesso indevido.
          </li>
          <li>
            O código de acesso define se a conta será de <strong>usuário</strong> ou de <strong>administrador</strong>,
            conforme as regras da comunidade. Contas de administrador permanecem pendentes até a confirmação do e-mail e
            a aprovação do Super Admin.
          </li>
          <li>
            A administração pode aprovar, rejeitar, inativar ou reativar contas, bem como alterar perfis, permissões e
            grupos, para garantir a segurança e o bom funcionamento da comunidade.
          </li>
          <li>
            Por segurança, a sessão expira automaticamente após um período de inatividade: <strong>5 minutos</strong>{" "}
            para super administradores, <strong>15 minutos</strong> para administradores e <strong>30 minutos</strong>{" "}
            para usuários.
          </li>
          <li>
            Menores de 18 anos devem utilizar o site com ciência e assistência de seus responsáveis legais, conforme a
            legislação aplicável e a Política de Privacidade.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="perfis" title="A.2. Perfis e funcionalidades">
        <ul>
          <li>
            <strong>Usuário:</strong> acessa a área de membros com a home logada, calendário, avisos, biblioteca
            (download de arquivos), envio de perguntas, envio de mensagens de suporte e feedback pela página{" "}
            <Link href="/contato">Contato</Link>, participação no fórum (quando ativo), gerenciamento dos próprios
            projetos, observados os limites técnicos vigentes (por exemplo, até 5 projetos ativos por usuário).
          </li>
          <li>
            <strong>Administrador:</strong> acessa os módulos do painel para os quais tiver permissão concedida pelo
            Super Admin, podendo criar, editar ou excluir conteúdos e moderar a comunidade conforme o módulo. Todo
            administrador recebe, por padrão, acesso ao módulo Fórum nas três ações (criar, editar e excluir).
          </li>
          <li>
            <strong>Super Admin:</strong> administra a comunidade, incluindo usuários, permissões, grupos, chaves de
            acesso, auditoria e a estrutura de categorias do fórum.
          </li>
        </ul>
        <p>
          As funcionalidades podem variar conforme o perfil, as permissões concedidas e a evolução do site. Perfis
          administrativos são atos de confiança da comunidade e não geram direito adquirido à manutenção das permissões.
          As permissões específicas do fórum estão descritas na{" "}
          <a href="#forum-modificacao">Parte B, item B.3</a>.
        </p>
      </LegalSection>

      <LegalSection id="conduta" title="A.3. Conduta e uso aceitável">
        <p>
          Ao usar a Conexão TI, inclusive o fórum, você se compromete a agir com respeito e colaboração. É proibido:
        </p>
        <ul>
          <li>violar a lei, os direitos de terceiros, a privacidade ou a propriedade intelectual;</li>
          <li>
            publicar ou enviar conteúdo ofensivo, discriminatório, racista, xenofóbico, homofóbico, capacitista, sexista,
            de assédio, ameaça, violência, exploração sexual ou que incentive práticas ilegais;
          </li>
          <li>
            enviar spam, correntes, phishing, golpes, links maliciosos, malware ou qualquer código destinado a causar
            dano;
          </li>
          <li>
            tentar acessar contas, dados, áreas restritas ou sistemas sem autorização, ou burlar mecanismos de
            segurança, permissões, limites e rate limiting;
          </li>
          <li>
            realizar coleta automatizada, scraping ou uso de ferramentas que sobrecarreguem o site sem autorização;
          </li>
          <li>
            publicar dados pessoais de terceiros sem autorização ou base legal, ou usar os dados de outros membros para
            fins indevidos;
          </li>
          <li>
            compartilhar, vender ou divulgar publicamente códigos de acesso, ou utilizá-los para fins que não sejam o
            cadastro de participantes;
          </li>
          <li>usar os materiais da biblioteca para fins comerciais ou redistribuí-los sem autorização dos titulares.</li>
        </ul>
        <p>
          Se você encontrar uma vulnerabilidade de segurança, relate-a de forma responsável pelo canal de{" "}
          <Link href="/contato">Contato</Link>, sem explorar a falha, acessar dados de terceiros ou divulgá-la antes da
          correção.
        </p>
      </LegalSection>

      <LegalSection id="conteudo" title="A.4. Conteúdo enviado por membros no site">
        <ul>
          <li>
            Você mantém a titularidade do conteúdo que publica e declara ter os direitos ou autorizações necessários
            para compartilhá-lo.
          </li>
          <li>
            Ao publicar conteúdo, você concede à Conexão TI uma licença gratuita, não exclusiva e mundial para hospedar,
            exibir, reproduzir e divulgar esse conteúdo no site e nos canais oficiais da comunidade, pelo tempo em que
            ele permanecer publicado.
          </li>
          <li>
            Projetos só podem apontar para repositórios públicos e existentes no GitHub. A validação e a capa do projeto
            são derivadas do próprio GitHub, e a descrição e os links são de sua responsabilidade.
          </li>
          <li>
            As perguntas enviadas podem ser respondidas e moderadas pela administração. O autor não pode editá-las ou
            excluí-las depois do envio; a visibilidade (pública, visível para administradores ou apenas para super
            administradores) é definida no momento do envio, e apenas o Super Admin pode excluir perguntas.
          </li>
          <li>
            Mensagens de suporte e feedback enviadas por membros ativos ficam visíveis apenas para o autor e para
            administradores autorizados. O autor não pode editá-las ou excluí-las depois do envio; a administração pode
            respondê-las, alterar o status (aberto, em análise, respondido ou arquivado) ou excluí-las, com registro de
            auditoria, e o autor acompanha as respostas na página <Link href="/contato">Contato</Link>.
          </li>
          <li>
            A administração pode editar, responder, ocultar ou remover conteúdos que violem estes Termos ou a lei. Posts
            e projetos excluídos usam exclusão lógica (soft delete) para preservar registros de auditoria.
          </li>
          <li>
            Você é o único responsável pelo conteúdo que publicar e pelas consequências do seu uso. O conteúdo
            publicado no fórum é tratado na <a href="#forum-conteudo">Parte B, item B.5</a>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="biblioteca" title="A.5. Biblioteca, propriedade intelectual e ouvidoria">
        <ul>
          <li>
            Os materiais da biblioteca são disponibilizados para estudo e uso educacional pessoal dos membros ativos.
            Os direitos autorais pertencem aos respectivos autores e instituições, e a disponibilização no site não
            transfere nenhum direito de propriedade intelectual.
          </li>
          <li>
            É proibida a redistribuição comercial dos materiais ou a publicação que viole direitos autorais. Se você é
            titular de direitos e encontrar material irregular, envie uma denúncia com a identificação do material e o
            link para o canal de contato ({contactLink}) para análise e remoção.
          </li>
          <li>
            O nome, a marca, o logotipo, o layout e os textos próprios da Conexão TI pertencem à comunidade e não podem
            ser usados para fins comerciais ou de forma que sugira parceria, patrocínio ou endosso sem autorização
            prévia.
          </li>
          <li>
            Plataformas e cursos externos (como GitHub, Discord, Instagram, LinkedIn e sites de cursos) pertencem a
            terceiros e possuem seus próprios termos e políticas. Não controlamos nem nos responsabilizamos por conteúdo,
            disponibilidade, cobranças ou políticas desses serviços.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="privacidade" title="A.6. Privacidade e proteção de dados">
        <p>
          O tratamento dos seus dados pessoais segue a nossa <Link href="/privacidade">Política de Privacidade</Link>,
          que integra estes Termos e explica os dados coletados, as finalidades, as bases legais, o compartilhamento com
          operadores, os cookies essenciais, os prazos de retenção e os direitos previstos na Lei Geral de Proteção de
          Dados (LGPD, Lei nº 13.709/2018). Os dados específicos do fórum estão descritos na Parte B da Política de
          Privacidade.
        </p>
        <p>
          Pedidos relacionados aos seus dados podem ser feitos pelo canal de contato ({contactLink}) com o assunto
          “LGPD”.
        </p>
      </LegalSection>

      <LegalSection id="disponibilidade" title="A.7. Disponibilidade, alterações e encerramento">
        <ul>
          <li>
            O site é oferecido no estado em que se encontra, com esforços para manter a disponibilidade, a segurança e o
            correto funcionamento, mas sem garantia de funcionamento ininterrupto ou livre de erros.
          </li>
          <li>
            A comunidade pode alterar, adicionar, suspender ou descontinuar funcionalidades a qualquer momento, inclusive
            por manutenção ou por motivos de segurança.
          </li>
          <li>
            O descumprimento destes Termos pode resultar em advertência, remoção de conteúdo, suspensão ou exclusão da
            conta, sem prejuízo das medidas legais cabíveis.
          </li>
          <li>
            Você pode solicitar a inativação ou exclusão da conta pelo canal de contato. Após o encerramento, o acesso
            aos recursos de membro, inclusive ao fórum, é perdido; conteúdos públicos já publicados podem permanecer no
            site com a autoria anonimizada, conforme a Política de Privacidade e a{" "}
            <a href="#forum-exclusao">Parte B, item B.7</a>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="responsabilidade" title="A.8. Limitação de responsabilidade">
        <p>
          Na máxima extensão permitida pela legislação aplicável, a Conexão TI, sua administração e seus administradores
          voluntários não respondem por danos indiretos, lucros cessantes, perda de oportunidade ou de dados decorrentes
          do uso ou da indisponibilidade do site ou do fórum, de conteúdo de terceiros, de links externos ou de decisões
          tomadas com base em informações educacionais e de carreira disponibilizadas no site, que têm caráter
          informativo e não garantem resultados. Conteúdos publicados por membros no fórum são de responsabilidade de
          quem os publica, sem que a moderação ou a permanência do conteúdo representem endosso da administração.
        </p>
        <p>
          Nada nestes Termos afasta direitos indisponíveis previstos na legislação brasileira, inclusive o Código de
          Defesa do Consumidor, quando aplicável.
        </p>
      </LegalSection>

      <LegalSection id="alteracoes-termos" title="A.9. Alterações dos Termos">
        <p>
          Estes Termos podem ser atualizados para refletir mudanças no site, no fórum, na comunidade ou na legislação. A
          data da última atualização aparece no topo da página. Alterações relevantes serão comunicadas no site ou por
          aviso na área de membros; o uso continuado após a atualização indica concordância com os novos Termos.
        </p>
      </LegalSection>

      <LegalSection id="lei-foro" title="A.10. Lei aplicável e solução de conflitos">
        <p>
          Estes Termos são regidos pelas leis da República Federativa do Brasil. Em caso de divergência, as partes
          buscarão primeiramente uma solução amigável pelo canal de contato. Se necessário, será competente o juízo
          determinado pela legislação aplicável, incluindo o foro do domicílio do usuário quando assim previsto em lei.
        </p>
      </LegalSection>

      <LegalSection id="contato-termos" title="A.11. Contato">
        <p>
          Dúvidas sobre a Parte A destes Termos podem ser enviadas para {contactLink} ou pelos canais oficiais listados
          na página <Link href="/contato">Contato</Link>.
        </p>
      </LegalSection>

      <LegalSection id="parte-b-forum" title="Parte B — Fórum">
        <p>
          Esta parte trata especificamente do fórum da Conexão TI, disponível na área de membros em{" "}
          <Link href="/inicio/forum">/inicio/forum</Link> e no painel administrativo em{" "}
          <span className="font-code">/admin/forum</span>. Ao utilizar o fórum, você concorda com as regras desta parte,
          além das regras gerais da Parte A que não conflitem com as disposições específicas abaixo.
        </p>

        <h3 id="forum-acesso">B.1. Acesso, elegibilidade e identidade no fórum</h3>
        <ul>
          <li>
            O fórum é acessível apenas a <strong>membros com conta ativa</strong> e sessão autenticada dentro da área do
            membro. A sessão expira por inatividade nos prazos indicados no item A.1 (5, 15 ou 30 minutos, conforme o
            perfil).
          </li>
          <li>
            O fórum não possui cadastro, login nem nome de usuário próprios. A identidade exibida é a da sua conta da
            Conexão TI: <strong>avatar</strong> escolhido entre as opções predefinidas do site (nunca por URL livre ou
            upload de imagem no fórum), <strong>nome completo</strong> e <strong>papel</strong>, com selo visual de Super
            Admin (ícone de coroa/medalha) e de Administrador (ícone de escudo) ao lado do nome.
          </li>
          <li>
            Em <strong>Perfil do fórum</strong>, você pode preencher, se quiser, uma <strong>biografia</strong> de até 500
            caracteres e uma <strong>assinatura</strong> de até 200 caracteres exibida abaixo das suas mensagens. A
            assinatura aceita formatação BBCode simples (<span className="font-code">b</span>,{" "}
            <span className="font-code">i</span>, <span className="font-code">u</span> e{" "}
            <span className="font-code">url</span> com links http/https). Não há menções com{" "}
            <span className="font-code">@</span> nem envio de imagens.
          </li>
          <li>
            A moderação do fórum não altera o nome, o avatar ou o papel da sua conta; esses dados são gerenciados nas
            configurações da conta da Conexão TI.
          </li>
        </ul>

        <h3 id="forum-estrutura">B.2. Estrutura, regras dos subfóruns e publicação</h3>
        <ul>
          <li>
            O fórum é organizado em <strong>áreas principais</strong> e <strong>subfóruns</strong> (no máximo dois
            níveis). Cada subfórum pode ter descrição e regras próprias, que você deve respeitar ao publicar. Subfóruns
            podem ser <strong>ocultos</strong> (visíveis apenas para a equipe do fórum), <strong>arquivados</strong>{" "}
            (somente leitura, sem novas publicações ou respostas) ou <strong>“só equipe abre tópicos”</strong> (somente
            membros da equipe com permissão de criação podem abrir tópicos; os demais membros podem responder aos
            tópicos existentes, quando não arquivados).
          </li>
          <li>
            Os tópicos podem ser dos tipos <strong>Discussão</strong>, <strong>Dúvida</strong>,{" "}
            <strong>Tutorial</strong>, <strong>Compartilhamento de material</strong> ou{" "}
            <strong>Apresentação de projeto</strong>, e podem receber até <strong>5 tags</strong> normalizadas, com no
            máximo 30 caracteres cada.
          </li>
          <li>
            As mensagens usam formatação BBCode limitada às tags <span className="font-code">b</span>,{" "}
            <span className="font-code">i</span>, <span className="font-code">u</span>,{" "}
            <span className="font-code">list</span>, <span className="font-code">quote</span>,{" "}
            <span className="font-code">url</span> e <span className="font-code">code</span> (com linguagem). Não há
            suporte a imagens (<span className="font-code">[img]</span>) nem a HTML; links são aceitos apenas com
            protocolo http ou https e são exibidos com atributos de segurança.
          </li>
          <li>
            <strong>Limites técnicos:</strong> título de 5 a 120 caracteres; mensagem de 2 a 20.000 caracteres; intervalo
            mínimo de 30 segundos entre a criação de tópicos e de 10 segundos entre respostas; tetos diários de 20
            tópicos e 300 mensagens por pessoa, considerando o fuso horário de Brasília.
          </li>
          <li>
            Você pode <strong>editar</strong> as suas próprias mensagens (e o título do tópico, na primeira mensagem)
            durante até 24 horas após a publicação, desde que o tópico não esteja fechado e a mensagem não esteja oculta.
            A edição registra a data e o responsável, e o histórico de moderação pode registrar alterações feitas pela
            equipe.
          </li>
          <li>
            A primeira mensagem de cada tópico é a abertura do tópico e não pode ser excluída isoladamente: para removê-la
            é necessário excluir o tópico inteiro.
          </li>
        </ul>

        <h3 id="forum-modificacao">B.3. Moderação, denúncias e advertências</h3>
        <ul>
          <li>
            A moderação do fórum é exercida pelo <strong>Super Admin</strong> e por administradores com acesso ao módulo{" "}
            <strong>Fórum</strong>. Qualquer ação liberada no módulo (criar, editar ou excluir) permite acessar o painel
            do fórum e consultar denúncias, advertências e histórico de moderação:
            <ul>
              <li>
                <strong>criar:</strong> abrir tópicos e anúncios em subfóruns “só equipe” e mover tópicos para eles;
              </li>
              <li>
                <strong>editar:</strong> fixar, fechar, mover, ocultar/reexibir, editar mensagens e títulos, marcar ou
                desmarcar tópicos como resolvidos, aplicar advertências, resolver ou reabrir denúncias;
              </li>
              <li>
                <strong>excluir:</strong> excluir definitivamente tópicos e mensagens (respeitada a proteção da primeira
                mensagem).
              </li>
            </ul>
          </li>
          <li>
            A criação, edição e exclusão de categorias e subfóruns, a estrutura do fórum, os papéis das contas e a
            suspensão de usuários são exclusivos do <strong>Super Admin</strong> e ficam na área administrativa de
            usuários. Advertências aplicadas pelo fórum <strong>não suspendem nem inativam</strong> automaticamente a
            conta.
          </li>
          <li>
            Tópicos podem ser fixados, fechados para respostas, transformados em anúncio, ocultados, movidos de
            subfórum (com indicação de origem) e marcados como resolvidos pelo autor ou pela equipe com permissão de
            moderação. Mensagens podem ser ocultadas ou excluídas e, quando editadas, exibem indicação de edição.
          </li>
          <li>
            <strong>Denúncias:</strong> qualquer membro ativo pode denunciar uma mensagem que viole as regras, informando
            um motivo de 5 a 500 caracteres. Não é possível denunciar a própria mensagem nem manter mais de uma denúncia
            aberta por pessoa para a mesma mensagem. A denúncia fica visível para quem denunciou e para a equipe do
            fórum; a equipe com permissão de edição pode marcá-la como resolvida ou reabri-la, sem que isso oculte ou
            exclua a mensagem automaticamente.
          </li>
          <li>
            <strong>Advertências:</strong> a equipe com permissão de edição pode registrar advertências com motivo de 5
            a 500 caracteres, observada a hierarquia (administradores advertem usuários; o Super Admin pode advertir
            administradores e usuários; ninguém pode advertir a si mesmo). As advertências ficam registradas no histórico
            de moderação e não apagam nem ocultam automaticamente o conteúdo.
          </li>
          <li>
            As ações de moderação (criação de tópicos pela equipe, edições, exclusões, moderação de tópicos e mensagens,
            advertências, denúncias e alterações de categorias) são registradas em auditoria, com autor, data, ação, alvo
            e alterações relevantes, com leitura restrita à equipe do fórum. A administração pode editar, ocultar ou
            excluir conteúdos que violem estes Termos, a lei ou as regras do subfórum.
          </li>
        </ul>

        <h3 id="forum-interacoes">B.4. Curtidas, favoritos, acompanhamento e notificações</h3>
        <ul>
          <li>
            Você pode curtir tópicos, favoritá-los e acompanhá-los para receber notificações de novas respostas. O
            acompanhamento notifica sobre <strong>todas as respostas</strong> do tópico; não há opção de acompanhar
            apenas respostas específicas ou categorias.
          </li>
          <li>
            As notificações do fórum são exibidas apenas no próprio site, nos tipos <strong>resposta</strong> (alguém
            respondeu à sua mensagem) e <strong>acompanhado</strong> (nova resposta em tópico que você acompanha), e
            podem ser marcadas como lidas. O fórum não envia e-mails de notificação. Notificações lidas são removidas
            após 90 dias e as não lidas após 180 dias, por rotina de limpeza.
          </li>
          <li>
            O fórum não possui contagem de visualizações, indicador de “online agora”, moderador por categoria, menções
            com <span className="font-code">@</span>, envio de imagens ou pedido de exclusão de conteúdo pelo próprio
            fórum. Pedidos de exclusão de conta ou de dados seguem o canal indicado no item A.11.
          </li>
        </ul>

        <h3 id="forum-conteudo">B.5. Conteúdo do fórum, licença e conduta</h3>
        <ul>
          <li>
            Aplicam-se ao fórum as proibições de conduta do item A.3. Além delas, não publique dados pessoais de
            terceiros, conteúdo ofensivo, discriminatório, spam, golpes, malware ou material que viole direitos autorais
            ou a integridade acadêmica.
          </li>
          <li>
            O conteúdo do fórum é visível apenas para membros ativos autenticados, não sendo exibido publicamente na
            internet, ressalvadas áreas ocultas, tópicos ou mensagens ocultas, que ficam restritas à equipe do fórum.
            Ainda assim, evite compartilhar informações sensíveis ou confidenciais.
          </li>
          <li>
            Você mantém a titularidade do conteúdo que publica no fórum e declara ter os direitos necessários para
            compartilhá-lo. Ao publicar, você concede à Conexão TI uma licença gratuita, não exclusiva e mundial para
            hospedar, exibir e reproduzir esse conteúdo no fórum pelo tempo em que ele permanecer publicado, bem como
            manter cópias anonimizadas ou registros de moderação nos termos da Política de Privacidade.
          </li>
          <li>
            A administração pode editar, ocultar ou excluir conteúdos que violem estes Termos, a lei ou as regras do
            subfórum. A exclusão feita pela moderação (ação <strong>excluir</strong>) é <strong>definitiva</strong> e
            remove o tópico ou a mensagem do fórum, com seus vínculos (tags, curtidas, favoritos, acompanhamentos e
            notificações relacionados); denúncias e registros de auditoria podem permanecer para histórico, sem o
            conteúdo excluído.
          </li>
          <li>
            A edição de mensagens pela equipe e a moderação de tópicos geram registro de auditoria, e o autor poderá
            visualizar a indicação de edição na mensagem.
          </li>
        </ul>

        <h3 id="forum-armazenamento">B.6. Limites de armazenamento e disponibilidade do fórum</h3>
        <ul>
          <li>
            O fórum utiliza o mesmo banco de dados do site. Para preservar o funcionamento do serviço, adota-se um limite
            de referência de <strong>400 MB</strong> de uso do banco: a partir de <strong>80% (320 MB)</strong> a equipe
            recebe aviso no painel; ao atingir <strong>100%</strong>, novas publicações e respostas são{" "}
            <strong>bloqueadas automaticamente</strong> até que o espaço seja liberado.
          </li>
          <li>
            Nenhum conteúdo é apagado automaticamente em razão do limite de armazenamento. A leitura do fórum continua
            disponível durante o bloqueio. A liberação de espaço pode ocorrer por exclusão de tópicos ou mensagens pela
            moderação (ação <strong>excluir</strong>), que remove o conteúdo definitivamente e registra a ação na
            auditoria, ou por ampliação do plano de infraestrutura.
          </li>
          <li>
            O fórum é oferecido no estado em que se encontra, sem garantia de disponibilidade ininterrupta, e pode passar
            por manutenção, alterações de estrutura ou ser descontinuado, observados os avisos cabíveis na área de
            membros.
          </li>
        </ul>

        <h3 id="forum-exclusao">B.7. Exclusão da conta, anonimização e privacidade no fórum</h3>
        <ul>
          <li>
            A exclusão ou inativação da conta pode ser solicitada pelo canal de contato indicado no item A.11 (não há
            pedido de exclusão pelo próprio fórum). Após a confirmação da identidade e o processamento do pedido, o
            acesso ao fórum é encerrado.
          </li>
          <li>
            No fórum, as <strong>mensagens e tópicos publicados são anonimizados</strong> (o vínculo com o seu perfil é
            removido e a autoria passa a ser exibida como “Conta removida”) para preservar a continuidade das discussões,
            salvo se a remoção do conteúdo for exigida por lei ou solicitada com fundamento jurídico aplicável.
          </li>
          <li>
            Também são apagados ou desvinculados: biografia e assinatura do perfil do fórum, curtidas, favoritos,
            acompanhamentos e notificações; os registros de denúncias e de auditoria perdem o vínculo com a pessoa
            (identificadores de denunciante, moderador ou autor são anulados), permanecendo apenas como histórico de
            moderação.
          </li>
          <li>
            Os dados pessoais tratados no fórum, suas finalidades, bases legais, prazos e direitos do titular estão
            detalhados na Parte B da <Link href="/privacidade">Política de Privacidade</Link>.
          </li>
        </ul>

        <h3 id="forum-encerramento">B.8. Descumprimento, sanções e encerramento do acesso ao fórum</h3>
        <ul>
          <li>
            O descumprimento destes Termos ou das regras de um subfórum pode resultar em advertência, edição, ocultação
            ou exclusão de conteúdo, fechamento de tópico, restrição de participação ou suspensão/inativação da conta
            pela administração, sem prejuízo das medidas legais cabíveis.
          </li>
          <li>
            A aplicação de advertência não suspende a conta. A suspensão ou inativação, quando necessária, é feita
            manualmente na administração de usuários e registrada na auditoria.
          </li>
          <li>
            A exclusão definitiva de conteúdo pela moderação é irreversível e libera espaço no banco de dados, conforme o
            item B.6.
          </li>
        </ul>

        <h3 id="forum-contato">B.9. Legislação aplicável e contato sobre o fórum</h3>
        <p>
          A Parte B destes Termos é regida pelas leis da República Federativa do Brasil, incluindo a LGPD (Lei nº
          13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014), no que couber. Dúvidas, denúncias de conteúdo
          ou solicitações relacionadas ao fórum podem ser enviadas pelo canal de{" "}
          <Link href="/contato">Contato</Link> ou para {contactLink}. Em caso de divergência, aplica-se o disposto no
          item A.10.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
