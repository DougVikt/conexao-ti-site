// Rótulos/ícones das áreas dos cursos (o check no banco tem 5 valores) + "todos".
export type CourseAreaKey = "dev" | "dados" | "infra" | "seguranca" | "gestao";

export interface CourseAreaMeta {
  label: string;
  icon: string;
}

export const COURSE_AREAS: Record<CourseAreaKey, CourseAreaMeta> = {
  dev: { label: "Desenvolvimento & Software", icon: "bi-code-slash" },
  dados: { label: "Dados & IA", icon: "bi-bar-chart-line" },
  infra: { label: "Infraestrutura & Cloud", icon: "bi-hdd-network" },
  seguranca: { label: "Segurança da Informação", icon: "bi-shield-lock" },
  gestao: { label: "Gestão & Processos", icon: "bi-kanban" },
};

export const COURSE_AREA_KEYS = Object.keys(COURSE_AREAS) as CourseAreaKey[];

export function courseAreaMeta(area: string | null | undefined): CourseAreaMeta {
  if (area && area in COURSE_AREAS) return COURSE_AREAS[area as CourseAreaKey];
  return { label: "Outros", icon: "bi-mortarboard" };
}

export type ComplementaryCategoryKey =
  | "programacao"
  | "dados"
  | "infra"
  | "seguranca"
  | "gestao"
  | "ingles"
  | "design";

export const COMPLEMENTARY_CATEGORIES: Record<ComplementaryCategoryKey, { label: string; icon: string }> = {
  programacao: { label: "Programação", icon: "bi-code-slash" },
  dados: { label: "Dados & IA", icon: "bi-bar-chart-line" },
  infra: { label: "Infra & Cloud", icon: "bi-hdd-network" },
  seguranca: { label: "Segurança", icon: "bi-shield-lock" },
  gestao: { label: "Gestão & Carreira", icon: "bi-briefcase" },
  ingles: { label: "Inglês", icon: "bi-translate" },
  design: { label: "Design & UX", icon: "bi-palette" },
};

export const COMPLEMENTARY_CATEGORY_KEYS = Object.keys(COMPLEMENTARY_CATEGORIES) as ComplementaryCategoryKey[];

export function complementaryCategoryMeta(category: string | null | undefined): { label: string; icon: string } {
  if (category && category in COMPLEMENTARY_CATEGORIES) {
    return COMPLEMENTARY_CATEGORIES[category as ComplementaryCategoryKey];
  }
  return { label: "Outros", icon: "bi-journal" };
}

export const ACCESS_TYPE_LABELS: Record<string, string> = {
  gratuito: "Gratuito",
  freemium: "Freemium",
  pago: "Pago",
};
