import { NextResponse, type NextRequest } from "next/server";
import {
  ACTIVITY_COOKIE_NAME,
  activityCookieOptions,
  expiredActivityCookieOptions,
  signActivityCookie,
  verifyActivityCookie,
} from "@/lib/auth/activity-cookie";
import { buildLoginUrl, sanitizeNextPath } from "@/lib/auth/next-path";
import { isIdleExpired } from "@/lib/auth/session-policy";
import { applyProxyCookies, createProxyAuth } from "@/lib/supabase/middleware";

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://opengraph.githubassets.com",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/inicio" ||
    pathname.startsWith("/inicio/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  const { pathname, search } = request.nextUrl;

  const { supabase, pending, responseHeaders } = createProxyAuth(request);
  let redirectUrl: URL | null = null;
  const privateResponse = isProtectedPath(pathname);

  if (privateResponse) {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    const clearLocalSession = async () => {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Ignora: os cookies serão limpos explicitamente abaixo.
      }
      request.cookies.getAll().forEach((cookie) => {
        if (cookie.name.startsWith("sb-") || cookie.name === ACTIVITY_COOKIE_NAME) {
          request.cookies.set(cookie.name, "");
          pending.push({
            name: cookie.name,
            value: "",
            options: expiredActivityCookieOptions(),
          });
        }
      });
    };

    const loginWithIdleAndRedirect = async () => {
      await clearLocalSession();
      const nextPath = sanitizeNextPath(pathname + search);
      const loginPath = buildLoginUrl({ motivo: "inatividade", next: nextPath });
      redirectUrl = new URL(loginPath, request.url);
    };

    if (!user) {
      const nextPath = sanitizeNextPath(pathname + search);
      redirectUrl = new URL(buildLoginUrl({ next: nextPath }), request.url);
    } else {
      const { data: profile } = await supabase
        .from("profiles")
        .select("profile_type, status")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile || profile.status !== "ativo") {
        await clearLocalSession();
        redirectUrl = new URL("/login", request.url);
      } else if (pathname.startsWith("/admin") && profile.profile_type === "user") {
        redirectUrl = new URL("/inicio", request.url);
      } else {
        const now = Date.now();
        const rawActivity = request.cookies.get(ACTIVITY_COOKIE_NAME)?.value;
        const activity = await verifyActivityCookie(rawActivity);

        if (!activity || activity.userId !== user.id || isIdleExpired(profile.profile_type, activity.timestampMs, now)) {
          await loginWithIdleAndRedirect();
        } else {
          // Sliding expiration: renova o cookie assinado a cada requisição real.
          try {
            const token = await signActivityCookie(user.id, now);
            request.cookies.set(ACTIVITY_COOKIE_NAME, token);
            pending.push({ name: ACTIVITY_COOKIE_NAME, value: token, options: activityCookieOptions() });
          } catch {
            // Segredo ausente/inválido → fail-closed.
            await loginWithIdleAndRedirect();
          }
        }
      }
    }
  }

  // Encaminha ao Next os headers do request com cookies atualizados + nonce/CSP
  // (o Next extrai o nonce do header Content-Security-Policy para os scripts inline).
  const requestHeaders = new Headers(request.headers);
  const cookieHeader = request.cookies
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
  requestHeaders.set("cookie", cookieHeader);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  let response: NextResponse;
  if (redirectUrl) {
    response = NextResponse.redirect(redirectUrl);
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }

  response.headers.set("Content-Security-Policy", csp);
  if (privateResponse) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  }
  applyProxyCookies(response, pending);
  for (const [key, value] of Object.entries(responseHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: [
    {
      // Todas as páginas; exclui API, assets estáticos do Next, imagens/fontes
      // e arquivos públicos com extensão. Prefetch não passa pelo proxy.
      source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
