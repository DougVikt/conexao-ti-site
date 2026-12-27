// Gera supabase/seed.sql a partir dos dados legados em main/js/dados/*.js.
// Uso: node scripts/generate-seed.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();

function loadLegacy(relFile, varName) {
  const code =
    fs.readFileSync(path.join(root, relFile), "utf8") +
    `\n;globalThis.__out = ${varName};`;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return JSON.parse(JSON.stringify(ctx.__out));
}

const q = (value) => {
  if (value === null || value === undefined) return "null";
  const s = String(value).replace(/\u0000/g, "");
  return `'${s.replace(/'/g, "''")}'`;
};
const qOrNull = (value) => {
  if (value === null || value === undefined) return "null";
  const s = String(value).trim();
  return s === "" ? "null" : q(s);
};

const cursos = loadLegacy("main/js/dados/cursos-dados.js", "cursosDados");
const complementares = loadLegacy(
  "main/js/dados/cursos-complementares-dados.js",
  "cursosComplementaresDados",
);
const adms = loadLegacy("main/js/dados/adms-dados.js", "admsDados");

const out = [];
const push = (line = "") => out.push(line);

push("-- ============================================================");
push("-- Conexão TI — seed base (gerado por scripts/generate-seed.mjs)");
push("-- Fontes: main/js/dados/*.js + decisões do ACAO-PLANO.md (seções 6.6, 7 e 8).");
push("-- Idempotente: pode ser executado mais de uma vez no mesmo banco.");
push("-- ============================================================");
push("begin;");
push();

// ---------- profile_avatars ----------
push("-- Avatares: padrão (is_default) + 10 avatares pré-definidos");
push(
  "insert into public.profile_avatars (slug, image_url, display_order, is_default, is_active) values",
);
const avatarRows = [
  `  ('generico', '/avatares/generico.png', 0, true, true)`,
  ...Array.from({ length: 10 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `  ('perfil${n}', '/avatares/perfil${n}.png', ${i + 1}, false, true)`;
  }),
];
push(avatarRows.join(",\n"));
push("on conflict (slug) do nothing;");
push();

// ---------- groups ----------
push("-- Grupos/comunidades iniciais");
const groups = [
  ["ADS", "ads", "Análise e Desenvolvimento de Sistemas"],
  ["Engenharia de Software", "engenharia-de-software", "Bacharelado em Engenharia de Software"],
  ["Redes de Computadores", "redes-de-computadores", "Tecnólogo em Redes de Computadores"],
  ["Ciência de Dados", "ciencia-de-dados", "Tecnólogo em Ciência de Dados"],
  ["Cibersegurança", "ciberseguranca", "Tecnólogo em Cibersegurança"],
];
push("insert into public.groups (name, slug, description) values");
push(
  groups
    .map(([name, slug, desc]) => `  (${q(name)}, ${q(slug)}, ${q(desc)})`)
    .join(",\n"),
);
push("on conflict (slug) do nothing;");
push();

// ---------- question_categories ----------
push("-- Categorias de perguntas (9)");
const categories = [
  ["biblioteca", "Biblioteca"],
  ["acesso", "Acesso"],
  ["redes", "Redes"],
  ["eventos", "Eventos"],
  ["trilhas", "Trilhas"],
  ["geral", "Geral"],
  ["atividade", "Atividade"],
  ["prova", "Prova"],
  ["complementares", "Complementares"],
];
push(
  "insert into public.question_categories (slug, label, display_order, is_active) values",
);
push(
  categories
    .map(([slug, label], i) => `  (${q(slug)}, ${q(label)}, ${i + 1}, true)`)
    .join(",\n"),
);
push("on conflict (slug) do nothing;");
push();

