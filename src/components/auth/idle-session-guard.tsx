"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CHANNEL_NAME = "ct-session";
const ACTIVITY_STORAGE_KEY = "ct-session:activity";
const LOGOUT_STORAGE_KEY = "ct-session:logout";
const HEARTBEAT_MIN_INTERVAL_MS = 60_000;
const EVENT_THROTTLE_MS = 300;

interface IdleSessionGuardProps {
  /** Minutos de inatividade até expirar; `null` desliga o timeout. */
  timeoutMinutes: number | null;
  /** Segundos de aviso prévio antes de expirar. */
  warningSeconds: number;
}

interface SessionMessage {
  type?: string;
  reason?: string;
  ts?: number;
}

function currentNextPath(): string {
  if (typeof window === "undefined") return "/inicio";
  const path = `${window.location.pathname}${window.location.search}`;
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/login")) return "/inicio";
  return path;
}

function buildIdleLoginUrl(next: string): string {
  return `/login?motivo=inatividade&next=${encodeURIComponent(next)}`;
}

/**
 * Guard de inatividade no cliente (UX, não é barreira de segurança):
 * - conta atividade real do usuário (ponteiro, teclado, toque, clique, scroll,
 *   aba visível) e sincroniza entre abas via BroadcastChannel + storage;
 * - exibe banner não modal nos últimos `warningSeconds` com contagem mm:ss;
 * - heartbeat POST /api/auth/atividade no máximo 1×/min e só com atividade;
 * - ao expirar (ou aba oculta além do limite), POST /api/auth/inatividade e
 *   redireciona para /login?motivo=inatividade&next=<rota atual>.
 * A barreira real é o proxy + requireActiveProfile() no servidor.
 */
