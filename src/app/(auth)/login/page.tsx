import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabs, type AuthMode } from "@/components/auth/auth-tabs";
import { sanitizeNextPath } from "@/lib/auth/next-path";
import {
  ADMIN_PENDING_APPROVAL_MESSAGE,
  CONFIRMATION_ERROR_MESSAGE,
  EMAIL_ALREADY_REGISTERED_MESSAGE,
  EMAIL_CONFIRMED_MESSAGE,
  IDLE_LOGOUT_MESSAGE,
  type AuthNotice,
} from "@/lib/auth/notices";
import { redirectIfActiveSession } from "@/lib/auth/page-guard";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Entrar — Conexão TI",
  description: "Entre ou crie sua conta na comunidade Conexão TI.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = sanitizeNextPath(first(params.next));

  // Com sessão ativa, /login redireciona para next sanitizado ou /inicio.
  await redirectIfActiveSession(next);

  const modo = first(params.modo);
  const erro = first(params.erro);
  const motivo = first(params.motivo);
  const confirmado = first(params.confirmado);
  const aviso = first(params.aviso);
  const rawEmail = first(params.email);
  const initialEmail = rawEmail ? rawEmail.trim().toLowerCase().slice(0, 254) : "";

  let initialNotice: AuthNotice | null = null;
  if (erro === "email_cadastrado") {
    initialNotice = { kind: "warn", message: EMAIL_ALREADY_REGISTERED_MESSAGE };
  } else if (motivo === "inatividade") {
    initialNotice = { kind: "info", message: IDLE_LOGOUT_MESSAGE };
  } else if (erro === "confirmacao") {
    initialNotice = { kind: "error", message: CONFIRMATION_ERROR_MESSAGE };
  } else if (confirmado === "1") {
    initialNotice = { kind: "success", message: EMAIL_CONFIRMED_MESSAGE };
  } else if (aviso === "aprovacao") {
    initialNotice = { kind: "info", message: ADMIN_PENDING_APPROVAL_MESSAGE };
  }

  const forceEnter =
    erro === "email_cadastrado" ||
    motivo === "inatividade" ||
    confirmado === "1" ||
    aviso === "aprovacao" ||
    erro === "confirmacao";
  const initialMode: AuthMode = modo === "cadastro" && !forceEnter ? "cadastro" : "entrar";

  return (
    <section aria-labelledby="auth-title" className="flex flex-col gap-5">
      <header className="text-center">
        <h1 id="auth-title" className="font-title text-[1.55rem] font-bold leading-tight text-white">
          {initialMode === "cadastro" ? "Crie sua conta" : "Acesse sua conta"}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Entre na comunidade ou use um código de acesso para se cadastrar.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="ct-tabs" aria-hidden="true">
            <span className="ct-tab">Entrar</span>
            <span className="ct-tab">Criar conta</span>
          </div>
        }
      >
        <AuthTabs initialMode={initialMode} initialNotice={initialNotice} initialEmail={initialEmail} next={next} />
      </Suspense>
    </section>
  );
}
