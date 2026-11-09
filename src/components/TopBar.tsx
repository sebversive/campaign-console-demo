import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DownloadIcon } from "./icons";
import { windowOrder, windows, type WindowKey } from "../data/flight";
import { asOf } from "../utils/format";
import { useReveal } from "../utils/entrance";
import { AMBIENT_ENABLED } from "../utils/ambient";

/*
  Shared segmented-glass control styling for the date-range and export buttons: a
  surface-2 pill with a hairline border that strengthens and brightens on hover
  and presses in slightly on click.
*/
const CONTROL_BTN =
  "no-print inline-flex items-center gap-2 rounded-[var(--r-pill)] border border-line-1 bg-surface-2 px-4 py-2 text-[13px] font-[550] text-muted transition-[color,border-color,transform] duration-[var(--dur-1)] hover:border-line-2 hover:text-ink active:scale-[0.98]";

interface WindowControlProps {
  value: WindowKey;
  onChange: (key: WindowKey) => void;
}

/* Short segment labels for the compact control; the full label lives in the
   cross-fading subtitle. */
const WINDOW_SHORT: Record<WindowKey, string> = {
  flight: "Full flight",
  "30d": "30 days",
  "7d": "7 days",
};

/*
  Reporting-window control as a segmented instrument switch. An absolutely
  positioned thumb slides between the three equal segments over 200ms ease-out
  (transform only, no layout work), and the active segment's label brightens. Not a
  native control, so the thumb and type match the shell.
*/
function WindowSegmented({ value, onChange }: WindowControlProps) {
  const idx = windowOrder.indexOf(value);

  return (
    <div
      role="tablist"
      aria-label="Reporting window"
      className="no-print relative grid grid-cols-3 rounded-[var(--r-pill)] border border-line-1 bg-surface-2 p-1"
    >
      {/* Sliding active thumb. Width is one of three equal segments; it translates
          by its own width per index. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1 left-1 rounded-[var(--r-pill)] bg-surface-3 shadow-2 transition-transform duration-[200ms] ease-[var(--ease-out)]"
        style={{
          width: "calc((100% - 0.5rem) / 3)",
          transform: `translateX(calc(${idx} * 100%))`,
        }}
      />
      {windowOrder.map((key) => {
        const active = key === value;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`relative z-10 whitespace-nowrap rounded-[var(--r-pill)] px-3 py-1.5 text-[13px] font-[550] transition-colors duration-[var(--dur-1)] ${
              active ? "text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {WINDOW_SHORT[key]}
          </button>
        );
      })}
    </div>
  );
}

function LastUpdated() {
  // Rendered after mount so the server-rendered HTML and the first client render
  // match (avoids a hydration warning from a build-time vs. runtime timestamp).
  const [stamp, setStamp] = useState<string | null>(null);

  useEffect(() => {
    setStamp(asOf(new Date()));
  }, []);

  // Render nothing until the client supplies the timestamp, so the server HTML and
  // first client render agree and no placeholder glyph is shown.
  if (!stamp) return null;

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11.5px] text-dim">
      {/* Rule 6: the sole live indicator, a barely-there breathing dot. Held
          static when ambient motion is switched off. */}
      <span
        className={`live-dot ${AMBIENT_ENABLED ? "" : "is-static"}`}
        aria-hidden="true"
      />
      Last updated <span className="text-faint tnum">{stamp}</span>
    </span>
  );
}

/*
  Global export. Prints the whole page to PDF via the browser print dialog; the
  @media print rules in global.css strip the chrome so the output is presentable.
  Styled as a quiet segmented pill matching the date control, not a loud CTA.
  globalThis is used because the surrounding component takes a prop named "window".
*/
function ExportControl() {
  return (
    <button type="button" onClick={() => globalThis.print()} className={CONTROL_BTN}>
      <DownloadIcon />
      <span>Export</span>
    </button>
  );
}

interface TopBarProps {
  window: WindowKey;
  onWindowChange: (key: WindowKey) => void;
}

export function TopBar({ window, onWindowChange }: TopBarProps) {
  // The reveal ref doubles as the scroll-listener ref; the top bar is the first
  // element in the power-on sequence (delay 0).
  const headerRef = useReveal<HTMLElement>("seq", { delay: 0 });

  // Raise the strip past 8px of scroll: a passive listener toggles a single class
  // directly on the node, no state and no re-render. globalThis, because the
  // component prop is literally named "window".
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const onScroll = () => el.classList.toggle("is-scrolled", globalThis.scrollY > 8);
    onScroll();
    globalThis.addEventListener("scroll", onScroll, { passive: true });
    return () => globalThis.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      ref={headerRef}
      data-reveal=""
      style={{ "--ry": "-6px", "--rd": "350ms" } as React.CSSProperties}
      className="topbar-glass sticky top-0 z-20"
    >
      <div className="topbar-inner flex items-center justify-between gap-6 px-8 py-4">
        <div className="flex items-center gap-4">
          {/* Client text wordmark, echoing the sidebar lockup, set off from the
              campaign title by a hairline divider. */}
          <span
            className="inline-flex shrink-0 items-center self-stretch border-r border-line-1 pr-4 text-[19px] font-[800] leading-none tracking-[-0.03em] text-hi"
            aria-label="Northline Pro Tools"
          >
            Northline
          </span>
          <div>
            <h1 className="whitespace-nowrap text-[17px] font-bold tracking-[-0.01em] text-hi">
              Pro Contractor Launch
            </h1>
            <p className="mt-1 flex flex-wrap items-center lg:flex-nowrap lg:whitespace-nowrap text-[12.5px] text-faint">
              US Trade and Contractor
              <span className="mx-1.5 text-dim" aria-hidden="true">
                &middot;
              </span>
              {/* The active window label cross-fades on switch. */}
              <span className="relative inline-flex">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={window}
                    initial={{ opacity: 0, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="whitespace-nowrap text-muted"
                  >
                    {windows[window].label}
                  </motion.span>
                </AnimatePresence>
              </span>
            </p>
          </div>
        </div>

        <div className="topbar-controls flex items-center gap-[10px]">
          <WindowSegmented value={window} onChange={onWindowChange} />
          <ExportControl />
          <div className="topbar-meta hidden items-center gap-4 lg:flex">
            <LastUpdated />
            {/* The breathing "live" dot lives only on the last-updated stamp
                (rule 6), so this pill is text and border only. */}
            <span className="lg:shrink-0 lg:whitespace-nowrap rounded-full border border-[color-mix(in_srgb,var(--warn)_40%,transparent)] bg-warn-soft px-3 py-1 text-[11.5px] font-semibold text-[#F5C36B]">
              Sample data, for demonstration
            </span>
          </div>
          {/* PLACEHOLDER initials chip standing in for the signed-in user. */}
          <span
            className="no-print flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-line-1 text-[11px] font-[650] text-muted"
            style={{
              background: "conic-gradient(from 220deg, #2A2F37, var(--surface-1))",
            }}
            aria-hidden="true"
          >
            NL
          </span>
        </div>
      </div>
    </header>
  );
}