export function IdleSessionGuard({ timeoutMinutes, warningSeconds }: IdleSessionGuardProps) {
  const timeoutMs = timeoutMinutes === null ? null : timeoutMinutes * 60 * 1000;
  const warningMs = warningSeconds * 1000;

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  const lastActivityRef = useRef(0);
  const lastHeartbeatRef = useRef(0);
  const pendingActivityRef = useRef(false);
  const lastEventRef = useRef(0);
  const lastBroadcastRef = useRef(0);
  const doneRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const broadcast = useCallback((message: { type: "activity" | "logout"; reason?: "manual" | "idle"; ts: number }) => {
    try {
      channelRef.current?.postMessage(message);
    } catch {
      // BroadcastChannel indisponível: storage event cobre o fallback.
    }
    try {
      const key = message.type === "logout" ? LOGOUT_STORAGE_KEY : ACTIVITY_STORAGE_KEY;
      localStorage.setItem(key, JSON.stringify({ ...message, nonce: Math.random() }));
    } catch {
      // Sem localStorage (modo restrito): segue apenas neste aba.
    }
  }, []);

  const expireNow = useCallback(async () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setRemainingSeconds(null);
    broadcast({ type: "logout", reason: "idle", ts: Date.now() });
    const next = currentNextPath();
    // Encerra sessão local + limpa cookies no servidor e navega ao login.
    try {
      await fetch("/api/auth/inatividade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next }),
        cache: "no-store",
        credentials: "same-origin",
        keepalive: true,
      });
    } catch {
      // Mesmo sem rede, o proxy/guard do servidor aplica fail-closed na próxima navegação.
    }
    window.location.replace(buildIdleLoginUrl(next));
  }, [broadcast]);

  const sendHeartbeat = useCallback(async () => {
    if (doneRef.current) return;
    try {
      const response = await fetch("/api/auth/atividade", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (response.status === 401) {
        void expireNow();
        return;
      }
      if (response.status === 204) {
        lastHeartbeatRef.current = Date.now();
      }
    } catch {
      // Falha de rede: tenta novamente no próximo ciclo; servidor continua validando.
    }
  }, [expireNow]);

  useEffect(() => {
    if (timeoutMs === null) return;

    doneRef.current = false;
    lastActivityRef.current = Date.now();
    lastHeartbeatRef.current = Date.now();
    pendingActivityRef.current = false;
    lastEventRef.current = 0;

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current = channel;
      }
    } catch {
      channel = null;
    }

    const applyRemoteActivity = (ts: number) => {
      if (doneRef.current) return;
      const now = Date.now();
      const effective = Math.min(now, ts);
      if (effective > lastActivityRef.current) {
        lastActivityRef.current = effective;
      }
      // Outra aba está ativa: o cookie compartilhado será renovado pelo heartbeat dela.
      pendingActivityRef.current = false;
      setRemainingSeconds((prev) => (prev === null ? prev : null));
    };

    const handleLogoutMessage = (reason: string | undefined) => {
      if (reason === "manual") {
        if (doneRef.current) return;
        doneRef.current = true;
        window.location.replace("/");
      } else {
        void expireNow();
      }
    };

    const handleChannelMessage = (event: MessageEvent) => {
      const data = event.data as SessionMessage | null;
      if (!data || typeof data !== "object") return;
      if (data.type === "activity" && typeof data.ts === "number") {
        applyRemoteActivity(data.ts);
      } else if (data.type === "logout") {
        handleLogoutMessage(data.reason);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (!event.newValue) return;
      if (event.key === ACTIVITY_STORAGE_KEY) {
        try {
          const data = JSON.parse(event.newValue) as SessionMessage;
          if (data?.type === "activity" && typeof data.ts === "number") applyRemoteActivity(data.ts);
        } catch {
          // Ignora payload corrompido.
        }
      } else if (event.key === LOGOUT_STORAGE_KEY) {
        try {
          const data = JSON.parse(event.newValue) as SessionMessage;
          if (data?.type === "logout") handleLogoutMessage(data.reason);
        } catch {
          // Ignora payload corrompido.
        }
      }
    };

    const markLocalActivity = () => {
      if (doneRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      pendingActivityRef.current = true;
      setRemainingSeconds((prev) => (prev === null ? prev : null));
      if (now - lastBroadcastRef.current >= 500) {
        lastBroadcastRef.current = now;
        broadcast({ type: "activity", ts: now });
      }
    };

    const handleUserEvent = () => {
      if (doneRef.current) return;
      const now = Date.now();
      if (now - lastEventRef.current < EVENT_THROTTLE_MS) return;
      lastEventRef.current = now;
      markLocalActivity();
    };

    const tick = () => {
      if (doneRef.current) return;
      const now = Date.now();

      // Heartbeat: no máximo 1×/min e somente se houve atividade desde o último envio.
      if (pendingActivityRef.current && now - lastHeartbeatRef.current >= HEARTBEAT_MIN_INTERVAL_MS) {
        pendingActivityRef.current = false;
        void sendHeartbeat();
      }

      const remaining = timeoutMs - (now - lastActivityRef.current);
      if (remaining <= 0) {
        void expireNow();
        return;
      }
      if (remaining <= warningMs) {
        const seconds = Math.ceil(remaining / 1000);
        setRemainingSeconds((prev) => (prev === seconds ? prev : seconds));
      } else {
        setRemainingSeconds((prev) => (prev === null ? prev : null));
      }
    };

    const handleVisibility = () => {
      if (doneRef.current) return;
      if (document.visibilityState === "visible") {
        if (Date.now() - lastActivityRef.current >= timeoutMs) {
          void expireNow();
          return;
        }
        // Voltar para a aba visível conta como atividade.
        lastEventRef.current = 0;
        markLocalActivity();
        tick();
      }
    };

    channel?.addEventListener("message", handleChannelMessage);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("pointerdown", handleUserEvent, { passive: true });
    window.addEventListener("pointermove", handleUserEvent, { passive: true });
    window.addEventListener("keydown", handleUserEvent, { passive: true });
    window.addEventListener("touchstart", handleUserEvent, { passive: true });
    window.addEventListener("click", handleUserEvent, { passive: true });
    window.addEventListener("scroll", handleUserEvent, { passive: true });
    window.addEventListener("wheel", handleUserEvent, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    const interval = window.setInterval(tick, 1000);
    tick();

    return () => {
      window.clearInterval(interval);
      channel?.removeEventListener("message", handleChannelMessage);
      if (channel) channel.close();
      channelRef.current = null;
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pointerdown", handleUserEvent);
      window.removeEventListener("pointermove", handleUserEvent);
      window.removeEventListener("keydown", handleUserEvent);
      window.removeEventListener("touchstart", handleUserEvent);
      window.removeEventListener("click", handleUserEvent);
      window.removeEventListener("scroll", handleUserEvent);
      window.removeEventListener("wheel", handleUserEvent);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [timeoutMs, warningMs, broadcast, expireNow, sendHeartbeat]);

  if (timeoutMs === null || remainingSeconds === null) return null;

  const safeSeconds = Math.max(0, remainingSeconds);
  const mm = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const ss = String(safeSeconds % 60).padStart(2, "0");

  const handleContinue = () => {
    if (doneRef.current) return;
    const now = Date.now();
    lastActivityRef.current = now;
    pendingActivityRef.current = false;
    lastHeartbeatRef.current = now;
    lastEventRef.current = now;
    setRemainingSeconds(null);
    broadcast({ type: "activity", ts: now });
    void sendHeartbeat();
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-[1400] w-[min(94vw,580px)] -translate-x-1/2">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="ct-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3.5 shadow-2xl"
        style={{ background: "rgba(12, 16, 25, 0.97)", borderColor: "rgba(245, 158, 11, 0.45)" }}
      >
        <div className="flex items-start gap-2.5">
          <i className="bi bi-hourglass-split mt-0.5 text-lg text-amber-300" aria-hidden="true" />
          <p className="text-sm leading-snug text-[var(--text-main)]">
            Sua sessão expira em{" "}
            <strong className="font-code tabular-nums text-amber-200">
              {mm}:{ss}
            </strong>{" "}
            por inatividade
          </p>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button type="button" className="btn-cta-primary btn-sm" onClick={handleContinue}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true" />
            Continuar conectado
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => void expireNow()}>
            Sair agora
          </button>
        </div>
      </div>
    </div>
  );
}
