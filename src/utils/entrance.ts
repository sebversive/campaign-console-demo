import { useEffect, useRef } from "react";

/*
  One-time page entrance. An inline script in index.astro stamps <html> with `js`
  (so the hidden states only apply when JavaScript is present, never a flash of
  invisible content) and with `calm` when this session has already entered or the
  user prefers reduced motion. This hook only schedules the reveal; the hidden and
  transition states live in global.css keyed on [data-reveal] / [data-reveal-group].

  mode "seq"    : reveal after a fixed delay, for the above-fold power-on sequence.
  mode "inview" : reveal when scrolled into view (threshold 0.15, rootMargin -8%),
                  once, for below-fold sections. An optional delay trails the reveal
                  after the element enters view, so a label can follow its chart.

  When calm (already entered, no JS, or reduced motion) the element is never
  hidden, so nothing animates and everything is present at full opacity.
*/
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  mode: "seq" | "inview",
  opts: { delay?: number } = {},
) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const root = document.documentElement;
    const calm =
      !root.classList.contains("js") || root.classList.contains("calm");
    if (calm) return;

    if (mode === "seq") {
      const t = window.setTimeout(() => el.classList.add("is-in"), opts.delay ?? 0);
      return () => window.clearTimeout(t);
    }

    let t = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          t = window.setTimeout(() => el.classList.add("is-in"), opts.delay ?? 0);
        }
      },
      { threshold: 0.15, rootMargin: "-8% 0px -8% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  return ref;
}

/* Whether the page should skip motion entirely (SSR-safe: true off the client). */
export function isCalm(): boolean {
  if (typeof document === "undefined") return true;
  const root = document.documentElement;
  return !root.classList.contains("js") || root.classList.contains("calm");
}
