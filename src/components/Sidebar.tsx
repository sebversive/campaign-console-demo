import { useEffect, useState } from "react";
import {
  OverviewIcon,
  ChannelsIcon,
  PublicationsIcon,
  ResponseIcon,
  RadarIcon,
  FlowIcon,
  GaugeIcon,
  GridIcon,
  TreemapIcon,
} from "./icons";
import { useReveal } from "../utils/entrance";
import { BuiltByLine, PreparedByName } from "./PreparedBy";

/*
  Fixed left navigation, a dark instrument rail: a vertical gradient face with a
  hairline right border. Every item scrolls to its section and is reflected by the
  scrollspy: the main flight views first, then the five Visualization Options
  showcase cards. Sidebar order matches page order. The rail width is the shared
  --rail-w token, consumed here and by the content offset in Dashboard.
*/

export interface NavItem {
  id: string;
  label: string;
  Icon: (props: { className?: string }) => React.JSX.Element;
  interactive: boolean;
}

/* Exported so the phone section switcher (SectionSwitcher) lists exactly the same
   sections, in the same order, as this rail. */
export const MAIN_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", Icon: OverviewIcon, interactive: true },
  { id: "pipeline", label: "Pipeline", Icon: FlowIcon, interactive: true },
  { id: "channels", label: "Channels", Icon: ChannelsIcon, interactive: true },
  { id: "publications", label: "Publications", Icon: PublicationsIcon, interactive: true },
  { id: "response", label: "Response", Icon: ResponseIcon, interactive: true },
];

export const VIZ_ITEMS: NavItem[] = [
  { id: "viz-radar", label: "Channel Radar", Icon: RadarIcon, interactive: true },
  { id: "viz-gauges", label: "Goal Gauges", Icon: GaugeIcon, interactive: true },
  { id: "viz-heatmap", label: "Engagement Heatmap", Icon: GridIcon, interactive: true },
  { id: "viz-treemap", label: "Spend Treemap", Icon: TreemapIcon, interactive: true },
];

const ALL_ITEMS = [...MAIN_ITEMS, ...VIZ_ITEMS];

/*
  Brand lockup: the client's text wordmark. Set in the display weight with tight
  tracking and a short accent rule beneath, so it reads as a deliberate mark on the
  dark rail without needing artwork.
*/
function BrandLockup() {
  return (
    <div className="app-sidebar-brand px-6 pt-7 pb-6">
      <span
        className="block text-[24px] font-[800] leading-none tracking-[-0.03em] text-hi"
        aria-label="Northline Pro Tools"
      >
        Northline
      </span>
      <span className="mt-2 block h-[2px] w-6 rounded-full bg-accent" aria-hidden="true" />
      <div className="mt-2 text-[10.5px] text-dim">Measurement Console</div>
    </div>
  );
}

export function Sidebar() {
  const [active, setActive] = useState("overview");
  // Second beat of the power-on sequence: nav items stagger in 30ms apart.
  const navRef = useReveal<HTMLElement>("seq", { delay: 60 });

  // Scrollspy: reflect whichever interactive target is currently in view.
  useEffect(() => {
    const ids = ALL_ITEMS.filter((n) => n.interactive).map((n) => n.id);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] },
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  function handleNavigate(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderItem({ id, label, Icon, interactive }: NavItem) {
    const isActive = interactive && active === id;

    if (!interactive) {
      return (
        <span
          key={id}
          aria-disabled="true"
          className="relative flex cursor-default select-none items-center gap-3 rounded-[var(--r-sm)] px-3 py-[10px] text-[13.5px] font-[550] text-dim"
        >
          <Icon className="shrink-0" />
          {label}
        </span>
      );
    }

    return (
      <button
        key={id}
        type="button"
        onClick={() => handleNavigate(id)}
        aria-current={isActive ? "page" : undefined}
        className={`relative flex items-center gap-3 rounded-[var(--r-sm)] px-3 py-[10px] text-[13.5px] font-[550] transition-colors duration-[var(--dur-1)] ${
          isActive
            ? "text-hi"
            : "text-muted hover:bg-[rgba(255,255,255,0.035)] hover:text-ink"
        }`}
        style={
          isActive
            ? {
                background:
                  "linear-gradient(90deg, color-mix(in srgb, var(--accent) 14%, transparent), color-mix(in srgb, var(--accent) 3%, transparent))",
              }
            : undefined
        }
      >
        {/* Active left-edge accent bar with a soft glow. */}
        <span
          className={`absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-[2px] bg-accent shadow-[0_0_12px_var(--accent-glow)] transition-opacity duration-[var(--dur-1)] ${
            isActive ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden="true"
        />
        <Icon className="shrink-0" />
        {label}
      </button>
    );
  }

  return (
    <aside
      className="app-sidebar fixed inset-y-0 left-0 z-30 flex w-[var(--rail-w)] flex-col border-r border-line-0"
      style={{ background: "linear-gradient(180deg, #0D0E11, var(--void))" }}
    >
      <BrandLockup />

      <nav
        ref={navRef}
        data-reveal-group=""
        style={{ "--rs": "30ms", "--ry": "4px", "--rd": "300ms" } as React.CSSProperties}
        className="app-sidebar-nav flex flex-1 flex-col gap-1 overflow-y-auto px-3"
        aria-label="Primary"
      >
        {MAIN_ITEMS.map(renderItem)}

        {/* Section divider: the eyebrow label with a hairline rule running out to
            the right of the text. */}
        <div className="app-sidebar-section flex items-center gap-2 px-3 pt-4 pb-1">
          <span className="u-eyebrow">Visualization Options</span>
          <span className="h-px flex-1 bg-line-0" aria-hidden="true" />
        </div>
        {VIZ_ITEMS.map(renderItem)}
      </nav>

      {/* Agency attribution, pinned to the bottom above a hairline rule. */}
      <div className="app-sidebar-credit border-t border-line-0 px-6 py-6">
        <p className="text-xs text-dim">
          Prepared by
          <br />
          <PreparedByName className="font-semibold text-faint" />
        </p>
        <BuiltByLine className="mt-3 text-[10.5px] text-dim" />
      </div>
    </aside>
  );
}
