"use client";

import { logoutAction } from "@/lib/auth/actions";

interface LogoutButtonProps {
  className?: string;
  /** Rótulo opcional; padrão é o item "Sair" da sidebar. */
  label?: string;
  showIcon?: boolean;
}

/**
 * Logout manual: avisa as outras abas (BroadcastChannel + storage) para
 * encerrarem a experiência logada e envia o formulário para a Server Action
 * que limpa a sessão local no servidor e redireciona para `/`.
 */
export function LogoutButton({ className, label, showIcon = true }: LogoutButtonProps) {
  function notifyOtherTabs() {
    const payload = { type: "logout", reason: "manual", ts: Date.now() };
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("ct-session");
        channel.postMessage(payload);
        channel.close();
      }
    } catch {
      // Sem BroadcastChannel: usa o storage event como fallback.
    }
    try {
      localStorage.setItem("ct-session:logout", JSON.stringify({ ...payload, nonce: Math.random() }));
    } catch {
      // Sem localStorage: a próxima navegação da outra aba já cai no login.
    }
  }

  return (
    <form action={logoutAction} className={className === "sidebar-form" ? "w-full" : undefined}>
      <button
        type="submit"
        className={className && className !== "sidebar-form" ? className : "sidebar-logout"}
        onClick={notifyOtherTabs}
      >
        {showIcon ? <i className="bi bi-box-arrow-right" aria-hidden="true" /> : null}
        <span className="sidebar-link__label">{label ?? "Sair"}</span>
      </button>
    </form>
  );
}
