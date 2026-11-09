import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, CloseIcon } from "./icons";
import { MAIN_ITEMS, VIZ_ITEMS, type NavItem } from "./Sidebar";

/*
  Phone section switcher (under 640px only; the CSS hides it everywhere else and
  hides the horizontally scrolling rail strip in its place).

  On phones the top bar scrolls away with the page; this full-width pill is the
  only sticky chrome, pinned (position: sticky) at the top safe-area inset. It
  shows the section currently being read. Tapping it opens a bottom sheet listing every
  rail section; picking one closes the sheet and smooth-scrolls there. The sheet
  closes on backdrop tap, Escape, the close button, or a downward swipe on its
  header, locks page scroll while open, and traps focus as a modal dialog.

  Scrollspy: an IntersectionObserver whose root is shrunk to a 1px "reading line"
  just below the pinned switcher. Whichever section crosses that line is current. A
  second observer on the page footer marks the end of the page, so a short final
  section still becomes current when it cannot scroll up to the line.
*/

const PHONE_QUERY = "(max-width: 639.98px)";
const ITEMS = [...MAIN_ITEMS, ...VIZ_ITEMS].filter((n) => n.interactive);
/* Gap between the bottom of the pinned switcher and a jumped-to section's top. The
   matching scroll-margin lives in global.css; the reading line sits just past it
   so a jumped-to section always registers as current. */
const READING_LINE = 20;
/* Swipe-to-dismiss: distance (px) or flick speed (px/ms) that closes the sheet. */
const SWIPE_CLOSE_PX = 64;
const SWIPE_CLOSE_VELOCITY = 0.5;