// ---------- social_channels ----------
push("-- 6 canais oficiais (Google Drive → Biblioteca interna /biblioteca)");
const channels = [
  {
    name: "Instagram Oficial",
    handle: "@conexaoti_",
    url: "https://www.instagram.com/conexaoti_/",
    icon: "bi-instagram",
    badge: "Dicas & Bastidores",
    description:
      "Carrosséis técnicos, novidades da área, enquetes de tecnologia e destaque dos projetos dos alunos.",
    cta: "Seguir @conexaoti_",
    order: 1,
  },
  {
    name: "LinkedIn · Página Oficial",
    handle: "Conexão TI (Company)",
    url: "https://www.linkedin.com/company/conex%C3%A3o-ti/home/",
    icon: "bi-linkedin",
    badge: "Página Oficial",
    description:
      "Acompanhe publicações oficiais, parcerias acadêmicas e novidades institucionais da comunidade.",
    cta: "Seguir Página",
    order: 2,
  },
  {
    name: "LinkedIn · Grupo Oficial",
    handle: "Grupo Conexão TI",
    url: "https://www.linkedin.com/groups/40314001/",
    icon: "bi-linkedin",
    badge: "Grupo Oficial",
    description:
      "Participe do grupo oficial no LinkedIn para trocar experiências, acompanhar vagas e ampliar seu networking.",
    cta: "Entrar no Grupo",
    order: 3,
  },
  {
    name: "Discord da Comunidade",
    handle: "Servidor de Estudos & Voz",
    url: "https://discord.gg/K5qquv4TfA",
    icon: "bi-discord",
    badge: "Pair Programming & Voz",
    description:
      "Canais de texto e voz para tirar dúvidas de código, estudar em grupo e trocar ideias.",
    cta: "Entrar no Discord",
    order: 4,
  },
  {
    name: "Biblioteca da Comunidade",
    handle: "Biblioteca Central Conexão TI",
    url: "/biblioteca",
    icon: "bi-journal-bookmark",
    badge: "Material Acadêmico",
    description:
      "Resumos em PDF, provas anteriores, exercícios resolvidos, slides e materiais de apoio organizados por matéria.",
    cta: "Acessar Biblioteca",
    order: 5,
  },
  {
    name: "WhatsApp da Comunidade",
    handle: "Grupo Oficial Conexão TI",
    url: "https://chat.whatsapp.com/GV7oWrSgWoIJ9DYlEh9h18",
    icon: "bi-whatsapp",
    badge: "Grupo Oficial",
    description:
      "Avisos rápidos, dúvidas de última hora, oportunidades de estágio e networking direto com a comunidade.",
    cta: "Entrar no Grupo",
    order: 6,
  },
];
push(
  "insert into public.social_channels (name, handle, url, icon, badge, description, cta, display_order, is_active)",
);
push(
  "select v.name, v.handle, v.url, v.icon, v.badge, v.description, v.cta, v.display_order, v.is_active",
);
push("from (values");
push(
  channels
    .map(
      (c) =>
        `  (${q(c.name)}, ${q(c.handle)}, ${q(c.url)}, ${q(c.icon)}, ${q(c.badge)}, ${q(c.description)}, ${q(c.cta)}, ${c.order}, true)`,
    )
    .join(",\n"),
);
push(") as v(name, handle, url, icon, badge, description, cta, display_order, is_active)");
push("where not exists (");
push("  select 1 from public.social_channels sc");
push("  where sc.url = v.url or sc.name = v.name");
push(");");
push();

// ---------- courses ----------
push("-- Cursos de graduação (12) + grade curricular");
const areaMap = { dev: "dev", dados: "dados", infra: "infra", seguranca: "seguranca", gestao: "gestao" };
const tipoMap = { Tecnólogo: "tecnologo", Bacharelado: "bacharelado" };
push(
  "insert into public.courses (slug, name, degree_type, semesters, area, icon, summary, objective, example_project, work_areas, strengths, display_order) values",
);
push(
  cursos
    .map((c, i) => {
      const degree = tipoMap[c.tipo] ?? (c.tipo === "Bacharelado" ? "bacharelado" : "tecnologo");
      const area = areaMap[c.area] ?? "dev";
      return `  (${q(c.slug)}, ${q(c.nome)}, ${q(degree)}, ${Number(c.semestres)}, ${q(area)}, ${q(c.icon)}, ${q(c.resumo)}, ${q(c.objetivo)}, ${q(c.exemplo)}, ${q(c.onde)}, ${q(c.pontoForte)}, ${i + 1})`;
    })
    .join(",\n"),
);
push("on conflict (slug) do nothing;");
push();
for (const c of cursos) {
  const items = (c.grade || []).map(
    (name, i) =>
      `  ((select id from public.courses where slug = ${q(c.slug)}), ${i + 1}, ${q(name)})`,
  );
  if (items.length) {
    push(
      "insert into public.course_curriculum_items (course_id, position, name) values",
    );
    push(items.join(",\n"));
    push(
      "on conflict (course_id, position) do nothing;",
    );
  }
}
push();

