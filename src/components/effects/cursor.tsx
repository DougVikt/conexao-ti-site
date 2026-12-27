"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR = "a, button, [role='button'], .filter-chip, .ct-tab, label, summary";
const NATIVE_SELECTOR = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const EASE_MS = 85;
const EPSILON = 0.25;

/**
 * Cursor customizado (ponto + anel) apenas em dispositivos com ponteiro fino
 * e sem preferência por movimento reduzido. Nunca bloqueia foco/navegação.
 *
 * Otimizações:
 * - o pointermove só guarda as coordenadas; nenhum DOM é lido/escrito por evento;
 * - o rAF só roda enquanto o anel precisa alcançar o ponteiro e para ao assentar;
 * - a posição usa a propriedade `translate` (composta na GPU) e o hover/pressed
 *   animam via `scale`, sem alterar width/height/margin (evita layout);
 * - o alvo do ponteiro é cacheado: `closest()` só roda quando o elemento muda.
 */
export function CursorEffect() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null;

    const start = () => {
      if (stop) return;

      document.body.classList.add("cursor-native-off");

      let targetX = -100;
      let targetY = -100;
      let dotX = targetX;
      let dotY = targetY;
      let ringX = targetX;
      let ringY = targetY;
      let targetEl: EventTarget | null = null;
      let rafId = 0;
      let lastTime = 0;
      let visible = false;
      let overNative = false;
      let interactive = false;
      let pressed = false;

      const applyState = () => {
        const shown = visible && !overNative;
        dot.classList.toggle("is-visible", visible);
        ring.classList.toggle("is-visible", visible);
        dot.classList.toggle("is-hidden", !shown);
        ring.classList.toggle("is-hidden", !shown);
        dot.classList.toggle("is-hover", interactive && shown);
        ring.classList.toggle("is-hover", interactive && shown);
        dot.classList.toggle("is-pressed", pressed);
        ring.classList.toggle("is-pressed", pressed);
      };

      const draw = (now: number) => {
        const elapsed = lastTime ? Math.min(now - lastTime, 50) : 16.667;
        lastTime = now;
        const ease = 1 - Math.exp(-elapsed / EASE_MS);

        if (dotX !== targetX || dotY !== targetY) {
          dotX = targetX;
          dotY = targetY;
          dot.style.translate = `${dotX}px ${dotY}px`;
        }

        ringX += (targetX - ringX) * ease;
        ringY += (targetY - ringY) * ease;

        if (Math.abs(targetX - ringX) <= EPSILON && Math.abs(targetY - ringY) <= EPSILON) {
          ringX = targetX;
          ringY = targetY;
          ring.style.translate = `${ringX}px ${ringY}px`;
          rafId = 0;
          lastTime = 0;
          return;
        }

        ring.style.translate = `${ringX}px ${ringY}px`;
        rafId = window.requestAnimationFrame(draw);
      };

      const schedule = () => {
        if (!rafId && !document.hidden) {
          lastTime = 0;
          rafId = window.requestAnimationFrame(draw);
        }
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;

        targetX = event.clientX;
        targetY = event.clientY;

        let stateChanged = false;

        if (!visible) {
          visible = true;
          dotX = targetX;
          dotY = targetY;
          ringX = targetX;
          ringY = targetY;
          dot.style.translate = `${dotX}px ${dotY}px`;
          ring.style.translate = `${ringX}px ${ringY}px`;
          stateChanged = true;
        }

        if (event.target !== targetEl) {
          targetEl = event.target;
          const el = targetEl instanceof Element ? targetEl : null;
          const native = Boolean(el?.closest(NATIVE_SELECTOR));
          const hover = !native && Boolean(el?.closest(INTERACTIVE_SELECTOR));
          if (native !== overNative || hover !== interactive) {
            overNative = native;
            interactive = hover;
            stateChanged = true;
          }
        }

        if (stateChanged) applyState();
        schedule();
      };

      const onDown = (event: PointerEvent) => {
        if (event.pointerType === "touch" || pressed || !visible) return;
        pressed = true;
        applyState();
      };

      const onUp = () => {
        if (!pressed) return;
        pressed = false;
        applyState();
      };

      const onLeave = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
          lastTime = 0;
        }
        if (!visible && !pressed) return;
        visible = false;
        overNative = false;
        interactive = false;
        pressed = false;
        targetEl = null;
        applyState();
      };

      const onVisibility = () => {
        if (document.hidden) {
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
            lastTime = 0;
          }
          return;
        }
        if (visible && (dotX !== targetX || dotY !== targetY || ringX !== targetX || ringY !== targetY)) {
          schedule();
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onUp, { passive: true });
      window.addEventListener("blur", onLeave);
      document.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);

      stop = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        window.removeEventListener("blur", onLeave);
        document.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("visibilitychange", onVisibility);
        document.body.classList.remove("cursor-native-off");
        dot.className = "cursor-dot";
        ring.className = "cursor-ring";
        dot.style.translate = "";
        ring.style.translate = "";
        rafId = 0;
      };
    };

    const sync = () => {
      if (fine.matches && !reduced.matches) {
        start();
      } else if (stop) {
        stop();
        stop = null;
      }
    };

    sync();
    fine.addEventListener("change", sync);
    reduced.addEventListener("change", sync);

    return () => {
      fine.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      if (stop) {
        stop();
        stop = null;
      }
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
    </>
  );
}
