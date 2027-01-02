import "server-only";

import { slugify } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

type SlugTable =
  | "posts"
  | "projects"
  | "courses"
  | "library_items"
  | "groups"
  | "question_categories"
  | "forum_categories";

/**
 * Gera um slug único no banco (verificação via service_role para enxergar
 * inclusive registros arquivados/excluídos que a RLS esconderia).
 * Em edições o chamador deve manter o slug existente (estável).
 */
export async function generateUniqueSlug(table: SlugTable, source: string, excludeId?: string): Promise<string> {
  const admin = createAdminClient();
  const base = slugify(source) || "item";
  let candidate = base;
  for (let attempt = 1; attempt <= 50; attempt += 1) {
    if (attempt > 1) {
      const suffix = attempt <= 10 ? `-${attempt}` : `-${Math.random().toString(36).slice(2, 6)}`;
      candidate = `${base.slice(0, 80 - suffix.length)}${suffix}`;
    }
    let query = admin.from(table).select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data, error } = await query;
    if (error) throw new Error("Não foi possível verificar a unicidade do slug.");
    if (!data || data.length === 0) return candidate;
  }
  return `${base.slice(0, 70)}-${crypto.randomUUID().slice(0, 8)}`;
}