// ---------- complementary courses ----------
push("-- Cursos complementares (60) + tags");
push(
  "insert into public.complementary_courses (title, platform, category, description, level, duration_label, access_type, language, url, is_active) values",
);
push(
  complementares
    .map(
      (c) =>
        `  (${q(c.titulo)}, ${q(c.plataforma)}, ${q(c.categoria)}, ${q(c.descricao)}, ${q(c.nivel)}, ${q(c.duracao)}, ${q(c.acesso)}, ${q(c.idioma)}, ${q(c.url)}, true)`,
    )
    .join(",\n"),
);
push("on conflict (url) do nothing;");
push();
const tagRows = [];
for (const c of complementares) {
  for (const tag of c.tags || []) {
    tagRows.push(
      `  ((select id from public.complementary_courses where url = ${q(c.url)}), ${q(tag)})`,
    );
  }
}
if (tagRows.length) {
  push(
    "insert into public.complementary_course_tags (complementary_course_id, tag) values",
  );
  push(tagRows.join(",\n"));
  push("on conflict do nothing;");
  push();
}

// ---------- library items (sem library_files) ----------
push("-- Biblioteca: 9 itens (vitrine); sem library_files fictícios");
const libraryItems = [
  [
    "Banco de Dados",
    "banco-dados",
    "Materiais de modelagem de dados, SQL, normalização e administração de bancos relacionais.",
    "bi-database",
  ],
  [
    "Cursos em Vídeo",
    "videos",
    "Trilhas em vídeo de programação, banco de dados, desenvolvimento web e fundamentos de computação.",
    "bi-play-btn",
  ],
  [
    "Disciplinas e Materiais Cruzeiro do Sul",
    "outros",
    "Materiais de apoio das disciplinas do curso, com resumos, exercícios e orientações acadêmicas.",
    "bi-collection",
  ],
  [
    "Engenharia de Software",
    "engenharia-de-software",
    "Conteúdos de processos, requisitos, testes, arquitetura e boas práticas de desenvolvimento de software.",
    "bi-diagram-3",
  ],
  [
    "Fundamentos de Programação",
    "programacao",
    "Lógica de programação, algoritmos, estruturas de dados e introdução a linguagens e paradigmas.",
    "bi-file-earmark-code",
  ],
  [
    "Idiomas",
    "idiomas",
    "Materiais de apoio para leitura técnica em inglês e comunicação profissional em tecnologia.",
    "bi-translate",
  ],
  [
    "Infraestrutura e Sistemas",
    "infraestrutura",
    "Redes, servidores, virtualização, cloud computing e fundamentos de sistemas operacionais.",
    "bi-hdd-network",
  ],
  [
    "Linguagens de Programação",
    "linguagens",
    "Guias, apostilas e exercícios de linguagens como Python, JavaScript, Java e C/C++.",
    "bi-code-slash",
  ],
  [
    "Matemática",
    "matematica",
    "Fundamentos de matemática, lógica e estatística aplicados à computação e à ciência de dados.",
    "bi-calculator",
  ],
];
push(
  "insert into public.library_items (title, slug, description, display_order) values",
);
push(
  libraryItems
    .map(([title, slug, desc], i) => `  (${q(title)}, ${q(slug)}, ${q(desc)}, ${i + 1})`)
    .join(",\n"),
);
push("on conflict (slug) do nothing;");
push();

// ---------- calendar events ----------
push("-- Calendário acadêmico (6 eventos globais, datas revisadas para o próximo semestre)");
const events = [
  ["Entrega de atividades práticas", "atividade", "2027-03-01", "23:59", "Pensamento Computacional e Algoritmo", "Online", null],
  ["Prova — Pensamento Computacional e Algoritmo", "prova", "2027-03-06", "19:00", "Pensamento Computacional e Algoritmo", "Online", "Conteúdo: lógica, algoritmos e estruturas de repetição."],
  ["Prova — Pensamento Computacional e Algoritmo", "prova", "2027-03-07", null, "Pensamento Computacional e Algoritmo", "Online", null],
  ["Prova — Pensamento Computacional e Algoritmo", "prova", "2027-03-08", null, "Pensamento Computacional e Algoritmo", "Online", null],
  ["Prova — Pensamento Computacional e Algoritmo", "prova", "2027-03-09", "23:59", "Pensamento Computacional e Algoritmo", "Online", null],
  ["Início da matéria", "materia", "2027-03-03", null, "De acordo com sua grade", "Online", null],
];
push(
  "insert into public.calendar_events (title, event_type, event_date, start_time, subject, location, description)",
);
push("select v.title, v.event_type, v.event_date, v.start_time, v.subject, v.location, v.description");
push("from (values");
push(
  events
    .map(
      ([title, type, date, time, subject, location, desc]) =>
        `  (${q(title)}, ${q(type)}, ${q(date)}::date, ${time ? `${q(time)}::time` : "null::time"}, ${q(subject)}, ${q(location)}, ${qOrNull(desc)})`,
    )
    .join(",\n"),
);
push(") as v(title, event_type, event_date, start_time, subject, location, description)");
push("where not exists (");
push("  select 1 from public.calendar_events ce");
push("  where ce.title = v.title and ce.event_date = v.event_date");
push("    and ce.start_time is not distinct from v.start_time");
push(");");
push();

