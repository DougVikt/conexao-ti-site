-- ============================================================
-- Conexão TI — seed base (gerado por scripts/generate-seed.mjs)
-- Fontes: main/js/dados/*.js + decisões do ACAO-PLANO.md (seções 6.6, 7 e 8).
-- Idempotente: pode ser executado mais de uma vez no mesmo banco.
-- ============================================================
begin;

-- Avatares: padrão (is_default) + 10 avatares pré-definidos
insert into public.profile_avatars (slug, image_url, display_order, is_default, is_active) values
  ('generico', '/avatares/generico.png', 0, true, true),
  ('perfil01', '/avatares/perfil01.png', 1, false, true),
  ('perfil02', '/avatares/perfil02.png', 2, false, true),
  ('perfil03', '/avatares/perfil03.png', 3, false, true),
  ('perfil04', '/avatares/perfil04.png', 4, false, true),
  ('perfil05', '/avatares/perfil05.png', 5, false, true),
  ('perfil06', '/avatares/perfil06.png', 6, false, true),
  ('perfil07', '/avatares/perfil07.png', 7, false, true),
  ('perfil08', '/avatares/perfil08.png', 8, false, true),
  ('perfil09', '/avatares/perfil09.png', 9, false, true),
  ('perfil10', '/avatares/perfil10.png', 10, false, true)
on conflict (slug) do nothing;

-- Grupos/comunidades iniciais
insert into public.groups (name, slug, description) values
  ('ADS', 'ads', 'Análise e Desenvolvimento de Sistemas'),
  ('Engenharia de Software', 'engenharia-de-software', 'Bacharelado em Engenharia de Software'),
  ('Redes de Computadores', 'redes-de-computadores', 'Tecnólogo em Redes de Computadores'),
  ('Ciência de Dados', 'ciencia-de-dados', 'Tecnólogo em Ciência de Dados'),
  ('Cibersegurança', 'ciberseguranca', 'Tecnólogo em Cibersegurança')
on conflict (slug) do nothing;

-- Categorias de perguntas (9)
insert into public.question_categories (slug, label, display_order, is_active) values
  ('biblioteca', 'Biblioteca', 1, true),
  ('acesso', 'Acesso', 2, true),
  ('redes', 'Redes', 3, true),
  ('eventos', 'Eventos', 4, true),
  ('trilhas', 'Trilhas', 5, true),
  ('geral', 'Geral', 6, true),
  ('atividade', 'Atividade', 7, true),
  ('prova', 'Prova', 8, true),
  ('complementares', 'Complementares', 9, true)
on conflict (slug) do nothing;

-- 6 canais oficiais (Google Drive → Biblioteca interna /biblioteca)
insert into public.social_channels (name, handle, url, icon, badge, description, cta, display_order, is_active)
select v.name, v.handle, v.url, v.icon, v.badge, v.description, v.cta, v.display_order, v.is_active
from (values
  ('Instagram Oficial', '@conexaoti_', 'https://www.instagram.com/conexaoti_/', 'bi-instagram', 'Dicas & Bastidores', 'Carrosséis técnicos, novidades da área, enquetes de tecnologia e destaque dos projetos dos alunos.', 'Seguir @conexaoti_', 1, true),
  ('LinkedIn · Página Oficial', 'Conexão TI (Company)', 'https://www.linkedin.com/company/conex%C3%A3o-ti/home/', 'bi-linkedin', 'Página Oficial', 'Acompanhe publicações oficiais, parcerias acadêmicas e novidades institucionais da comunidade.', 'Seguir Página', 2, true),
  ('LinkedIn · Grupo Oficial', 'Grupo Conexão TI', 'https://www.linkedin.com/groups/40314001/', 'bi-linkedin', 'Grupo Oficial', 'Participe do grupo oficial no LinkedIn para trocar experiências, acompanhar vagas e ampliar seu networking.', 'Entrar no Grupo', 3, true),
  ('Discord da Comunidade', 'Servidor de Estudos & Voz', 'https://discord.gg/K5qquv4TfA', 'bi-discord', 'Pair Programming & Voz', 'Canais de texto e voz para tirar dúvidas de código, estudar em grupo e trocar ideias.', 'Entrar no Discord', 4, true),
  ('Biblioteca da Comunidade', 'Biblioteca Central Conexão TI', '/biblioteca', 'bi-journal-bookmark', 'Material Acadêmico', 'Resumos em PDF, provas anteriores, exercícios resolvidos, slides e materiais de apoio organizados por matéria.', 'Acessar Biblioteca', 5, true),
  ('WhatsApp da Comunidade', 'Grupo Oficial Conexão TI', 'https://chat.whatsapp.com/GV7oWrSgWoIJ9DYlEh9h18', 'bi-whatsapp', 'Grupo Oficial', 'Avisos rápidos, dúvidas de última hora, oportunidades de estágio e networking direto com a comunidade.', 'Entrar no Grupo', 6, true)
) as v(name, handle, url, icon, badge, description, cta, display_order, is_active)
where not exists (
  select 1 from public.social_channels sc
  where sc.url = v.url or sc.name = v.name
);

-- Cursos de graduação (12) + grade curricular
insert into public.courses (slug, name, degree_type, semesters, area, icon, summary, objective, example_project, work_areas, strengths, display_order) values
  ('ads', 'Análise e Desenvolvimento de Sistemas', 'tecnologo', 5, 'dev', 'bi-code-square', 'Formação prática e rápida para quem quer construir sistemas e entrar no mercado.', 'Formar profissionais para analisar, projetar, desenvolver e manter sistemas de informação, com forte base prática em programação e banco de dados. É o caminho mais direto para quem quer começar a trabalhar em desenvolvimento.', 'Desenvolver um sistema de controle de estoque com cadastro de produtos, login, relatórios e publicação na web.', 'Desenvolvimento web e back-end, análise de sistemas, suporte a aplicações, testes de software e administração de bancos de dados.', 'Curso mais curto e direcionado ao mercado, com aprendizado prático desde os primeiros semestres.', 1),
  ('engenharia-de-software', 'Engenharia de Software', 'bacharelado', 8, 'dev', 'bi-braces', 'Formação completa para projetar, construir e manter sistemas com qualidade.', 'O principal objetivo desse curso é ensinar a desenvolver sistemas e programas de computador de maneira profissional. O estudante aprende desde a lógica de programação até o planejamento, construção, testes e manutenção de aplicações.', 'Desenvolver um sistema de vendas e estoque, com cadastro de clientes, banco de dados, relatórios e controle de acesso.', 'Desenvolvimento de software, programação back-end, desenvolvimento web, testes de software, automação e, com especialização, segurança de aplicações.', 'Formação direcionada à construção de sistemas e aplicações utilizadas pelas empresas.', 2),
  ('ciencia-da-computacao', 'Ciência da Computação', 'bacharelado', 8, 'dev', 'bi-cpu', 'Fundamentos da computação, algoritmos e IA para resolver problemas complexos.', 'O principal objetivo é compreender profundamente os fundamentos da computação, os algoritmos e as tecnologias utilizadas para resolver problemas. Além de aprender programação, o estudante investiga como os computadores processam informações e como desenvolver soluções eficientes e inteligentes.', 'Desenvolver um programa capaz de analisar milhares de registros, identificar padrões e otimizar o processamento de informações.', 'Desenvolvimento de software, análise de dados, inteligência artificial, programação, automação e, com formação complementar, cibersegurança.', 'Formação mais ampla nos fundamentos da computação, com disciplinas específicas de algoritmos, matemática computacional e IA.', 3),
  ('sistemas-de-informacao', 'Sistemas de Informação', 'bacharelado', 8, 'dev', 'bi-diagram-3', 'Tecnologia aplicada aos processos, dados e decisões das organizações.', 'Formar profissionais capazes de conectar tecnologia e negócio, entendendo os processos das organizações e projetando sistemas que apoiem a gestão. O curso equilibra programação, banco de dados, infraestrutura e administração.', 'Implantar um sistema de gestão escolar integrando matrículas, notas, financeiro e relatórios gerenciais.', 'Análise e desenvolvimento de sistemas, consultoria de TI, gestão de projetos, BI, administração de dados e coordenação de equipes.', 'Visão híbrida entre tecnologia e negócio, útil para quem quer atuar em consultoria, gestão ou análise.', 4),
  ('ciencia-de-dados', 'Ciência de Dados', 'tecnologo', 6, 'dados', 'bi-graph-up-arrow', 'Dados, estatística e programação para transformar informação em decisão.', 'Formar profissionais para coletar, tratar, analisar e interpretar grandes volumes de dados. O foco é transformar dados em informação útil para decisões de negócio, pesquisa e desenvolvimento de produtos.', 'Analisar dados de vendas, identificar padrões de consumo e construir um dashboard que oriente as decisões da empresa.', 'Análise e ciência de dados, BI, engenharia de dados, pesquisa de mercado e times de produto.', 'Base quantitativa forte e foco em resolver problemas reais com dados.', 5),
  ('ia-e-tecnologia', 'IA e Tecnologia', 'tecnologo', 6, 'dados', 'bi-robot', 'Formação aplicada para criar soluções com inteligência artificial.', 'Formar profissionais para aplicar inteligência artificial em produtos e processos, unindo programação, dados e modelos de aprendizado de máquina. O curso prioriza a construção de soluções práticas e o uso responsável da tecnologia.', 'Criar um assistente que lê documentos da empresa e responde perguntas com base no conteúdo, usando busca e modelos de linguagem.', 'Ciência e engenharia de dados, desenvolvimento de produtos com IA, automação, análise de dados e pesquisa aplicada.', 'Foco aplicado em IA e tecnologias emergentes, com espaço para projetos práticos ao longo do curso.', 6),
  ('redes-de-computadores', 'Redes de Computadores', 'tecnologo', 5, 'infra', 'bi-router', 'Infraestrutura, conectividade e segurança para manter tudo online.', 'Formar profissionais para planejar, implantar, administrar e monitorar redes de computadores. O estudante aprende desde a configuração de equipamentos até a segurança e a conectividade em ambientes corporativos.', 'Montar a rede de um escritório com VLANs, Wi-Fi, regras de firewall e monitoramento dos equipamentos.', 'Administração de redes, infraestrutura, NOC, telecomunicações, cloud networking e suporte especializado.', 'Base sólida em infraestrutura, com forte demanda e caminho natural para certificações de mercado.', 7),
  ('computacao-em-nuvem', 'Computação em Nuvem', 'tecnologo', 5, 'infra', 'bi-cloud', 'Projetar e operar ambientes em nuvem com escala, custo e segurança.', 'Formar profissionais para projetar, implantar e administrar aplicações e serviços em nuvem. O foco é disponibilidade, automação, segurança e controle de custos em plataformas como AWS, Azure e Google Cloud.', 'Migrar uma aplicação para a nuvem usando containers, banco de dados gerenciado, balanceamento de carga e monitoramento.', 'Cloud engineer, DevOps, SRE, administração de infraestrutura, arquitetura de soluções e suporte em nuvem.', 'Demanda crescente e foco nas práticas que as empresas usam para operar em escala.', 8),
  ('engenharia-da-computacao', 'Engenharia da Computação', 'bacharelado', 10, 'infra', 'bi-motherboard', 'Programação, eletrônica e hardware para criar soluções completas.', 'O principal objetivo é integrar computadores, programação, eletrônica e equipamentos tecnológicos. Diferentemente dos outros cursos, Engenharia da Computação também prepara o estudante para desenvolver soluções que envolvem componentes físicos, sensores e dispositivos eletrônicos.', 'Desenvolver um dispositivo com sensores que monitore equipamentos industriais e envie informações automaticamente para um sistema.', 'Automação industrial, sistemas embarcados, desenvolvimento de dispositivos, Internet das Coisas, programação e, com especialização, segurança de sistemas industriais.', 'Combinação entre programação, eletrônica, infraestrutura e automação de equipamentos.', 9),
  ('ciberseguranca', 'Cibersegurança', 'tecnologo', 5, 'seguranca', 'bi-shield-lock', 'Proteger sistemas, redes e dados contra ameaças reais.', 'Formar profissionais para identificar vulnerabilidades, prevenir ataques e responder a incidentes de segurança. O curso combina fundamentos de redes, sistemas operacionais e práticas ofensivas e defensivas.', 'Realizar um teste de invasão controlado em um laboratório, documentar as falhas encontradas e propor as correções.', 'SOC, pentest, análise de vulnerabilidades, segurança de redes, resposta a incidentes e consultoria em segurança.', 'Formação prática em uma área com alta demanda e escassez de profissionais.', 10),
  ('seguranca-da-informacao', 'Segurança da Informação', 'tecnologo', 5, 'seguranca', 'bi-file-earmark-lock', 'Políticas, controles e governança para proteger a informação.', 'Formar profissionais para proteger a informação em todo o seu ciclo de vida, combinando tecnologia, processos e conformidade. O curso prepara para definir políticas, avaliar riscos e garantir a continuidade do negócio.', 'Criar uma política de segurança e um plano de resposta a incidentes para uma empresa, incluindo classificação de dados e treinamento da equipe.', 'Segurança da informação, compliance, auditoria, gestão de riscos, apoio à privacidade e governança de TI.', 'Visão completa entre tecnologia, normas e proteção de dados, muito valorizada em empresas reguladas.', 11),
  ('gestao-de-ti', 'Gestão de TI', 'tecnologo', 5, 'gestao', 'bi-kanban', 'Administrar pessoas, projetos e recursos de tecnologia.', 'Formar profissionais para planejar e administrar a tecnologia dentro das organizações, alinhando recursos, processos e pessoas aos objetivos do negócio. O curso mistura base técnica com gestão.', 'Montar um plano de TI para uma pequena empresa, com orçamento, cronograma, indicadores e políticas de acesso.', 'Gestão de projetos, analista de TI, governança, coordenação de suporte, consultoria e liderança de equipes técnicas.', 'Visão de negócio e liderança sem abrir mão da base técnica.', 12)
on conflict (slug) do nothing;

insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'ads'), 1, 'Lógica de programação e algoritmos'),
  ((select id from public.courses where slug = 'ads'), 2, 'Programação web e mobile'),
  ((select id from public.courses where slug = 'ads'), 3, 'Banco de dados e SQL'),
  ((select id from public.courses where slug = 'ads'), 4, 'Engenharia de software e APIs'),
  ((select id from public.courses where slug = 'ads'), 5, 'Infraestrutura, cloud e segurança')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'engenharia-de-software'), 1, 'Algoritmos e programação de computadores'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 2, 'Desenvolvimento Front-End e Back-End'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 3, 'Modelagem e desenvolvimento de bancos de dados'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 4, 'Projeto e qualidade de software'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 5, 'Desenvolvimento de aplicativos móveis'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 6, 'Ciência de Dados e aplicações em IA'),
  ((select id from public.courses where slug = 'engenharia-de-software'), 7, 'Arquitetura em nuvem e segurança digital')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 1, 'Algoritmos e programação'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 2, 'Desenvolvimento de sistemas e bancos de dados'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 3, 'Ciência de Dados'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 4, 'Modelagem e treinamento de Inteligência Artificial'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 5, 'Visão Computacional'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 6, 'Modelagem Matemática Computacional'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 7, 'Análise e otimização de algoritmos'),
  ((select id from public.courses where slug = 'ciencia-da-computacao'), 8, 'Sistemas embarcados e segurança digital')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 1, 'Programação e estruturas de dados'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 2, 'Banco de dados e modelagem'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 3, 'Engenharia e análise de sistemas'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 4, 'Gestão de projetos e processos'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 5, 'Business Intelligence e análise de dados'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 6, 'Governança de TI e segurança'),
  ((select id from public.courses where slug = 'sistemas-de-informacao'), 7, 'Redes e infraestrutura')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'ciencia-de-dados'), 1, 'Python para dados'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 2, 'SQL e modelagem de dados'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 3, 'Estatística e probabilidade'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 4, 'Machine learning'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 5, 'Visualização e storytelling'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 6, 'ETL, big data e cloud'),
  ((select id from public.courses where slug = 'ciencia-de-dados'), 7, 'Ética e governança de dados')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 1, 'Python e fundamentos de programação'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 2, 'Estatística e análise de dados'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 3, 'Machine learning e deep learning'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 4, 'Processamento de linguagem natural'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 5, 'Visão computacional'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 6, 'MLOps e deploy de modelos'),
  ((select id from public.courses where slug = 'ia-e-tecnologia'), 7, 'Ética, LGPD e uso responsável de IA')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'redes-de-computadores'), 1, 'Fundamentos de redes e TCP/IP'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 2, 'Roteamento e switching'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 3, 'Redes sem fio e mobilidade'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 4, 'Servidores e sistemas operacionais'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 5, 'Segurança de redes e firewalls'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 6, 'Monitoramento e alta disponibilidade'),
  ((select id from public.courses where slug = 'redes-de-computadores'), 7, 'Cloud e redes híbridas')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 1, 'Fundamentos de cloud e virtualização'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 2, 'Redes e segurança em nuvem'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 3, 'Containers e Kubernetes'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 4, 'DevOps e infraestrutura como código'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 5, 'Banco de dados gerenciado'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 6, 'Observabilidade e monitoramento'),
  ((select id from public.courses where slug = 'computacao-em-nuvem'), 7, 'Arquitetura e custos (FinOps)')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 1, 'Programação de computadores'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 2, 'Sistemas embarcados'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 3, 'Internet das Coisas (IoT)'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 4, 'Programação distribuída'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 5, 'Redes inteligentes e conectividade'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 6, 'Projeto e prototipagem em eletroeletrônica'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 7, 'Modelagem e treinamento de IA'),
  ((select id from public.courses where slug = 'engenharia-da-computacao'), 8, 'Visão Computacional e fundamentos de engenharia')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'ciberseguranca'), 1, 'Fundamentos de redes e Linux'),
  ((select id from public.courses where slug = 'ciberseguranca'), 2, 'Segurança ofensiva e pentest'),
  ((select id from public.courses where slug = 'ciberseguranca'), 3, 'Segurança defensiva e SOC'),
  ((select id from public.courses where slug = 'ciberseguranca'), 4, 'Criptografia e identidade'),
  ((select id from public.courses where slug = 'ciberseguranca'), 5, 'Gestão de riscos e normas (ISO 27001, NIST)'),
  ((select id from public.courses where slug = 'ciberseguranca'), 6, 'Forense digital e resposta a incidentes'),
  ((select id from public.courses where slug = 'ciberseguranca'), 7, 'Segurança em nuvem')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 1, 'Gestão de segurança da informação'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 2, 'Criptografia e proteção de dados'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 3, 'Redes e segurança de sistemas'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 4, 'Normas, auditoria e LGPD'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 5, 'Gestão de riscos e continuidade'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 6, 'Segurança em nuvem'),
  ((select id from public.courses where slug = 'seguranca-da-informacao'), 7, 'Resposta a incidentes')
on conflict (course_id, position) do nothing;
insert into public.course_curriculum_items (course_id, position, name) values
  ((select id from public.courses where slug = 'gestao-de-ti'), 1, 'Fundamentos de TI e infraestrutura'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 2, 'Gestão de projetos e metodologias ágeis'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 3, 'Governança de TI e ITIL'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 4, 'Banco de dados e sistemas'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 5, 'Segurança e LGPD'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 6, 'Orçamento e contratos de TI'),
  ((select id from public.courses where slug = 'gestao-de-ti'), 7, 'Liderança e comunicação')
on conflict (course_id, position) do nothing;

-- Cursos complementares (60) + tags
insert into public.complementary_courses (title, platform, category, description, level, duration_label, access_type, language, url, is_active) values
  ('Algoritmos e Lógica de Programação', 'Curso em Vídeo', 'programacao', 'Primeiros passos em lógica, variáveis, condições e laços, com exercícios práticos e linguagem simples.', 'Iniciante', '40h', 'gratuito', 'Português', 'https://www.cursoemvideo.com/curso/curso-de-algoritmo/', true),
  ('Python 3 — do zero ao avançado', 'Curso em Vídeo', 'programacao', 'Trilha completa de Python em três módulos, cobrindo sintaxe, estruturas de dados, funções e módulos.', 'Iniciante', '120h', 'gratuito', 'Português', 'https://www.cursoemvideo.com/curso/python-3-mundo-1/', true),
  ('Certificações de programação', 'freeCodeCamp', 'programacao', 'Trilhas práticas de HTML, CSS, JavaScript, Python e banco de dados, com projetos e certificados gratuitos.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Português e inglês', 'https://www.freecodecamp.org/portuguese/learn/', true),
  ('CS50 — Introdução à Ciência da Computação', 'Harvard', 'programacao', 'Um dos cursos introdutórios mais respeitados do mundo, com aulas de algoritmos, C, Python e SQL.', 'Intermediário', '12 semanas', 'gratuito', 'Inglês', 'https://cs50.harvard.edu/x/', true),
  ('JavaScript moderno, do básico ao avançado', 'JavaScript.info', 'programacao', 'Tutorial textual completo com exemplos executáveis, ideal para consolidar a linguagem e o ecossistema.', 'Intermediário', 'Autoestudo', 'gratuito', 'Inglês', 'https://javascript.info/', true),
  ('Aprender desenvolvimento web', 'MDN Web Docs', 'programacao', 'Guia oficial da Mozilla para HTML, CSS e JavaScript, com exemplos, referências e boas práticas de acessibilidade.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development', true),
  ('Prática de código com mentoria', 'Exercism', 'programacao', 'Exercícios em dezenas de linguagens com revisão de mentores e trilhas guiadas por conceito.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Inglês', 'https://exercism.org/', true),
  ('Pro Git — livro completo', 'Git SCM', 'programacao', 'Livro oficial e gratuito sobre Git, com capítulos em português sobre branches, merges e fluxos de trabalho.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://git-scm.com/book/pt-br/v2', true),
  ('GitHub Skills', 'GitHub', 'programacao', 'Cursos interativos direto no GitHub para aprender Git, GitHub Actions, Pages e colaboração em projetos.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://skills.github.com/', true),
  ('Bootcamps e desafios de código', 'DIO', 'programacao', 'Bootcamps gratuitos com empresas parceiras, desafios de código e projetos para montar portfólio.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português', 'https://www.dio.me/', true),
  ('Formação Full Stack', 'Rocketseat', 'programacao', 'Trilhas de desenvolvimento web e mobile com foco em projeto real, comunidade e preparação para o mercado.', 'Intermediário', 'Assinatura', 'pago', 'Português', 'https://www.rocketseat.com.br/', true),
  ('Escola de tecnologia', 'Alura', 'programacao', 'Assinatura com centenas de cursos de programação, dados, infraestrutura, design e gestão.', 'Todos os níveis', 'Assinatura', 'pago', 'Português', 'https://www.alura.com.br/', true),
  ('Cursos livres com certificado', 'Prime Cursos', 'programacao', 'Cursos gratuitos de informática, programação, administração e outras áreas; o certificado é opcional e pago.', 'Iniciante', 'Autoestudo', 'freemium', 'Português', 'https://www.primecursos.com.br/cursos/', true),
  ('Cursos livres MOOC', 'Centro Paula Souza', 'programacao', 'Cursos gratuitos na modalidade MOOC, com certificado e opções em tecnologia, comunicação e áreas aplicadas.', 'Iniciante', '6 a 40h', 'gratuito', 'Português', 'https://cursosmooc.cps.sp.gov.br/', true),
  ('Programa Senac de Gratuidade', 'Senac EAD', 'programacao', 'Cursos livres e técnicos gratuitos, incluindo JavaScript, estrutura de dados com Python e LGPD, com certificação.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Português', 'https://www.ead.senac.br/gratuito/', true),
  ('Cursos de universidades', 'edX', 'programacao', 'Cursos online de universidades como Harvard, MIT e Berkeley; a auditoria é gratuita e o certificado é pago.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Inglês', 'https://www.edx.org/', true),
  ('Cursos gratuitos', 'Udemy', 'programacao', 'Catálogo de cursos gratuitos de programação, dados, design e gestão, com opção de comprar cursos pagos.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português e inglês', 'https://www.udemy.com/courses/free/', true),
  ('Micro-cursos de dados e machine learning', 'Kaggle Learn', 'dados', 'Cursos curtos e práticos de Python, pandas, SQL, visualização e introdução a machine learning.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://www.kaggle.com/learn', true),
  ('Python for Everybody', 'py4e', 'dados', 'Curso clássico e gratuito de Python com foco em dados, web scraping, SQL e visualização.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://www.py4e.com/', true),
  ('Machine Learning Crash Course', 'Google', 'dados', 'Curso intensivo do Google com vídeos, laboratórios e exercícios sobre modelos de machine learning.', 'Intermediário', '15h', 'gratuito', 'Português', 'https://developers.google.com/machine-learning/crash-course?hl=pt-br', true),
  ('Elements of AI', 'University of Helsinki', 'dados', 'Introdução conceitual à inteligência artificial, sem exigir programação, com foco em impacto e ética.', 'Iniciante', '30h', 'gratuito', 'Inglês', 'https://www.elementsofai.com/', true),
  ('Practical Deep Learning for Coders', 'fast.ai', 'dados', 'Curso prático de deep learning que começa com modelos prontos e avança para treinamento e deploy.', 'Intermediário', 'Autoestudo', 'gratuito', 'Inglês', 'https://course.fast.ai/', true),
  ('Cursos gratuitos de data science', 'Data Science Academy', 'dados', 'Seleção de cursos introdutórios gratuitos em português sobre Python, estatística, SQL e business intelligence.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://www.datascienceacademy.com.br/cursosgratuitos', true),
  ('SQLBolt — SQL interativo', 'SQLBolt', 'dados', 'Lições curtas e interativas para aprender SQL direto no navegador, do SELECT aos JOINs.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://sqlbolt.com/', true),
  ('OpenAI Academy', 'OpenAI', 'dados', 'Materiais e cursos sobre fundamentos de IA, engenharia de prompt e construção de aplicações com modelos.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Inglês', 'https://academy.openai.com/', true),
  ('Inteligência Artificial: impactos nos negócios e na sociedade', 'Insper', 'dados', 'Curso online gratuito do Insper com a AWS sobre fundamentos de IA, aplicações nos negócios e impacto social, com certificado.', 'Iniciante', '22h', 'gratuito', 'Português', 'https://ee.insper.edu.br/cursos/tecnologia-data-science/inteligencia-artificial-e-seus-impactos-nos-negocios-e-na-sociedade/', true),
  ('Cursos de redes e infraestrutura', 'Cisco Networking Academy', 'infra', 'Trilhas de networking, cybersecurity e IoT com laboratórios e certificações reconhecidas pelo mercado.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português e inglês', 'https://www.netacad.com/', true),
  ('Introduction to Linux', 'Linux Foundation', 'infra', 'Curso gratuito sobre fundamentos do Linux, linha de comando, arquivos, processos e administração básica.', 'Iniciante', '40h', 'gratuito', 'Inglês', 'https://training.linuxfoundation.org/training/introduction-to-linux/', true),
  ('Docker — Get Started', 'Docker', 'infra', 'Documentação guiada para criar imagens, rodar containers e publicar aplicações com Docker Compose.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://docs.docker.com/get-started/', true),
  ('Tutoriais de Kubernetes', 'Kubernetes', 'infra', 'Tutoriais oficiais em português para entender pods, deployments, serviços e escalabilidade.', 'Intermediário', 'Autoestudo', 'gratuito', 'Português', 'https://kubernetes.io/pt-br/docs/tutorials/', true),
  ('Treinamentos digitais AWS', 'AWS Skill Builder', 'infra', 'Cursos digitais gratuitos e trilhas de certificação para AWS Cloud, arquitetura e serviços gerenciados.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português e inglês', 'https://skillbuilder.aws/', true),
  ('Trilhas de aprendizado Microsoft', 'Microsoft Learn', 'infra', 'Módulos gratuitos de Azure, segurança, Dynamics e Power Platform, com laboratórios e certificações.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Português', 'https://learn.microsoft.com/pt-br/training/', true),
  ('Google Cloud Skills Boost', 'Google Cloud', 'infra', 'Trilhas e laboratórios práticos de Google Cloud, com conteúdos gratuitos e desafios de certificação.', 'Intermediário', 'Autoestudo', 'freemium', 'Português e inglês', 'https://www.skills.google/', true),
  ('Roadmap de DevOps', 'roadmap.sh', 'infra', 'Mapa visual e gratuito com as habilidades, ferramentas e conceitos necessários para atuar com DevOps.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Inglês', 'https://roadmap.sh/devops', true),
  ('Cursos EaD gratuitos', 'SENAI Findes', 'infra', 'Cursos a distância gratuitos e pagos do SESI/SENAI Espírito Santo em tecnologia, indústria, gestão e segurança do trabalho.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português', 'https://eadsenaies.com.br/', true),
  ('Laboratórios de cibersegurança', 'TryHackMe', 'seguranca', 'Salas guiadas e laboratórios práticos de Linux, redes, web e pentest, com trilhas para iniciantes.', 'Iniciante', 'Autoestudo', 'freemium', 'Inglês', 'https://tryhackme.com/', true),
  ('Hack The Box Academy', 'Hack The Box', 'seguranca', 'Máquinas e laboratórios desafiadores para praticar exploração, escalação de privilégios e segurança ofensiva.', 'Intermediário', 'Autoestudo', 'freemium', 'Inglês', 'https://www.hackthebox.com/', true),
  ('OWASP Top 10', 'OWASP', 'seguranca', 'Referência mundial das dez principais riscos de segurança em aplicações web, com exemplos e mitigações.', 'Intermediário', 'Autoestudo', 'gratuito', 'Inglês', 'https://owasp.org/projects/top-ten', true),
  ('Certificado profissional em cibersegurança', 'Google / Coursera', 'seguranca', 'Programa com fundamentos de segurança, redes, Linux, SIEM e resposta a incidentes, voltado ao primeiro emprego.', 'Iniciante', '6 meses', 'pago', 'Inglês', 'https://www.coursera.org/professional-certificates/google-cybersecurity', true),
  ('Introdução ao Hacking e Pentest 3.0', 'Solyd', 'seguranca', 'Curso gratuito de 16 horas com laboratórios práticos de reconhecimento, exploração web, Kali Linux e certificado.', 'Iniciante', '16h', 'gratuito', 'Português', 'https://solyd.com.br/p/introducao-ao-hacking-e-pentest-3/', true),
  ('Scrum Guide oficial', 'Scrum.org', 'gestao', 'Guia oficial e gratuito do Scrum, com papéis, eventos e artefatos explicados de forma direta.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português e inglês', 'https://scrumguides.org/', true),
  ('Cursos gratuitos com certificado', 'Fundação Bradesco', 'gestao', 'Cursos livres em português de Excel, gestão de projetos, informática e empreendedorismo, com certificado.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://www.ev.org.br/', true),
  ('Certificado profissional em gestão de projetos', 'Google / Coursera', 'gestao', 'Programa com metodologias ágeis e tradicionais, planejamento, riscos e comunicação com stakeholders.', 'Iniciante', '6 meses', 'pago', 'Inglês', 'https://www.coursera.org/professional-certificates/google-project-management', true),
  ('Cursos online de gestão', 'Sebrae', 'gestao', 'Cursos gratuitos de empreendedorismo, finanças, liderança e gestão para quem quer abrir ou organizar um negócio.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://loja.sebrae.com.br/cursos/cursos-online', true),
  ('Escola Virtual de Governo', 'Governo Federal', 'gestao', 'Catálogo público de cursos livres com certificado, incluindo gestão, dados, tecnologia e administração.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Português', 'https://www.escolavirtual.gov.br/', true),
  ('Cursos gratuitos online', 'FGV', 'gestao', 'Mais de 200 cursos gratuitos da FGV em administração, direito, economia, estratégia, tecnologia e outras áreas, com certificado.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Português', 'https://cursosgratuitos.fgv.br/', true),
  ('Cursos e pós-graduações', 'Conquer', 'gestao', 'Cursos curtos, imersões e pós-graduações em gestão, liderança, marketing e tecnologia, com conteúdos gratuitos no blog.', 'Todos os níveis', 'Cursos curtos', 'pago', 'Português', 'https://escolaconquer.com.br/', true),
  ('Cursos gratuitos de gestão', 'FM2S', 'gestao', 'Cursos gratuitos de Lean Six Sigma, qualidade, gestão de projetos e melhoria contínua, com certificação.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://www.fm2s.com.br/cursos/gratuitos', true),
  ('Cursos e imersões de negócios', 'StartSe', 'gestao', 'Imersões, cursos e programas de educação executiva em negócios, liderança, inovação e IA aplicada.', 'Intermediário', 'Imersões e cursos', 'pago', 'Português', 'https://www.startse.com/vitrine/', true),
  ('Cursos abertos da UFRGS', 'Lúmina', 'gestao', 'Mais de 100 MOOCs gratuitos da UFRGS em diversas áreas, com cronograma flexível e certificado da universidade.', 'Todos os níveis', '20 a 40h', 'gratuito', 'Português', 'https://lumina.ufrgs.br/', true),
  ('Cursos de gestão e melhoria contínua', 'Voitto', 'gestao', 'Cursos de Lean Six Sigma, gestão de projetos e melhoria contínua, com opções gratuitas e certificação.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português', 'https://www.voitto.com.br/', true),
  ('Cursos EAD gratuitos de logística', 'SEST SENAT', 'gestao', 'Cursos a distância gratuitos com certificado em logística, transporte, gestão e desenvolvimento profissional.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://ead.sestsenat.org.br/', true),
  ('Cursos gratuitos com professores da USP', 'Veduca', 'gestao', 'Cursos online gratuitos de professores da USP e de outras instituições, com opção de certificado pago.', 'Todos os níveis', 'Autoestudo', 'freemium', 'Português', 'https://veduca.org/', true),
  ('Cursos gratuitos de carreira', 'Nube', 'gestao', 'Cursos rápidos e gratuitos de administração do tempo, gestão de carreira, currículo e preparação para o mercado.', 'Iniciante', 'Autoestudo', 'gratuito', 'Português', 'https://www.nube.com.br/cursos-gratuitos', true),
  ('Inglês diário e gamificado', 'Duolingo', 'ingles', 'Lições curtas para praticar vocabulário, leitura e escuta todos os dias, com trilha adaptativa.', 'Iniciante', 'Autoestudo', 'freemium', 'Português', 'https://www.duolingo.com/', true),
  ('BBC Learning English', 'BBC', 'ingles', 'Aulas, vídeos e áudios gratuitos com inglês do dia a dia, notícias e pronúncia para todos os níveis.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Inglês', 'https://www.bbc.co.uk/learningenglish/', true),
  ('Recursos gratuitos de inglês', 'Cambridge English', 'ingles', 'Atividades, testes de nível e materiais oficiais para praticar leitura, escrita, escuta e pronúncia.', 'Todos os níveis', 'Autoestudo', 'gratuito', 'Inglês', 'https://www.cambridgeenglish.org/learners/', true),
  ('Figma Learn', 'Figma', 'design', 'Tutoriais oficiais de Figma, prototipagem, design systems e colaboração para começar em UI/UX.', 'Iniciante', 'Autoestudo', 'gratuito', 'Inglês', 'https://help.figma.com/hc/en-us/categories/360002051613-Figma-learn', true),
  ('Laws of UX', 'Laws of UX', 'design', 'Coleção gratuita de princípios de psicologia aplicados ao design de interfaces e experiências.', 'Intermediário', 'Autoestudo', 'gratuito', 'Inglês', 'https://lawsofux.com/', true),
  ('Certificado profissional em UX Design', 'Google / Coursera', 'design', 'Programa com pesquisa com usuários, wireframes, protótipos e estudos de caso para montar portfólio.', 'Iniciante', '6 meses', 'pago', 'Inglês', 'https://www.coursera.org/professional-certificates/google-ux-design', true)
on conflict (url) do nothing;

insert into public.complementary_course_tags (complementary_course_id, tag) values
  ((select id from public.complementary_courses where url = 'https://www.cursoemvideo.com/curso/curso-de-algoritmo/'), 'Lógica'),
  ((select id from public.complementary_courses where url = 'https://www.cursoemvideo.com/curso/curso-de-algoritmo/'), 'Base'),
  ((select id from public.complementary_courses where url = 'https://www.cursoemvideo.com/curso/python-3-mundo-1/'), 'Python'),
  ((select id from public.complementary_courses where url = 'https://www.cursoemvideo.com/curso/python-3-mundo-1/'), 'Back-end'),
  ((select id from public.complementary_courses where url = 'https://www.freecodecamp.org/portuguese/learn/'), 'Web'),
  ((select id from public.complementary_courses where url = 'https://www.freecodecamp.org/portuguese/learn/'), 'Projetos'),
  ((select id from public.complementary_courses where url = 'https://www.freecodecamp.org/portuguese/learn/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://cs50.harvard.edu/x/'), 'Algoritmos'),
  ((select id from public.complementary_courses where url = 'https://cs50.harvard.edu/x/'), 'Ciência da Computação'),
  ((select id from public.complementary_courses where url = 'https://javascript.info/'), 'JavaScript'),
  ((select id from public.complementary_courses where url = 'https://javascript.info/'), 'Front-end'),
  ((select id from public.complementary_courses where url = 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development'), 'HTML'),
  ((select id from public.complementary_courses where url = 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development'), 'CSS'),
  ((select id from public.complementary_courses where url = 'https://developer.mozilla.org/pt-BR/docs/Learn_web_development'), 'JavaScript'),
  ((select id from public.complementary_courses where url = 'https://exercism.org/'), 'Exercícios'),
  ((select id from public.complementary_courses where url = 'https://exercism.org/'), 'Mentoria'),
  ((select id from public.complementary_courses where url = 'https://git-scm.com/book/pt-br/v2'), 'Git'),
  ((select id from public.complementary_courses where url = 'https://git-scm.com/book/pt-br/v2'), 'Versionamento'),
  ((select id from public.complementary_courses where url = 'https://skills.github.com/'), 'GitHub'),
  ((select id from public.complementary_courses where url = 'https://skills.github.com/'), 'CI/CD'),
  ((select id from public.complementary_courses where url = 'https://www.dio.me/'), 'Bootcamp'),
  ((select id from public.complementary_courses where url = 'https://www.dio.me/'), 'Portfólio'),
  ((select id from public.complementary_courses where url = 'https://www.rocketseat.com.br/'), 'Full Stack'),
  ((select id from public.complementary_courses where url = 'https://www.rocketseat.com.br/'), 'React'),
  ((select id from public.complementary_courses where url = 'https://www.rocketseat.com.br/'), 'Node.js'),
  ((select id from public.complementary_courses where url = 'https://www.alura.com.br/'), 'Cursos'),
  ((select id from public.complementary_courses where url = 'https://www.alura.com.br/'), 'Carreira'),
  ((select id from public.complementary_courses where url = 'https://www.primecursos.com.br/cursos/'), 'Cursos livres'),
  ((select id from public.complementary_courses where url = 'https://www.primecursos.com.br/cursos/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.primecursos.com.br/cursos/'), 'Informática'),
  ((select id from public.complementary_courses where url = 'https://cursosmooc.cps.sp.gov.br/'), 'MOOC'),
  ((select id from public.complementary_courses where url = 'https://cursosmooc.cps.sp.gov.br/'), 'Tecnologia'),
  ((select id from public.complementary_courses where url = 'https://cursosmooc.cps.sp.gov.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.ead.senac.br/gratuito/'), 'Programação'),
  ((select id from public.complementary_courses where url = 'https://www.ead.senac.br/gratuito/'), 'Python'),
  ((select id from public.complementary_courses where url = 'https://www.ead.senac.br/gratuito/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.edx.org/'), 'Universidades'),
  ((select id from public.complementary_courses where url = 'https://www.edx.org/'), 'Ciência da Computação'),
  ((select id from public.complementary_courses where url = 'https://www.edx.org/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.udemy.com/courses/free/'), 'Cursos livres'),
  ((select id from public.complementary_courses where url = 'https://www.udemy.com/courses/free/'), 'Programação'),
  ((select id from public.complementary_courses where url = 'https://www.udemy.com/courses/free/'), 'Online'),
  ((select id from public.complementary_courses where url = 'https://www.kaggle.com/learn'), 'Python'),
  ((select id from public.complementary_courses where url = 'https://www.kaggle.com/learn'), 'Pandas'),
  ((select id from public.complementary_courses where url = 'https://www.kaggle.com/learn'), 'ML'),
  ((select id from public.complementary_courses where url = 'https://www.py4e.com/'), 'Python'),
  ((select id from public.complementary_courses where url = 'https://www.py4e.com/'), 'Dados'),
  ((select id from public.complementary_courses where url = 'https://developers.google.com/machine-learning/crash-course?hl=pt-br'), 'Machine Learning'),
  ((select id from public.complementary_courses where url = 'https://developers.google.com/machine-learning/crash-course?hl=pt-br'), 'TensorFlow'),
  ((select id from public.complementary_courses where url = 'https://www.elementsofai.com/'), 'IA'),
  ((select id from public.complementary_courses where url = 'https://www.elementsofai.com/'), 'Conceitos'),
  ((select id from public.complementary_courses where url = 'https://course.fast.ai/'), 'Deep Learning'),
  ((select id from public.complementary_courses where url = 'https://course.fast.ai/'), 'PyTorch'),
  ((select id from public.complementary_courses where url = 'https://www.datascienceacademy.com.br/cursosgratuitos'), 'Data Science'),
  ((select id from public.complementary_courses where url = 'https://www.datascienceacademy.com.br/cursosgratuitos'), 'BI'),
  ((select id from public.complementary_courses where url = 'https://sqlbolt.com/'), 'SQL'),
  ((select id from public.complementary_courses where url = 'https://sqlbolt.com/'), 'Banco de Dados'),
  ((select id from public.complementary_courses where url = 'https://academy.openai.com/'), 'IA generativa'),
  ((select id from public.complementary_courses where url = 'https://academy.openai.com/'), 'Prompt'),
  ((select id from public.complementary_courses where url = 'https://ee.insper.edu.br/cursos/tecnologia-data-science/inteligencia-artificial-e-seus-impactos-nos-negocios-e-na-sociedade/'), 'IA'),
  ((select id from public.complementary_courses where url = 'https://ee.insper.edu.br/cursos/tecnologia-data-science/inteligencia-artificial-e-seus-impactos-nos-negocios-e-na-sociedade/'), 'AWS'),
  ((select id from public.complementary_courses where url = 'https://ee.insper.edu.br/cursos/tecnologia-data-science/inteligencia-artificial-e-seus-impactos-nos-negocios-e-na-sociedade/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.netacad.com/'), 'Redes'),
  ((select id from public.complementary_courses where url = 'https://www.netacad.com/'), 'Cisco'),
  ((select id from public.complementary_courses where url = 'https://www.netacad.com/'), 'Certificação'),
  ((select id from public.complementary_courses where url = 'https://training.linuxfoundation.org/training/introduction-to-linux/'), 'Linux'),
  ((select id from public.complementary_courses where url = 'https://training.linuxfoundation.org/training/introduction-to-linux/'), 'Sistemas'),
  ((select id from public.complementary_courses where url = 'https://docs.docker.com/get-started/'), 'Docker'),
  ((select id from public.complementary_courses where url = 'https://docs.docker.com/get-started/'), 'Containers'),
  ((select id from public.complementary_courses where url = 'https://kubernetes.io/pt-br/docs/tutorials/'), 'Kubernetes'),
  ((select id from public.complementary_courses where url = 'https://kubernetes.io/pt-br/docs/tutorials/'), 'Orquestração'),
  ((select id from public.complementary_courses where url = 'https://skillbuilder.aws/'), 'AWS'),
  ((select id from public.complementary_courses where url = 'https://skillbuilder.aws/'), 'Cloud'),
  ((select id from public.complementary_courses where url = 'https://skillbuilder.aws/'), 'Certificação'),
  ((select id from public.complementary_courses where url = 'https://learn.microsoft.com/pt-br/training/'), 'Azure'),
  ((select id from public.complementary_courses where url = 'https://learn.microsoft.com/pt-br/training/'), 'Microsoft'),
  ((select id from public.complementary_courses where url = 'https://learn.microsoft.com/pt-br/training/'), 'Cloud'),
  ((select id from public.complementary_courses where url = 'https://www.skills.google/'), 'Google Cloud'),
  ((select id from public.complementary_courses where url = 'https://www.skills.google/'), 'Labs'),
  ((select id from public.complementary_courses where url = 'https://roadmap.sh/devops'), 'DevOps'),
  ((select id from public.complementary_courses where url = 'https://roadmap.sh/devops'), 'Trilha'),
  ((select id from public.complementary_courses where url = 'https://eadsenaies.com.br/'), 'Indústria'),
  ((select id from public.complementary_courses where url = 'https://eadsenaies.com.br/'), 'Tecnologia'),
  ((select id from public.complementary_courses where url = 'https://eadsenaies.com.br/'), 'EAD'),
  ((select id from public.complementary_courses where url = 'https://tryhackme.com/'), 'Pentest'),
  ((select id from public.complementary_courses where url = 'https://tryhackme.com/'), 'Linux'),
  ((select id from public.complementary_courses where url = 'https://tryhackme.com/'), 'Labs'),
  ((select id from public.complementary_courses where url = 'https://www.hackthebox.com/'), 'Pentest'),
  ((select id from public.complementary_courses where url = 'https://www.hackthebox.com/'), 'Ofensiva'),
  ((select id from public.complementary_courses where url = 'https://owasp.org/projects/top-ten'), 'AppSec'),
  ((select id from public.complementary_courses where url = 'https://owasp.org/projects/top-ten'), 'Web'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-cybersecurity'), 'SOC'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-cybersecurity'), 'Carreira'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-cybersecurity'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://solyd.com.br/p/introducao-ao-hacking-e-pentest-3/'), 'Pentest'),
  ((select id from public.complementary_courses where url = 'https://solyd.com.br/p/introducao-ao-hacking-e-pentest-3/'), 'Kali Linux'),
  ((select id from public.complementary_courses where url = 'https://solyd.com.br/p/introducao-ao-hacking-e-pentest-3/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://scrumguides.org/'), 'Scrum'),
  ((select id from public.complementary_courses where url = 'https://scrumguides.org/'), 'Ágil'),
  ((select id from public.complementary_courses where url = 'https://www.ev.org.br/'), 'Excel'),
  ((select id from public.complementary_courses where url = 'https://www.ev.org.br/'), 'Projetos'),
  ((select id from public.complementary_courses where url = 'https://www.ev.org.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-project-management'), 'Projetos'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-project-management'), 'Carreira'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-project-management'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://loja.sebrae.com.br/cursos/cursos-online'), 'Gestão'),
  ((select id from public.complementary_courses where url = 'https://loja.sebrae.com.br/cursos/cursos-online'), 'Empreendedorismo'),
  ((select id from public.complementary_courses where url = 'https://www.escolavirtual.gov.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.escolavirtual.gov.br/'), 'Cursos livres'),
  ((select id from public.complementary_courses where url = 'https://cursosgratuitos.fgv.br/'), 'Gestão'),
  ((select id from public.complementary_courses where url = 'https://cursosgratuitos.fgv.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://cursosgratuitos.fgv.br/'), 'Online'),
  ((select id from public.complementary_courses where url = 'https://escolaconquer.com.br/'), 'Gestão'),
  ((select id from public.complementary_courses where url = 'https://escolaconquer.com.br/'), 'Liderança'),
  ((select id from public.complementary_courses where url = 'https://escolaconquer.com.br/'), 'Carreira'),
  ((select id from public.complementary_courses where url = 'https://www.fm2s.com.br/cursos/gratuitos'), 'Lean Six Sigma'),
  ((select id from public.complementary_courses where url = 'https://www.fm2s.com.br/cursos/gratuitos'), 'Qualidade'),
  ((select id from public.complementary_courses where url = 'https://www.fm2s.com.br/cursos/gratuitos'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.startse.com/vitrine/'), 'Negócios'),
  ((select id from public.complementary_courses where url = 'https://www.startse.com/vitrine/'), 'Liderança'),
  ((select id from public.complementary_courses where url = 'https://www.startse.com/vitrine/'), 'IA'),
  ((select id from public.complementary_courses where url = 'https://lumina.ufrgs.br/'), 'UFRGS'),
  ((select id from public.complementary_courses where url = 'https://lumina.ufrgs.br/'), 'MOOC'),
  ((select id from public.complementary_courses where url = 'https://lumina.ufrgs.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.voitto.com.br/'), 'Lean Six Sigma'),
  ((select id from public.complementary_courses where url = 'https://www.voitto.com.br/'), 'Projetos'),
  ((select id from public.complementary_courses where url = 'https://www.voitto.com.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://ead.sestsenat.org.br/'), 'Logística'),
  ((select id from public.complementary_courses where url = 'https://ead.sestsenat.org.br/'), 'Transporte'),
  ((select id from public.complementary_courses where url = 'https://ead.sestsenat.org.br/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://veduca.org/'), 'USP'),
  ((select id from public.complementary_courses where url = 'https://veduca.org/'), 'Gestão'),
  ((select id from public.complementary_courses where url = 'https://veduca.org/'), 'Certificado'),
  ((select id from public.complementary_courses where url = 'https://www.nube.com.br/cursos-gratuitos'), 'Carreira'),
  ((select id from public.complementary_courses where url = 'https://www.nube.com.br/cursos-gratuitos'), 'Currículo'),
  ((select id from public.complementary_courses where url = 'https://www.nube.com.br/cursos-gratuitos'), 'Mercado'),
  ((select id from public.complementary_courses where url = 'https://www.duolingo.com/'), 'Vocabulário'),
  ((select id from public.complementary_courses where url = 'https://www.duolingo.com/'), 'Rotina'),
  ((select id from public.complementary_courses where url = 'https://www.bbc.co.uk/learningenglish/'), 'Listening'),
  ((select id from public.complementary_courses where url = 'https://www.bbc.co.uk/learningenglish/'), 'Speaking'),
  ((select id from public.complementary_courses where url = 'https://www.cambridgeenglish.org/learners/'), 'Cambridge'),
  ((select id from public.complementary_courses where url = 'https://www.cambridgeenglish.org/learners/'), 'Exercícios'),
  ((select id from public.complementary_courses where url = 'https://help.figma.com/hc/en-us/categories/360002051613-Figma-learn'), 'Figma'),
  ((select id from public.complementary_courses where url = 'https://help.figma.com/hc/en-us/categories/360002051613-Figma-learn'), 'UI'),
  ((select id from public.complementary_courses where url = 'https://lawsofux.com/'), 'UX'),
  ((select id from public.complementary_courses where url = 'https://lawsofux.com/'), 'Princípios'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-ux-design'), 'UX'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-ux-design'), 'Pesquisa'),
  ((select id from public.complementary_courses where url = 'https://www.coursera.org/professional-certificates/google-ux-design'), 'Certificado')
on conflict do nothing;

-- Biblioteca: 9 itens (vitrine); sem library_files fictícios
insert into public.library_items (title, slug, description, display_order) values
  ('Banco de Dados', 'banco-dados', 'Materiais de modelagem de dados, SQL, normalização e administração de bancos relacionais.', 1),
  ('Cursos em Vídeo', 'videos', 'Trilhas em vídeo de programação, banco de dados, desenvolvimento web e fundamentos de computação.', 2),
  ('Disciplinas e Materiais Cruzeiro do Sul', 'outros', 'Materiais de apoio das disciplinas do curso, com resumos, exercícios e orientações acadêmicas.', 3),
  ('Engenharia de Software', 'engenharia-de-software', 'Conteúdos de processos, requisitos, testes, arquitetura e boas práticas de desenvolvimento de software.', 4),
  ('Fundamentos de Programação', 'programacao', 'Lógica de programação, algoritmos, estruturas de dados e introdução a linguagens e paradigmas.', 5),
  ('Idiomas', 'idiomas', 'Materiais de apoio para leitura técnica em inglês e comunicação profissional em tecnologia.', 6),
  ('Infraestrutura e Sistemas', 'infraestrutura', 'Redes, servidores, virtualização, cloud computing e fundamentos de sistemas operacionais.', 7),
  ('Linguagens de Programação', 'linguagens', 'Guias, apostilas e exercícios de linguagens como Python, JavaScript, Java e C/C++.', 8),
  ('Matemática', 'matematica', 'Fundamentos de matemática, lógica e estatística aplicados à computação e à ciência de dados.', 9)
on conflict (slug) do nothing;

-- Calendário acadêmico (6 eventos globais, datas revisadas para o próximo semestre)
insert into public.calendar_events (title, event_type, event_date, start_time, subject, location, description)
select v.title, v.event_type, v.event_date, v.start_time, v.subject, v.location, v.description
from (values
  ('Entrega de atividades práticas', 'atividade', '2027-03-01'::date, '23:59'::time, 'Pensamento Computacional e Algoritmo', 'Online', null),
  ('Prova — Pensamento Computacional e Algoritmo', 'prova', '2027-03-06'::date, '19:00'::time, 'Pensamento Computacional e Algoritmo', 'Online', 'Conteúdo: lógica, algoritmos e estruturas de repetição.'),
  ('Prova — Pensamento Computacional e Algoritmo', 'prova', '2027-03-07'::date, null::time, 'Pensamento Computacional e Algoritmo', 'Online', null),
  ('Prova — Pensamento Computacional e Algoritmo', 'prova', '2027-03-08'::date, null::time, 'Pensamento Computacional e Algoritmo', 'Online', null),
  ('Prova — Pensamento Computacional e Algoritmo', 'prova', '2027-03-09'::date, '23:59'::time, 'Pensamento Computacional e Algoritmo', 'Online', null),
  ('Início da matéria', 'materia', '2027-03-03'::date, null::time, 'De acordo com sua grade', 'Online', null)
) as v(title, event_type, event_date, start_time, subject, location, description)
where not exists (
  select 1 from public.calendar_events ce
  where ce.title = v.title and ce.event_date = v.event_date
    and ce.start_time is not distinct from v.start_time
);

-- Equipe/ADMs (10) + tags; 8 fotos (cópia estática /equipe; scripts/upload-team-photos.mjs envia ao Storage)
insert into public.team_members (name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active)
select v.name, v.role_title, v.bio, v.initials, v.photo_url, v.github_url, v.linkedin_url, v.instagram_url, v.display_order, v.is_active
from (values
  ('Gabriel Cunha', 'Fundador & Coordenação Geral', 'Idealizador da Conexão TI, coordena as frentes da comunidade, o desenvolvimento do site e as parcerias com a faculdade.', 'GC', '/equipe/gabriel-cunha.jpg', 'https://github.com/GabrielCNSouza', 'https://www.linkedin.com/in/gabrielcnsouza/', null, 1, true),
  ('Douglas Viktor', 'ADM Geral & Desenvolvimento', 'Administra todos os grupos da comunidade, apoia a moderação e desenvolve os projetos e ferramentas do site.', 'DV', '/equipe/douglas-viktor.jpg', 'https://github.com/DougVikt', 'https://www.linkedin.com/in/douglas-viktor-a3422b343', null, 2, true),
  ('Railana', 'ADM Geral & Comunidade', 'Administra todos os grupos, organiza avisos e eventos e mantém a comunicação e as diretrizes da comunidade em dia.', 'R', '/equipe/railana.jpg', 'https://github.com/Railana-Ramos', null, 'https://www.instagram.com/rhooyzita/', 3, true),
  ('Vanessa', 'ADM de ADS', 'Administra o grupo de Análise e Desenvolvimento de Sistemas, acolhe novos alunos e mantém as conversas organizadas.', 'V', '/equipe/vanessa.jpg', 'https://github.com/euvanessadev', null, 'https://www.instagram.com/euvanessasb_/', 4, true),
  ('Denis', 'ADM de ADS', 'Administra o grupo de ADS ao lado da Vanessa, apoia dúvidas e mantém o espaço organizado para os estudantes.', 'D', '/equipe/denis.jpg', 'https://github.com/DenisDev-H', null, 'https://www.instagram.com/denislins2018/', 5, true),
  ('Kauan Oliveira', 'Coordenação & WebJam', 'Apoia a organização da comunidade e a divulgação da WebJam ADS, conectando alunos aos desafios e projetos.', 'KO', '/equipe/kauan-oliveira.jpg', 'https://github.com/settby', null, 'https://www.instagram.com/kauan_oliveira96/', 6, true),
  ('João Calil', 'Coordenação', 'Atua na organização dos grupos e no recrutamento de novos ADMs, ajudando a manter a comunidade ativa.', 'JC', '/equipe/joao-calil.jpg', 'https://github.com/joaocalil26', null, 'https://www.instagram.com/joaoalfreedoo/', 7, true),
  ('Viviane Santos', 'Coordenação', 'Apoia a comunicação da comunidade, a divulgação de oportunidades e a organização dos canais oficiais.', 'VS', '/equipe/viviane-santos.jpg', 'https://github.com/souavivisantos', null, 'https://www.instagram.com/souavivi_santos/', 8, true),
  ('Alan Falcone', 'ADM de IA & Tecnologia', 'Administra o grupo de Inteligência Artificial e Tecnologia, trazendo discussões e novidades da área.', 'AF', null, null, null, 'https://www.instagram.com/oifalcone/', 9, true),
  ('Yuri', 'ADM de Grupos', 'Administra diversos grupos de cursos da comunidade, mantendo a moderação e o apoio aos estudantes.', 'Y', null, null, null, null, 10, true)
) as v(name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active)
where not exists (select 1 from public.team_members tm where tm.name = v.name);

insert into public.team_member_tags (team_member_id, tag) values
  ((select id from public.team_members where name = 'Gabriel Cunha'), 'Gestão'),
  ((select id from public.team_members where name = 'Gabriel Cunha'), 'Site'),
  ((select id from public.team_members where name = 'Gabriel Cunha'), 'Parcerias'),
  ((select id from public.team_members where name = 'Douglas Viktor'), 'Moderação'),
  ((select id from public.team_members where name = 'Douglas Viktor'), 'Dev'),
  ((select id from public.team_members where name = 'Douglas Viktor'), 'Projetos'),
  ((select id from public.team_members where name = 'Railana'), 'Moderação'),
  ((select id from public.team_members where name = 'Railana'), 'Eventos'),
  ((select id from public.team_members where name = 'Railana'), 'Comunidade'),
  ((select id from public.team_members where name = 'Vanessa'), 'ADS'),
  ((select id from public.team_members where name = 'Vanessa'), 'Moderação'),
  ((select id from public.team_members where name = 'Vanessa'), 'Acolhimento'),
  ((select id from public.team_members where name = 'Denis'), 'ADS'),
  ((select id from public.team_members where name = 'Denis'), 'Suporte'),
  ((select id from public.team_members where name = 'Denis'), 'Moderação'),
  ((select id from public.team_members where name = 'Kauan Oliveira'), 'WebJam'),
  ((select id from public.team_members where name = 'Kauan Oliveira'), 'Projetos'),
  ((select id from public.team_members where name = 'Kauan Oliveira'), 'Divulgação'),
  ((select id from public.team_members where name = 'João Calil'), 'Coordenação'),
  ((select id from public.team_members where name = 'João Calil'), 'Grupos'),
  ((select id from public.team_members where name = 'João Calil'), 'ADMs'),
  ((select id from public.team_members where name = 'Viviane Santos'), 'Comunicação'),
  ((select id from public.team_members where name = 'Viviane Santos'), 'Oportunidades'),
  ((select id from public.team_members where name = 'Viviane Santos'), 'Redes'),
  ((select id from public.team_members where name = 'Alan Falcone'), 'IA'),
  ((select id from public.team_members where name = 'Alan Falcone'), 'Tecnologia'),
  ((select id from public.team_members where name = 'Alan Falcone'), 'Moderação'),
  ((select id from public.team_members where name = 'Yuri'), 'Moderação'),
  ((select id from public.team_members where name = 'Yuri'), 'Grupos'),
  ((select id from public.team_members where name = 'Yuri'), 'Suporte')
on conflict do nothing;

-- Projetos: apenas repositórios públicos existentes validados na API do GitHub
-- DougVikt/estrada-na-programacao => github_repo_id 1347915846 (validado em 25/12/2026)
-- Os outros 2 projetos do legado retornaram 404 e não são semeados.
insert into public.projects (title, slug, description, repo_url, github_repo_id, status) values
  ('Estrada na Programação', 'estrada-na-programacao', 'Este repositório foi criado para ser um ponto de encontro de quem está começando agora na programação e participa do curso de programação da Cruzeiro. Aqui você vai guardar, compartilhar e aprender olhando o código dos colegas.', 'https://github.com/DougVikt/estrada-na-programacao', 1347915846, 'em_andamento')
on conflict (github_repo_id) do nothing;

-- FAQ: 13 perguntas revisadas (author_label do legado, sem author_id)
insert into public.questions (question, answer, category_id, author_label, visibility, created_at)
select v.question, v.answer, v.category_id, v.author_label, v.visibility, v.created_at
from (values
  ('Como acesso a biblioteca de arquivos?', 'Acesse a página Biblioteca no menu do site para ver a vitrine de materiais organizados por matéria. Para baixar os arquivos, entre com uma conta ativa: o download é liberado para membros logados.', (select id from public.question_categories where slug = 'biblioteca'), 'Ana Silva', 'public', '2026-09-12T12:00:00-03:00'::timestamptz),
  ('Preciso de e-mail institucional para entrar?', 'Não é obrigatório ter e-mail institucional. O cadastro é feito em /login?modo=cadastro com nome, e-mail, senha e um código de acesso de 22 caracteres fornecido pela coordenação. Depois, basta confirmar o e-mail para ativar a conta.', (select id from public.question_categories where slug = 'acesso'), 'Rafael Souza', 'public', '2026-09-10T12:00:00-03:00'::timestamptz),
  ('Onde encontro as redes sociais da comunidade?', 'No topo de todas as páginas (ícones do Instagram, LinkedIn e Discord) e na seção Nossas Redes da página inicial. Também divulgamos projetos dos alunos por lá toda semana.', (select id from public.question_categories where slug = 'redes'), 'Letícia Mendes', 'public', '2026-09-08T12:00:00-03:00'::timestamptz),
  ('Tem evento essa semana?', 'Confira as publicações na página inicial e o Instagram oficial. Lives, encontros e workshops são anunciados com antecedência nos canais da comunidade; membros ativos também acompanham a agenda em /inicio/calendario.', (select id from public.question_categories where slug = 'eventos'), 'Bruno Lima', 'public', '2026-09-05T12:00:00-03:00'::timestamptz),
  ('Posso sugerir um material para a biblioteca?', 'Pode! Envie sua sugestão pelos canais oficiais da comunidade (Instagram, LinkedIn ou Discord). A coordenação avalia o material e adiciona à seção correspondente da biblioteca.', (select id from public.question_categories where slug = 'biblioteca'), 'Mariana Costa', 'public', '2026-09-03T12:00:00-03:00'::timestamptz),
  ('Esqueci minha senha do e-mail institucional, o que faço?', 'Entre em contato com a TI da faculdade para recuperar o acesso ao seu e-mail institucional. Ele é usado para comprovar o vínculo com a faculdade quando necessário.', (select id from public.question_categories where slug = 'acesso'), 'Carlos Eduardo', 'public', '2026-09-01T12:00:00-03:00'::timestamptz),
  ('Como funcionam as trilhas de estudo?', 'São conteúdos organizados por matéria (ADS, Banco de Dados, Redes etc.) dentro da biblioteca. Cada trilha reúne apostilas, exercícios e projetos práticos para acompanhar a grade da faculdade.', (select id from public.question_categories where slug = 'trilhas'), 'Fernanda Alves', 'public', '2026-08-28T12:00:00-03:00'::timestamptz),
  ('A comunidade é só para alunos da faculdade?', 'A comunidade é voltada para alunos e profissionais de tecnologia. A participação nos grupos é exclusiva para alunos matriculados, e a validação é feita pelos ADMs nos canais oficiais.', (select id from public.question_categories where slug = 'geral'), 'Coordenação', 'public', '2026-08-25T12:00:00-03:00'::timestamptz),
  ('Como faço um projeto no DreamShaper?', 'Na matéria prática, clique em "Abrir". Uma nova página do DreamShaper abre; clique em "Novo projeto", adicione seu nome e o CRM e depois clique em "Criar".', (select id from public.question_categories where slug = 'atividade'), 'Coordenação', 'public', '2026-10-29T12:00:00-03:00'::timestamptz),
  ('Como edito um projeto no DreamShaper?', 'Na aba do DreamShaper, abra o Dashboard, clique no seu projeto e, ao lado, aparecerão as etapas. Clique na etapa que deseja editar.', (select id from public.question_categories where slug = 'atividade'), 'Coordenação', 'public', '2026-10-29T12:00:00-03:00'::timestamptz),
  ('Onde acesso a prova?', 'Na área do aluno, clique em "Vida Acadêmica" e depois em "Plataforma de prova".', (select id from public.question_categories where slug = 'prova'), 'Coordenação', 'public', '2026-10-29T12:00:00-03:00'::timestamptz),
  ('Fazer a pesquisa de satisfação dá certificado para 3h complementares?', 'Pode dar, sim, mas não necessariamente para todos. Fique de olho no ambiente acadêmico para ver quando a atividade for liberada.', (select id from public.question_categories where slug = 'complementares'), 'Italo', 'public', '2026-10-30T12:00:00-03:00'::timestamptz),
  ('Onde retiro o certificado da pesquisa de satisfação?', 'Em Vida Acadêmica → Certificados CPA, você encontra os certificados que ainda podem ser recuperados. Basta baixar e enviar como avaliação institucional.', (select id from public.question_categories where slug = 'complementares'), 'Duda', 'public', '2026-10-30T12:00:00-03:00'::timestamptz)
) as v(question, answer, category_id, author_label, visibility, created_at)
where not exists (select 1 from public.questions q where q.question = v.question);

commit;
