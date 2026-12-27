import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sanitizeNextPath } from "@/lib/auth/next-path";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Criar conta — Conexão TI",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** `/cadastro` apenas redireciona para a aba Criar conta em `/login`. */
export default async function CadastroRedirectPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = sanitizeNextPath(first(params.next));
  const motivo = first(params.motivo);

  const query = new URLSearchParams();
  query.set("modo", "cadastro");
  if (next) query.set("next", next);
  if (motivo) query.set("motivo", motivo);

  redirect(`/login?${query.toString()}`);
}
