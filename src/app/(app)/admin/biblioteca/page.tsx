import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { LibraryManager, type AdminLibraryItemRow } from "@/components/admin/library-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { hasB2Config } from "@/lib/env";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Biblioteca — Admin Conexão TI" };

export default async function AdminBibliotecaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("library", "/admin/biblioteca");
  const params = await searchParams;
  const novo = Array.isArray(params.novo) ? params.novo[0] : params.novo;

  const [{ data: items }, { data: files }] = await Promise.all([
    ctx.supabase
      .from("library_items")
      .select("id, title, slug, description, display_order")
      .order("display_order", { ascending: true })
      .order("title", { ascending: true }),
    ctx.supabase
      .from("library_files")
      .select("id, library_item_id, title, original_name, mime_type, size_bytes, display_order")
      .order("display_order", { ascending: true })
      .order("title", { ascending: true }),
  ]);

  const filesByItem = new Map<string, NonNullable<typeof files>>();
  for (const file of files ?? []) {
    const list = filesByItem.get(file.library_item_id) ?? [];
    list.push(file);
    filesByItem.set(file.library_item_id, list);
  }

  const rows: AdminLibraryItemRow[] = (items ?? []).map((item) => ({
    ...item,
    files: (filesByItem.get(item.id) ?? []).map((file) => ({
      id: file.id,
      library_item_id: file.library_item_id,
      title: file.title,
      original_name: file.original_name,
      mime_type: file.mime_type,
      size_bytes: file.size_bytes,
      display_order: file.display_order,
    })),
  }));

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Estudos"
        title="Biblioteca"
        description="Vitrine pública de itens (matérias/pastas) e arquivos reais no Backblaze B2 privado. Download somente para membros ativos via URL assinada temporária."
      />
      <LibraryManager
        items={rows}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "library", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "library", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "library", "delete")}
        initialCreateOpen={novo === "1"}
        b2Configured={hasB2Config()}
      />
    </div>
  );
}
