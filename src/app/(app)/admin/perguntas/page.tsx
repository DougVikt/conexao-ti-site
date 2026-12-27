import type { Metadata } from "next";
import Link from "next/link";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { QuestionCategoriesManager } from "@/components/admin/question-categories-manager";
import {
  QuestionsManager,
  type AdminQuestionCategoryRow,
  type AdminQuestionRow,
} from "@/components/admin/questions-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";
import type { QuestionVisibility } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Dúvidas — Admin Conexão TI" };

const BASE_FILTERS = [
  { key: "todas", label: "Todas" },
  { key: "sem-resposta", label: "Sem resposta" },
  { key: "publicadas", label: "Publicadas" },
  { key: "internas", label: "Internas (admins)" },
] as const;

const SUPER_FILTER = { key: "ocultas", label: "Ocultas (Super Admin)" } as const;

type FilterKey = (typeof BASE_FILTERS)[number]["key"] | typeof SUPER_FILTER.key;

interface RawQuestionRow {
  id: string;
  question: string;
  answer: string | null;
  category_id: string;
  author_id: string | null;
  author_label: string | null;
  visibility: QuestionVisibility;
  answered_by: string | null;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawCategoryRow {
  id: string;
  slug: string;
  label: string;
  display_order: number;
  is_active: boolean;
}

export default async function AdminPerguntasPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("questions", "/admin/perguntas");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

  const aba = first(params.aba) === "categorias" ? "categorias" : "perguntas";
  const initialCreateOpen = first(params.novo) === "1";
  const filters = ctx.isSuperAdmin ? [...BASE_FILTERS, SUPER_FILTER] : [...BASE_FILTERS];
  const rawFiltro = first(params.filtro);
  const filter: FilterKey = filters.some((item) => item.key === rawFiltro) ? (rawFiltro as FilterKey) : "todas";
  const rawCategoria = first(params.categoria);

  const [{ data: questionData }, { data: categoryData }] = await Promise.all([
    ctx.supabase
      .from("questions")
      .select(
        "id, question, answer, category_id, author_id, author_label, visibility, answered_by, answered_at, created_at, updated_at",
      )
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("question_categories")
      .select("id, slug, label, display_order, is_active")
      .order("display_order", { ascending: true })
      .order("label", { ascending: true }),
  ]);

  const rawQuestions = (questionData ?? []) as RawQuestionRow[];
  const rawCategories = (categoryData ?? []) as RawCategoryRow[];

