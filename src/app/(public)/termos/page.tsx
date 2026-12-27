import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/public/legal-page";
import { getContactEmail } from "@/lib/env";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.termos, path: "/termos" });

const LAST_UPDATED = "26 de dezembro de 2026";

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
      intro="Estas são as regras para participar da Conexão TI. Ao navegar, criar uma conta ou usar qualquer funcionalidade do site, você declara que leu e concorda com estes Termos e com a Política de Privacidade."
      updatedAt={LAST_UPDATED}
    >
      <LegalSection id="aceitacao" title="1. Aceitação e objeto">
        <p>
          Estes Termos de Uso regulam o acesso e a utilização do site e dos serviços da <strong>Conexão TI</strong>,
          comunidade de estudantes e profissionais de tecnologia mantida pela sua administração voluntária. O site
          reúne conteúdos educacionais, canais oficiais, projetos, dúvidas, biblioteca de materiais e uma área de membros
          com calendário, avisos e recursos administrativos.
        </p>
        <p>
          Se você não concordar com estes Termos ou com a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>, não utilize o site. O uso continuado após alterações
          significa que você concorda com a versão vigente.
        </p>
      </LegalSection>

      <LegalSection id="conta" title="2. Conta, códigos de acesso e elegibilidade">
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

      <LegalSection id="perfis" title="3. Perfis e funcionalidades">
        <ul>
          <li>
            <strong>Usuário:</strong> acessa a área de membros com a home logada, calendário, avisos, biblioteca
            (download de arquivos), envio de perguntas, envio de mensagens de suporte e feedback pela página{" "}
            <Link href="/contato">Contato</Link> e gerenciamento dos próprios projetos, observados os limites técnicos
            vigentes (por exemplo, até 5 projetos ativos por usuário).
          </li>
          <li>
            <strong>Administrador:</strong> acessa os módulos do painel para os quais tiver permissão concedida pelo
            Super Admin, podendo criar, editar ou excluir conteúdos e moderar a comunidade conforme o módulo.
          </li>
          <li>
            <strong>Super Admin:</strong> administra a comunidade, incluindo usuários, permissões, grupos, chaves de
            acesso e auditoria.
          </li>
        </ul>
        <p>
          As funcionalidades podem variar conforme o perfil, as permissões concedidas e a evolução do site. Perfis
          administrativos são atos de confiança da comunidade e não geram direito adquirido à manutenção das permissões.
        </p>
      </LegalSection>

      <LegalSection id="conduta" title="4. Conduta e uso aceitável">
        <p>Ao usar a Conexão TI, você se compromete a agir com respeito e colaboração. É proibido:</p>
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
          <li>compartilhar, vender ou divulgar publicamente códigos de acesso, ou utilizá-los para fins que não sejam o cadastro de participantes;</li>
          <li>usar os materiais da biblioteca para fins comerciais ou redistribuí-los sem autorização dos titulares.</li>
        </ul>
        <p>
          Se você encontrar uma vulnerabilidade de segurança, relate-a de forma responsável pelo canal de{" "}
          <Link href="/contato">Contato</Link>, sem explorar a falha, acessar dados de terceiros ou divulgá-la antes da
          correção.
        </p>
      </LegalSection>

      <LegalSection id="conteudo" title="5. Conteúdo enviado por membros">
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
            Você é o único responsável pelo conteúdo que publicar e pelas consequências do seu uso.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="biblioteca" title="6. Biblioteca, propriedade intelectual e ouvidoria">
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

      <LegalSection id="privacidade" title="7. Privacidade e proteção de dados">
        <p>
          O tratamento dos seus dados pessoais segue a nossa <Link href="/privacidade">Política de Privacidade</Link>,
          que integra estes Termos e explica os dados coletados, as finalidades, as bases legais, o compartilhamento com
          operadores, os cookies essenciais, os prazos de retenção e os direitos previstos na Lei Geral de Proteção de
          Dados (LGPD, Lei nº 13.709/2018).
        </p>
        <p>
          Pedidos relacionados aos seus dados podem ser feitos pelo canal de contato ({contactLink}) com o assunto
          “LGPD”.
        </p>
      </LegalSection>

      <LegalSection id="disponibilidade" title="8. Disponibilidade, alterações e encerramento">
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
            aos recursos de membro é perdido; conteúdos públicos já publicados podem permanecer no site com a autoria
            anonimizada, conforme a Política de Privacidade.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="responsabilidade" title="9. Limitação de responsabilidade">
        <p>
          Na máxima extensão permitida pela legislação aplicável, a Conexão TI, sua administração e seus administradores
          voluntários não respondem por danos indiretos, lucros cessantes, perda de oportunidade ou de dados decorrentes
          do uso ou da indisponibilidade do site, de conteúdo de terceiros, de links externos ou de decisões tomadas com
          base em informações educacionais e de carreira disponibilizadas no site, que têm caráter informativo e não
          garantem resultados.
        </p>
        <p>
          Nada nestes Termos afasta direitos indisponíveis previstos na legislação brasileira, inclusive o Código de
          Defesa do Consumidor, quando aplicável.
        </p>
      </LegalSection>

      <LegalSection id="alteracoes-termos" title="10. Alterações dos Termos">
        <p>
          Estes Termos podem ser atualizados para refletir mudanças no site, na comunidade ou na legislação. A data da
          última atualização aparece no topo da página. Alterações relevantes serão comunicadas no site ou por aviso na
          área de membros; o uso continuado após a atualização indica concordância com os novos Termos.
        </p>
      </LegalSection>

      <LegalSection id="lei-foro" title="11. Lei aplicável e solução de conflitos">
        <p>
          Estes Termos são regidos pelas leis da República Federativa do Brasil. Em caso de divergência, as partes
          buscarão primeiramente uma solução amigável pelo canal de contato. Se necessário, será competente o juízo
          determinado pela legislação aplicável, incluindo o foro do domicílio do usuário quando assim previsto em lei.
        </p>
      </LegalSection>

      <LegalSection id="contato-termos" title="12. Contato">
        <p>
          Dúvidas sobre estes Termos podem ser enviadas para {contactLink} ou pelos canais oficiais listados na página{" "}
          <Link href="/contato">Contato</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
