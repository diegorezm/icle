import gsap from "gsap";
import { type RefObject, useEffect } from "react";

/**
 * Coreografia leve com GSAP para entrada de páginas/cartas do Menu RPG.
 * Respeita automaticamente `prefers-reduced-motion: reduce`.
 */
export function useRpgEntrance(ref: RefObject<HTMLElement | null>, depsKey: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 10, scale: 0.99 },
        { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: "back.out(1.25)", clearProps: "transform,opacity" },
      );
      const rows = el.querySelectorAll("[data-rpg-stagger]");
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { opacity: 0, x: -8 },
          { opacity: 1, x: 0, duration: 0.22, stagger: 0.025, ease: "power2.out", clearProps: "transform,opacity" },
        );
      }
    });
    return () => mm.revert();
  }, [ref, depsKey]);
}
