"use client";

import { useEffect, useRef } from "react";

const SPOTLIGHT_HALF = 310;

/** Fundo espacial global: estrelas em camadas + brilho que segue o ponteiro. */
export function SpaceBackground() {
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const spotlight = spotlightRef.current;
    if (!spotlight) return;

    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null;

    const start = () => {
      if (stop) return;

      let frame = 0;
      let x = 0;
      let y = 0;
      let visible = false;

      const apply = () => {
        frame = 0;
        spotlight.style.translate = `${x - SPOTLIGHT_HALF}px ${y - SPOTLIGHT_HALF}px`;
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        x = event.clientX;
        y = event.clientY;
        if (!visible) {
          visible = true;
          spotlight.classList.add("is-visible");
        }
        if (!frame) frame = window.requestAnimationFrame(apply);
      };

      const onLeave = () => {
        if (!visible) return;
        visible = false;
        spotlight.classList.remove("is-visible");
      };

      const onVisibility = () => {
        if (document.hidden) {
          if (frame) {
            window.cancelAnimationFrame(frame);
            frame = 0;
          }
          return;
        }
        if (visible && !frame) apply();
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("blur", onLeave);
      document.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);

      stop = () => {
        if (frame) window.cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("blur", onLeave);
        document.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("visibilitychange", onVisibility);
        spotlight.classList.remove("is-visible");
        spotlight.style.translate = "";
        frame = 0;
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
    <div className="bg-space" aria-hidden="true">
      <div className="bg-space__stars bg-space__stars--far" />
      <div className="bg-space__stars bg-space__stars--near" />
      <div className="bg-space__spotlight" ref={spotlightRef} />
      <div className="bg-space__horizon" />
    </div>
  );
}
