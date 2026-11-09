import { useEffect, useRef } from "react";

/*
  Restrained pointer response for the primary chart cards. While a fine pointer
  moves over the card, its cursor coordinates are written to --mx / --my (rAF
  throttled, one layout read and one write per frame) and an is-glowing class is
  set; the CSS in global.css turns those into a radial sheen and a border light
  that concentrate toward the cursor. pointerleave drops the class and CSS fades
  both layers out over 300ms.

  There is no transform here on purpose: the card must read as machined glass, not
  a tilting toy. The effect is skipped entirely under reduced motion and on touch /
  hover-less devices, and touch pointers are ignored even on hybrid machines. The
  glow layers are pseudo-elements with pointer-events: none, so chart hit-testing
  and tooltips are untouched.
*/
export function usePointerGlow<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const noHover =
      window.matchMedia("(hover: none)").matches ||
      window.matchMedia("(pointer: coarse)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (noHover || reduce) return;

    let raf = 0;
    let cx = 0;
    let cy = 0;

    const apply = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${cx - r.left}px`);
      el.style.setProperty("--my", `${cy - r.top}px`);
    };

    const onMove = (e: PointerEvent) => {
      // Ignore touch even on hybrid devices; this is a fine-pointer affordance.
      if (e.pointerType === "touch") return;
      cx = e.clientX;
      cy = e.clientY;
      el.classList.add("is-glowing");
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      el.classList.remove("is-glowing");
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return ref;
}
