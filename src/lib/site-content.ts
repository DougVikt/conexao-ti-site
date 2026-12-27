// Textos estáticos da home externa e navegação pública (seção 6.5.2).
// Canais sociais e posts vêm do banco; o restante fica aqui, sem tabela.

export const HERO_CONTENT = {
  badge: "Comunidade de ADS, Sistemas e Redes",
  titleBefore: "O ponto de encontro dos estudantes e profissionais de ",
  titleHighlight: "Tecnologia",
  titleAfter: ".",
  descriptionBefore: "Siga ",
  instagramHandle: "@conexaoti_",
  descriptionAfter:
    ", entre no nosso Discord, acompanhe o LinkedIn e acesse a Biblioteca coletiva. Aqui, cada canal tem um jeito prático de fazer você evoluir em TI.",
  primaryCta: { label: "Seguir @conexaoti_", href: "https://www.instagram.com/conexaoti_/", icon: "bi-instagram" },
  discordCta: { label: "Discord 24/7", href: "https://discord.gg/K5qquv4TfA", icon: "bi-discord" },
  postsCta: { label: "Ver Publicações", href: "#posts", icon: "bi-fire" },
  metrics: [
    { value: "@conexaoti_", label: "Conteúdo no Instagram" },
    { value: "2 hubs", label: "Página + Grupo LinkedIn" },
    { value: "24/7", label: "Estudo no Discord" },
  ],
} as const;

export const SECTION_COPY = {
  redes: {
    num: "01",
    eyebrow: "Onde nos encontrar",
    title: "Escolha seu canal favorito para interagir",
    description:
      "Estamos presentes nas principais plataformas para que você receba avisos, estude em grupo e mostre seus projetos para o mercado.",
  },
  posts: {
    num: "02",
    eyebrow: "Conteúdo recente",
    title: "Publicações que movimentaram a comunidade",
    description: "Veja o que estamos debatendo, aprendendo e comemorando esta semana.",
  },
  perks: {
    num: "03",
    eyebrow: "Por que participar",
    title: "O que você ganha fazendo parte",
  },
  cta: {
    num: "04",
    eyebrow: "Faça parte",
    title: "Não fique de fora dos grupos da sua turma",
    description:
      "Siga nosso Instagram e LinkedIn para ficar por dentro de workshops, oportunidades de estágio e materiais atualizados.",
    buttons: [
      { label: "Seguir @conexaoti_", href: "https://www.instagram.com/conexaoti_/", icon: "bi-instagram", primary: true },
      { label: "Entrar no Discord", href: "https://discord.gg/K5qquv4TfA", icon: "bi-discord", primary: false },
      {
        label: "Página Oficial",
        href: "https://www.linkedin.com/company/conex%C3%A3o-ti/home/",
        icon: "bi-linkedin",
        primary: false,
      },
    ],
  },
} as const;

export const COMMUNITY_PERKS = [
  {
    icon: "bi-people-fill",
    title: "Networking Ativo",
    desc: "Conecte-se com alunos e veteranos no LinkedIn e Discord, trocando experiências reais de mercado.",
  },
  {
    icon: "bi-journal-bookmark-fill",
    title: "Biblioteca Coletiva",
    desc: "Acesso a resumos, provas anteriores e gabaritos comentados pela comunidade.",
  },
  {
    icon: "bi-megaphone-fill",
    title: "Visibilidade dos Seus Projetos",
    desc: "Seus repositórios do GitHub e conquistas podem ser divulgados nos canais oficiais.",
  },
  {
    icon: "bi-discord",
    title: "Tira-Dúvidas 24/7",
    desc: "Salas de voz e texto para você não travar em um bug antes das entregas.",
  },
  {
    icon: "bi-people-fill",
    title: "Coordenação Presente",
    desc: "ADMs ativos na moderação, na organização de eventos e no apoio aos projetos da comunidade.",
  },
] as const;

export const FOOTER_CONTENT = {
  message: "Ninguém aprende tecnologia sozinho. Aqui, o conhecimento circula.",
  meta: "Conexão TI · © 2026 · Feito de alunos para alunos",
};

export const FOOTER_LINKS: { label: string; href: string }[] = [
  { label: "Sobre", href: "/sobre" },
  { label: "Contato", href: "/contato" },
  { label: "Termos de Uso", href: "/termos" },
  { label: "Privacidade e LGPD", href: "/privacidade" },
];

export const OFFICIAL_LINKS = {
  discord: "https://discord.gg/K5qquv4TfA",
  instagram: "https://www.instagram.com/conexaoti_/",
  linkedin: "https://www.linkedin.com/company/conex%C3%A3o-ti/home/",
} as const;

export interface PublicNavItem {
  label: string;
  href: string;
  icon?: string;
  external?: boolean;
}

export const PUBLIC_NAV_GROUPS: { label: string; items: PublicNavItem[] }[] = [
  {
    label: "Comunidade",
    items: [
      { label: "Sobre", href: "/sobre", icon: "bi-info-circle" },
      { label: "Nossas Redes", href: "/#redes", icon: "bi-broadcast-pin" },
      { label: "Destaques & Posts", href: "/#posts", icon: "bi-stars" },
      { label: "ADMs", href: "/adms", icon: "bi-people" },
      { label: "Projetos", href: "/projetos", icon: "bi-diagram-3" },
      { label: "Dúvidas", href: "/duvidas", icon: "bi-patch-question" },
      { label: "Contato", href: "/contato", icon: "bi-envelope" },
    ],
  },
  {
    label: "Estudos",
    items: [
      { label: "Biblioteca", href: "/biblioteca", icon: "bi-journal-bookmark" },
      { label: "Cursos de graduação", href: "/cursos", icon: "bi-mortarboard" },
      { label: "Cursos livres", href: "/cursos-complementares", icon: "bi-laptop" },
    ],
  },
];

export function channelIconClass(icon: string | null | undefined, url: string): string {
  const value = `${icon ?? ""} ${url}`.toLowerCase();
  if (value.includes("instagram")) return "icon-instagram";
  if (value.includes("linkedin")) return "icon-linkedin";
  if (value.includes("discord")) return "icon-discord";
  if (value.includes("whatsapp")) return "icon-whatsapp";
  if (value.includes("github")) return "icon-github";
  if (value.includes("biblioteca") || value.includes("journal-bookmark") || value.includes("drive")) return "icon-library";
  return "icon-neutral";
}

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}
