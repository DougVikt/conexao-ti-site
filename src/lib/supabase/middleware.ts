import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import type { Database } from "@/types/database";
import { getSupabaseAnonKey, getSupabaseUrl, isProduction } from "@/lib/env";

export interface ProxyCookieUpdate {
  name: string;
  value: string;
  options: {
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "lax" | "strict" | "none";
    path?: string;
    maxAge?: number;
    expires?: Date;
    domain?: string;
  };
}

export interface ProxyAuth {
  supabase: ReturnType<typeof createServerClient<Database>>;
  pending: ProxyCookieUpdate[];
  responseHeaders: Record<string, string>;
}

/**
 * Cria o cliente Supabase para o proxy (renovação de sessão) coletando os
 * cookies e headers que devem ser aplicados na resposta final. Os cookies de
 * auth são sempre gravados com HttpOnly/Secure(prod)/SameSite=Lax/Path=/.
 * Mutar request.cookies mantém o header Cookie do request atualizado para os
 * Server Components a jusante.
 */
export function createProxyAuth(request: NextRequest): ProxyAuth {
  const pending: ProxyCookieUpdate[] = [];
  const responseHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          pending.push({
            name,
            value,
            options: {
              ...options,
              httpOnly: true,
              secure: isProduction(),
              sameSite: "lax",
              path: "/",
            },
          });
        });
        if (headers) {
          Object.assign(responseHeaders, headers);
        }
      },
    },
  });

  return { supabase, pending, responseHeaders };
}

export function applyProxyCookies(response: NextResponse, pending: ProxyCookieUpdate[]): void {
  for (const cookie of pending) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
}