function useMediaQuery(query: string) {
  // False on the server and first client render so hydration matches.
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = globalThis.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function setScrollLocked(locked: boolean) {
  const value = locked ? "hidden" : "";
  document.documentElement.style.overflow = value;
  document.body.style.overflow = value;
}

export function SectionSwitcher() {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [active, setActive] = useState(ITEMS[0].id);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Bottom edge of the pinned switcher, in viewport px: its sticky top (the
  // resolved safe-area inset) plus its own height. 0 while it is hidden.
  const [chrome, setChrome] = useState(0);

  const barRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Scrollspy state, kept in refs so observer callbacks never go stale.
  const intersecting = useRef(new Set<string>());
  const atEnd = useRef(false);
  // While a sheet-initiated smooth scroll is in flight, hold the label on the
  // destination instead of flickering through every section it passes.
  const jumpLock = useRef<(() => void) | null>(null);

  const titleId = useId();
  const sheetId = useId();

  useEffect(() => setMounted(true), []);

  // Measure the pinned bottom edge. The computed `top` resolves the CSS
  // env(safe-area-inset-top) to px ("auto" while hidden, parsed as 0). The inset
  // can change on rotation, so remeasure on resize as well as on size changes.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const report = () =>
      setChrome((parseFloat(getComputedStyle(el).top) || 0) + el.offsetHeight);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    globalThis.addEventListener("resize", report);
    return () => {
      ro.disconnect();
      globalThis.removeEventListener("resize", report);
    };
  }, []);

  // Expose the pinned bottom edge to CSS for the sections' scroll-margin.
  useEffect(() => {
    document.documentElement.style.setProperty("--chrome-h", `${chrome}px`);
  }, [chrome]);

  const recompute = useCallback(() => {
    if (jumpLock.current) return;
    if (atEnd.current) {
      setActive(ITEMS[ITEMS.length - 1].id);
      return;
    }
    const current = ITEMS.find((n) => intersecting.current.has(n.id));
    if (current) setActive(current.id);
    // Nothing on the line (it sits in a gap between sections): keep the last one.
  }, []);

  // Scrollspy observers. Rebuilt when the pinned edge or viewport height changes,
  // since the reading line is expressed as root margins in px.
  useEffect(() => {
    if (!isPhone || chrome === 0) return;
    const sections = ITEMS.map((n) => document.getElementById(n.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    const footer = document.querySelector<HTMLElement>(".app-content > footer");

    let lineObserver: IntersectionObserver | null = null;
    const build = () => {
      lineObserver?.disconnect();
      intersecting.current.clear();
      const lineY = chrome + READING_LINE;
      const below = Math.max(0, globalThis.innerHeight - lineY - 1);
      lineObserver = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) intersecting.current.add(e.target.id);
            else intersecting.current.delete(e.target.id);
          }
          recompute();
        },
        { rootMargin: `-${lineY}px 0px -${below}px 0px`, threshold: 0 },
      );
      sections.forEach((s) => lineObserver!.observe(s));
    };
    build();

    // The footer is the last thing on the page: fully visible means scrolled to
    // (within the content padding of) the bottom.
    const endObserver = new IntersectionObserver(
      ([entry]) => {
        atEnd.current = entry.intersectionRatio >= 0.99;
        recompute();
      },
      { threshold: [0, 0.99, 1] },
    );
    if (footer) endObserver.observe(footer);

    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(build);
    };
    globalThis.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      globalThis.removeEventListener("resize", onResize);
      lineObserver?.disconnect();
      endObserver.disconnect();
      atEnd.current = false;
    };
  }, [isPhone, chrome, recompute]);

  const closeSheet = useCallback((returnFocus = true) => {
    setScrollLocked(false);
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus({ preventScroll: true });
  }, []);

  function openSheet() {
    setScrollLocked(true);
    setOpen(true);
  }

  // Leaving the phone layout (rotation, resize) with the sheet open closes it.
  useEffect(() => {
    if (!isPhone && open) closeSheet(false);
  }, [isPhone, open, closeSheet]);

  // Never leave the page locked if the island unmounts mid-open.
  useEffect(
    () => () => {
      setScrollLocked(false);
      jumpLock.current?.();
    },
    [],
  );

  // On open: center the current row in the list and move focus onto it. Scrolling
  // the list by hand (not scrollIntoView or a scrolling focus) keeps the page put.
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const row =
      list?.querySelector<HTMLButtonElement>("[aria-current]") ??
      sheetRef.current?.querySelector<HTMLButtonElement>("button");
    if (list && row && list.contains(row)) {
      list.scrollTop = Math.max(0, row.offsetTop - (list.clientHeight - row.offsetHeight) / 2);
    }
    row?.focus({ preventScroll: true });
  }, [open]);

  // While open: Escape closes, Tab cycles within the sheet.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSheet();
        return;
      }
      if (e.key !== "Tab" || !sheetRef.current) return;
      const focusables = Array.from(sheetRef.current.querySelectorAll<HTMLElement>("button"));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;
      if (!sheetRef.current.contains(current)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && current === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeSheet]);

  function jumpTo(id: string) {
    const el = document.getElementById(id);
    closeSheet();
    if (!el) return;

    // Hold the label on the destination until the scroll settles (scrollend where
    // supported, a timeout otherwise), then hand back to the scrollspy.
    jumpLock.current?.();
    setActive(id);
    let timer = 0;
    const release = () => {
      globalThis.removeEventListener("scrollend", release);
      clearTimeout(timer);
      if (jumpLock.current === release) jumpLock.current = null;
      recompute();
    };
    jumpLock.current = release;
    globalThis.addEventListener("scrollend", release);
    timer = globalThis.setTimeout(release, 1200);

    const reduce = globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  // Swipe-to-dismiss on the sheet header. The sheet follows the finger downward;
  // releasing past the distance or speed threshold closes it, otherwise it springs
  // back via the normal transition.
  const drag = useRef<{ id: number; y: number; t: number; dy: number } | null>(null);

  function onDragStart(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    drag.current = { id: e.pointerId, y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (sheetRef.current) sheetRef.current.style.transition = "none";
  }

  function onDragMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !sheetRef.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    sheetRef.current.style.transform = `translateY(${d.dy}px)`;
  }

  function onDragEnd(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (sheetRef.current) {
      sheetRef.current.style.transition = "";
      sheetRef.current.style.transform = "";
    }
    const velocity = d.dy / Math.max(1, performance.now() - d.t);
    const dismissed =
      e.type === "pointerup" &&
      (d.dy > SWIPE_CLOSE_PX || (d.dy > 16 && velocity > SWIPE_CLOSE_VELOCITY));
    if (dismissed) closeSheet();
  }

  const current = ITEMS.find((n) => n.id === active) ?? ITEMS[0];
  const CurrentIcon = current.Icon;

  function renderRow({ id, label, Icon }: NavItem) {
    const isActive = id === active;
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => jumpTo(id)}
          aria-current={isActive ? "location" : undefined}
          className={`flex min-h-[48px] w-full items-center gap-3 rounded-[var(--r-sm)] px-3 text-left text-[14px] font-[550] transition-colors duration-[var(--dur-1)] ${
            isActive ? "bg-accent-soft text-hi" : "text-muted active:bg-hover"
          }`}
        >
          <Icon className={`shrink-0 ${isActive ? "text-ink" : "text-faint"}`} />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {isActive ? <Check className="shrink-0 text-accent" /> : null}
        </button>
      </li>
    );
  }

  return (
    <>
      <div ref={barRef} className="section-switcher no-print">
        <button
          ref={buttonRef}
          type="button"
          onClick={openSheet}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={sheetId}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--r-pill)] border border-line-1 bg-surface-2 pr-4 pl-4 text-[13px] font-[550] text-ink transition-[border-color,transform] duration-[var(--dur-1)] hover:border-line-2 active:scale-[0.98] aria-expanded:border-line-2"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <CurrentIcon className="shrink-0 text-faint" />
            <span className="sr-only">Current section: </span>
            <span className="truncate">{current.label}</span>
          </span>
          <ChevronDown
            className={`shrink-0 text-faint transition-transform duration-[var(--dur-2)] ease-[var(--ease-out)] ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {mounted
        ? createPortal(
            <>
              <div
                className={`section-sheet-backdrop no-print ${open ? "is-open" : ""}`}
                onClick={() => closeSheet()}
                aria-hidden="true"
              />
              <div
                ref={sheetRef}
                id={sheetId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={`section-sheet no-print ${open ? "is-open" : ""}`}
              >
                {/* Drag zone: grab handle plus title row. */}
                <div
                  className="section-sheet-head shrink-0 pt-2"
                  onPointerDown={onDragStart}
                  onPointerMove={onDragMove}
                  onPointerUp={onDragEnd}
                  onPointerCancel={onDragEnd}
                >
                  <span
                    className="mx-auto block h-1 w-9 rounded-[var(--r-pill)] bg-line-2"
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between pt-1 pr-2 pl-5">
                    <h2 id={titleId} className="u-eyebrow">
                      Jump to section
                    </h2>
                    <button
                      type="button"
                      onClick={() => closeSheet()}
                      aria-label="Close"
                      className="flex h-11 w-11 items-center justify-center rounded-[var(--r-pill)] text-faint transition-colors duration-[var(--dur-1)] hover:text-ink"
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </div>

                <div ref={listRef} className="section-sheet-list">
                  <ul className="flex flex-col gap-0.5">{MAIN_ITEMS.map(renderRow)}</ul>
                  {/* Same group divider as the desktop rail. */}
                  <div className="flex items-center gap-2 px-3 pt-4 pb-2" aria-hidden="true">
                    <span className="u-eyebrow">Visualization Options</span>
                    <span className="h-px flex-1 bg-line-0" />
                  </div>
                  <ul className="flex flex-col gap-0.5" aria-label="Visualization Options">
                    {VIZ_ITEMS.map(renderRow)}
                  </ul>
                </div>
              </div>
            </>,
            document.body,
          )
        : null}
    </>
  );
}
