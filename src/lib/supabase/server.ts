import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseAnonKey, getSupabaseUrl, isProduction } from "@/lib/env";

/**
 * Cookies de auth/sessão: HttpOnly, Secure em produção, SameSite=Lax, Path=/.
 * O browser nunca lê o token; toda autenticação acontece no servidor.
 */
export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax" as const,
    path: "/",
  };
}

/**
 * Cliente Supabase de sessão para Server Components, Server Actions e
 * Route Handlers. Respeita RLS com o JWT do usuário autenticado.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, {
              ...options,
              ...authCookieOptions(),
            });
          });
        } catch {
          // Server Components não podem escrever cookies; o proxy renova a
          // sessão antes da renderização. Pode ser ignorado com segurança.
        }
      },
    },
  });
}