// ---------- team members ----------
push("-- Equipe/ADMs (10) + tags; 8 fotos (cópia estática /equipe; scripts/upload-team-photos.mjs envia ao Storage)");
const teamRows = adms.map((a, i) => {
  const photo = a.foto ? `/equipe/${path.basename(a.foto)}` : null;
  return `  (${q(a.nome)}, ${q(a.cargo)}, ${qOrNull(a.descricao)}, ${qOrNull(a.iniciais)}, ${qOrNull(photo)}, ${qOrNull(a.github)}, ${qOrNull(a.linkedin)}, ${qOrNull(a.instagram)}, ${i + 1}, true)`;
});
push(
  "insert into public.team_members (name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active)",
);
push(
  "select v.name, v.role_title, v.bio, v.initials, v.photo_url, v.github_url, v.linkedin_url, v.instagram_url, v.display_order, v.is_active",
);
push("from (values");
push(teamRows.join(",\n"));
push(
  ") as v(name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active)",
);
push("where not exists (select 1 from public.team_members tm where tm.name = v.name);");
push();
const teamTags = [];
for (const a of adms) {
  for (const tag of a.tags || []) {
    teamTags.push(
      `  ((select id from public.team_members where name = ${q(a.nome)}), ${q(tag)})`,
    );
  }
}
push("insert into public.team_member_tags (team_member_id, tag) values");
push(teamTags.join(",\n"));
push("on conflict do nothing;");
push();

// ---------- projects ----------
push("-- Projetos: apenas repositórios públicos existentes validados na API do GitHub");
push("-- DougVikt/estrada-na-programacao => github_repo_id 1347915846 (validado em 25/12/2026)");
push("-- Os outros 2 projetos do legado retornaram 404 e não são semeados.");
push(
  "insert into public.projects (title, slug, description, repo_url, github_repo_id, status) values",
);
push(
  `  (${q("Estrada na Programação")}, 'estrada-na-programacao', ${q("Este repositório foi criado para ser um ponto de encontro de quem está começando agora na programação e participa do curso de programação da Cruzeiro. Aqui você vai guardar, compartilhar e aprender olhando o código dos colegas.")}, 'https://github.com/DougVikt/estrada-na-programacao', 1347915846, 'em_andamento')`,
);
push("on conflict (github_repo_id) do nothing;");
push();

