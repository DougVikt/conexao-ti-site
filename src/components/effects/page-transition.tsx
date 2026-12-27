"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Aplica a animação `page-enter` somente ao slot de conteúdo quando a rota
 * muda. O wrapper externo (shell persistente) permanece montado.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={`page-enter ${className ?? ""}`}>
      {children}
    </div>
  );
}
