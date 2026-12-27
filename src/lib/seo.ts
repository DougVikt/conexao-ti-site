import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";

export const SITE_NAME = "Conexão TI";
export const DEFAULT_DESCRIPTION =
  "Comunidade Conexão TI: avisos, projetos, dúvidas e biblioteca de materiais para alunos de ADS, Sistemas e Redes.";

export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Metadata padrão das páginas públicas: canonical, OG e Twitter. */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = absoluteUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url,
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      images: [{ url: absoluteUrl("/logo.png"), width: 512, height: 512, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [absoluteUrl("/logo.png")],
    },
  };
}

/** Metadata de páginas privadas (app/auth): nunca indexar. */
export const PRIVATE_METADATA: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export const PUBLIC_TITLES = {
  cursos: {
    title: "Cursos de TI — Conexão TI",
    description:
      "Guia dos cursos de TI da Conexão TI: objetivos, duração, grade, áreas de atuação e como escolher entre ADS, Engenharia de Software, Ciência da Computação, Cibersegurança e mais.",
  },
  cursosComplementares: {
    title: "Cursos Livres e Complementares — Conexão TI",
    description:
      "Cursos livres e recursos complementares para estudantes de TI: programação, dados, cloud, segurança, gestão, inglês e design, com opções gratuitas e pagas.",
  },
  projetos: {
    title: "Projetos — Conexão TI",
    description:
      "Projetos e repositórios compartilhados pela comunidade Conexão TI para alunos de ADS, Sistemas e Redes.",
  },
  biblioteca: {
    title: "Biblioteca de Arquivos — Conexão TI",
    description:
      "Biblioteca de materiais da Conexão TI: resumos, slides, provas e exercícios organizados por matéria, com download para membros ativos.",
  },
  duvidas: {
    title: "Dúvidas e Respostas — Conexão TI",
    description: "Perguntas frequentes da comunidade Conexão TI: acesso, biblioteca, eventos, trilhas e projetos.",
  },
  adms: {
    title: "ADMs da Comunidade — Conexão TI",
    description:
      "Conheça os administradores da comunidade Conexão TI: coordenação, moderação, conteúdo, eventos e projetos.",
  },
  sobre: {
    title: "Sobre a Conexão TI — Conexão TI",
    description:
      "Conheça a Conexão TI: comunidade de estudantes e profissionais de tecnologia com cursos, biblioteca, projetos, dúvidas e canais oficiais.",
  },
  contato: {
    title: "Contato e Suporte — Conexão TI",
    description:
      "Fale com a equipe da Conexão TI: canais oficiais de suporte, denúncias, privacidade e pedidos previstos na LGPD.",
  },
  privacidade: {
    title: "Política de Privacidade e LGPD — Conexão TI",
    description:
      "Saiba como a Conexão TI coleta, usa, armazena, compartilha e protege dados pessoais em conformidade com a LGPD, incluindo cookies, retenção e direitos dos titulares.",
  },
  termos: {
    title: "Termos de Uso — Conexão TI",
    description:
      "Termos de Uso da Conexão TI: regras de participação, conta e códigos de acesso, conteúdo enviado por membros, biblioteca, propriedade intelectual e responsabilidades.",
  },
} as const;

export const PUBLIC_ROUTES = [
  "/",
  "/cursos",
  "/cursos-complementares",
  "/projetos",
  "/biblioteca",
  "/duvidas",
  "/adms",
  "/sobre",
  "/contato",
  "/termos",
  "/privacidade",
] as const;
