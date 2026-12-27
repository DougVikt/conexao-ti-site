import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/** Permite as rotas públicas e bloqueia áreas privadas, de API e de autenticação. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/inicio",
          "/admin",
          "/api",
          "/auth",
          "/login",
          "/cadastro",
          "/recuperar-senha",
          "/redefinir-senha",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/").replace(/\/+$/, ""),
  };
}