// ---------- questions (13 revisadas) ----------
push("-- FAQ: 13 perguntas revisadas (author_label do legado, sem author_id)");
const faqs = [
  {
    cat: "biblioteca",
    pergunta: "Como acesso a biblioteca de arquivos?",
    resposta:
      "Acesse a página Biblioteca no menu do site para ver a vitrine de materiais organizados por matéria. Para baixar os arquivos, entre com uma conta ativa: o download é liberado para membros logados.",
    autor: "Ana Silva",
    data: "2026-09-12",
  },
  {
    cat: "acesso",
    pergunta: "Preciso de e-mail institucional para entrar?",
    resposta:
      "Não é obrigatório ter e-mail institucional. O cadastro é feito em /login?modo=cadastro com nome, e-mail, senha e um código de acesso de 22 caracteres fornecido pela coordenação. Depois, basta confirmar o e-mail para ativar a conta.",
    autor: "Rafael Souza",
    data: "2026-09-10",
  },
  {
    cat: "redes",
    pergunta: "Onde encontro as redes sociais da comunidade?",
    resposta:
      "No topo de todas as páginas (ícones do Instagram, LinkedIn e Discord) e na seção Nossas Redes da página inicial. Também divulgamos projetos dos alunos por lá toda semana.",
    autor: "Letícia Mendes",
    data: "2026-09-08",
  },
  {
    cat: "eventos",
    pergunta: "Tem evento essa semana?",
    resposta:
      "Confira as publicações na página inicial e o Instagram oficial. Lives, encontros e workshops são anunciados com antecedência nos canais da comunidade; membros ativos também acompanham a agenda em /inicio/calendario.",
    autor: "Bruno Lima",
    data: "2026-09-05",
  },
  {
    cat: "biblioteca",
    pergunta: "Posso sugerir um material para a biblioteca?",
    resposta:
      "Pode! Envie sua sugestão pelos canais oficiais da comunidade (Instagram, LinkedIn ou Discord). A coordenação avalia o material e adiciona à seção correspondente da biblioteca.",
    autor: "Mariana Costa",
    data: "2026-09-03",
  },
  {
    cat: "acesso",
    pergunta: "Esqueci minha senha do e-mail institucional, o que faço?",
    resposta:
      "Entre em contato com a TI da faculdade para recuperar o acesso ao seu e-mail institucional. Ele é usado para comprovar o vínculo com a faculdade quando necessário.",
    autor: "Carlos Eduardo",
    data: "2026-09-01",
  },
  {
    cat: "trilhas",
    pergunta: "Como funcionam as trilhas de estudo?",
    resposta:
      "São conteúdos organizados por matéria (ADS, Banco de Dados, Redes etc.) dentro da biblioteca. Cada trilha reúne apostilas, exercícios e projetos práticos para acompanhar a grade da faculdade.",
    autor: "Fernanda Alves",
    data: "2026-08-28",
  },
  {
    cat: "geral",
    pergunta: "A comunidade é só para alunos da faculdade?",
    resposta:
      "A comunidade é voltada para alunos e profissionais de tecnologia. A participação nos grupos é exclusiva para alunos matriculados, e a validação é feita pelos ADMs nos canais oficiais.",
    autor: "Coordenação",
    data: "2026-08-25",
  },
  {
    cat: "atividade",
    pergunta: "Como faço um projeto no DreamShaper?",
    resposta:
      "Na matéria prática, clique em \"Abrir\". Uma nova página do DreamShaper abre; clique em \"Novo projeto\", adicione seu nome e o CRM e depois clique em \"Criar\".",
    autor: "Coordenação",
    data: "2026-10-29",
  },
  {
    cat: "atividade",
    pergunta: "Como edito um projeto no DreamShaper?",
    resposta:
      "Na aba do DreamShaper, abra o Dashboard, clique no seu projeto e, ao lado, aparecerão as etapas. Clique na etapa que deseja editar.",
    autor: "Coordenação",
    data: "2026-10-29",
  },
  {
    cat: "prova",
    pergunta: "Onde acesso a prova?",
    resposta:
      "Na área do aluno, clique em \"Vida Acadêmica\" e depois em \"Plataforma de prova\".",
    autor: "Coordenação",
    data: "2026-10-29",
  },
  {
    cat: "complementares",
    pergunta: "Fazer a pesquisa de satisfação dá certificado para 3h complementares?",
    resposta:
      "Pode dar, sim, mas não necessariamente para todos. Fique de olho no ambiente acadêmico para ver quando a atividade for liberada.",
    autor: "Italo",
    data: "2026-10-30",
  },
  {
    cat: "complementares",
    pergunta: "Onde retiro o certificado da pesquisa de satisfação?",
    resposta:
      "Em Vida Acadêmica → Certificados CPA, você encontra os certificados que ainda podem ser recuperados. Basta baixar e enviar como avaliação institucional.",
    autor: "Duda",
    data: "2026-10-30",
  },
];
push(
  "insert into public.questions (question, answer, category_id, author_label, visibility, created_at)",
);
push("select v.question, v.answer, v.category_id, v.author_label, v.visibility, v.created_at");
push("from (values");
push(
  faqs
    .map(
      (f) =>
        `  (${q(f.pergunta)}, ${q(f.resposta)}, (select id from public.question_categories where slug = ${q(f.cat)}), ${q(f.autor)}, 'public', ${q(`${f.data}T12:00:00-03:00`)}::timestamptz)`,
    )
    .join(",\n"),
);
push(") as v(question, answer, category_id, author_label, visibility, created_at)");
push("where not exists (select 1 from public.questions q where q.question = v.question);");
push();
push("commit;");
push("");

fs.mkdirSync(path.join(root, "supabase"), { recursive: true });
fs.writeFileSync(path.join(root, "supabase/seed.sql"), out.join("\n"), "utf8");
console.log("supabase/seed.sql gerado com", out.length, "linhas");