  // Nomes de autores/respondedores via profiles (admins podem ler todos os perfis).
  const profileIds = Array.from(
    new Set(
      rawQuestions
        .flatMap((row) => [row.author_id, row.answered_by])
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const profileNames = new Map<string, string>();
  if (profileIds.length > 0) {
    try {
      const { data: profiles } = await ctx.supabase.from("profiles").select("id, full_name").in("id", profileIds);
      for (const profile of profiles ?? []) profileNames.set(profile.id, profile.full_name);
    } catch {
      // Sem nomes: mostra fallback.
    }
  }

  const categoryById = new Map(rawCategories.map((category) => [category.id, category]));

  const allQuestions: AdminQuestionRow[] = rawQuestions.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    category_id: row.category_id,
    category_label: categoryById.get(row.category_id)?.label ?? "Sem categoria",
    author_id: row.author_id,
    author_name: row.author_id ? profileNames.get(row.author_id) ?? "Usuário" : row.author_label ?? "Anônimo",
    author_label: row.author_label,
    visibility: row.visibility,
    answered_by: row.answered_by,
    answered_by_name: row.answered_by ? profileNames.get(row.answered_by) ?? "Usuário" : null,
    answered_at: row.answered_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  const categoryFilter = categoryById.has(rawCategoria) ? rawCategoria : "";
  const scoped = categoryFilter
    ? allQuestions.filter((question) => question.category_id === categoryFilter)
    : allQuestions;

  const counts: Record<FilterKey, number> = {
    todas: scoped.length,
    "sem-resposta": scoped.filter((item) => !item.answer || item.answer.trim().length === 0).length,
    publicadas: scoped.filter((item) => item.visibility === "public").length,
    internas: scoped.filter((item) => item.visibility === "admins").length,
    ocultas: scoped.filter((item) => item.visibility === "super_admin").length,
  };

  const filtered = scoped
    .filter((item) => {
      if (filter === "sem-resposta") return !item.answer || item.answer.trim().length === 0;
      if (filter === "publicadas") return item.visibility === "public";
      if (filter === "internas") return item.visibility === "admins";
      if (filter === "ocultas") return item.visibility === "super_admin";
      return true;
    })
    .sort((a, b) => {
      // Sem resposta: mais antigas primeiro (atender por ordem de chegada).
      if (filter === "sem-resposta") return a.created_at.localeCompare(b.created_at);
      return b.created_at.localeCompare(a.created_at);
    });

  const questionCountByCategory = new Map<string, number>();
  for (const row of allQuestions) {
    questionCountByCategory.set(row.category_id, (questionCountByCategory.get(row.category_id) ?? 0) + 1);
  }

  const categories: AdminQuestionCategoryRow[] = rawCategories.map((category) => ({
    id: category.id,
    slug: category.slug,
    label: category.label,
    display_order: category.display_order,
    is_active: category.is_active,
    question_count: questionCountByCategory.get(category.id) ?? 0,
  }));

  const canCreate = canPerform(ctx.profile.profileType, ctx.permissions, "questions", "create");
  const canUpdate = canPerform(ctx.profile.profileType, ctx.permissions, "questions", "update");
  const canDelete = ctx.isSuperAdmin;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade"
        title="Dúvidas"
        description="Perguntas enviadas pelos usuários e perguntas internas. Responder e publicar exige resposta preenchida; a exclusão é exclusiva do Super Admin e auditada."
        actions={
          <Link href="/duvidas" target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
            <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Ver FAQ público
          </Link>
        }
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Seções de dúvidas">
        <AdminFilterLink href="/admin/perguntas" active={aba === "perguntas"}>
          <i className="bi bi-patch-question" aria-hidden="true" /> Perguntas ({allQuestions.length})
        </AdminFilterLink>
        <AdminFilterLink href="/admin/perguntas?aba=categorias" active={aba === "categorias"}>
          <i className="bi bi-tags" aria-hidden="true" /> Categorias ({categories.length})
        </AdminFilterLink>
      </nav>

      {aba === "categorias" ? (
        <QuestionCategoriesManager
          categories={categories}
          canCreate={canCreate}
          canUpdate={canUpdate}
          canDelete={canDelete}
          initialCreateOpen={initialCreateOpen}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar perguntas">
              {filters.map((item) => (
                <AdminFilterLink
                  key={item.key}
                  href={withQuery("/admin/perguntas", {
                    filtro: item.key === "todas" ? null : item.key,
                    categoria: categoryFilter || null,
                  })}
                  active={filter === item.key}
                >
                  {item.label} ({counts[item.key]})
                </AdminFilterLink>
              ))}
            </nav>

            {categories.length > 0 ? (
              <nav className="flex flex-wrap items-center gap-1.5" aria-label="Filtrar por categoria">
                <span className="mr-1 font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">
                  Categoria:
                </span>
                <Link
                  href={withQuery("/admin/perguntas", { filtro: filter === "todas" ? null : filter })}
                  className={categoryFilter === "" ? "pill pill-alt" : "pill"}
                  aria-current={categoryFilter === "" ? "page" : undefined}
                >
                  Todas
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={withQuery("/admin/perguntas", {
                      filtro: filter === "todas" ? null : filter,
                      categoria: category.id,
                    })}
                    className={categoryFilter === category.id ? "pill pill-alt" : "pill"}
                    aria-current={categoryFilter === category.id ? "page" : undefined}
                  >
                    {category.label}
                    {category.is_active ? "" : " (inativa)"}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>

          <QuestionsManager
            questions={filtered}
            categories={categories}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            isSuperAdmin={ctx.isSuperAdmin}
            initialCreateOpen={initialCreateOpen}
            filter={filter}
          />
        </>
      )}
    </div>
  );
}
