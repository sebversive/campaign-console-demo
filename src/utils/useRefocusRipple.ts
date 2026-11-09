import { useEffect, useRef } from "react";

/*
  The reporting-window switch reads as a wave refocusing down the console. Each
  major section plays a brief opacity dip when the window changes, staggered by its
  group index (60ms apart) so the update ripples top to bottom: KPI strip, then
  pipeline, then channels, then tables.

  This is a dip, not a flash: opacity eases down to 0.6 and back over ~220ms via the
  Web Animations API, which restarts cleanly on each switch with no React re-render,
  no unmount, and no layout change. The data underneath morphs in place (KPI counts,
  meters re-fill, charts update); this only choreographs the attention.

  Skipped on the first mount (the entrance owns that) and under reduced motion.
*/

const DIP_MS = 220;
const GROUP_OFFSET_MS = 60;

export function useRefocusRipple<T extends HTMLElement = HTMLDivElement>(
  trigger: unknown,
  group: number,
) {
  const ref = useRef<T | null>(null);
  const first = useRef(true);

  useEffect(() => {
    // The first run is the initial mount; the entrance handles that beat.
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anim = el.animate(
      [{ opacity: 1 }, { opacity: 0.6, offset: 0.35 }, { opacity: 1 }],
      {
        duration: DIP_MS,
        delay: group * GROUP_OFFSET_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "none",
      },
    );
    return () => anim.cancel();
  }, [trigger]);

  return ref;
}
