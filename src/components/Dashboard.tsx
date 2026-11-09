import { useCallback, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { SectionSwitcher } from "./SectionSwitcher";
import { KpiStrip } from "./KpiStrip";
import { ActionTypeBreakdown } from "./ActionTypeBreakdown";
import { PipelineSankey } from "./PipelineSankey";
import { TrendChart } from "./TrendChart";
import { ChannelTable } from "./ChannelTable";
import { PublicationsView } from "./PublicationsView";
import { ResponseView } from "./ResponseView";
import { ChannelRadar } from "./ChannelRadar";
import { GoalGauges } from "./GoalGauges";
import { EngagementHeatmap } from "./EngagementHeatmap";
import { SpendTreemap } from "./SpendTreemap";
import { PrintDateProvider, PrintHeader, PrintFooter } from "./PrintFrame";
import { useReveal } from "../utils/entrance";
import { useRefocusRipple } from "../utils/useRefocusRipple";
import { BuiltByLine, PreparedByName } from "./PreparedBy";
import { defaultWindow, getWindowData, type WindowKey } from "../data/flight";

/* Attach two stable refs to one element (a reveal ref and a refocus-ripple ref).
   Stable because both inputs are stable ref objects, so it never re-attaches. */
function useMergedRef<T>(
  a: React.RefObject<T | null>,
  b: React.RefObject<T | null>,
) {
  return useCallback(
    (el: T | null) => {
      // The inputs are useRef objects (mutable at runtime); the cast steps past the
      // readonly RefObject type.
      (a as { current: T | null }).current = el;
      (b as { current: T | null }).current = el;
    },
    [a, b],
  );
}

/*
  Single React island for the entire dashboard, mounted once in index.astro with
  client:load. It owns the active reporting window: the top-bar date-range
  dropdown sets it, and the KPI strip, trend chart, and channel table all read
  from it. The Pipeline, Publications, and Response surfaces are window-independent.

  Section order leads with the headline KPIs, then the two priority surfaces (the
  qualified-action-type breakdown and the pipeline flow), then the channel detail,
  publications, response, and the visualization showcase. Each top-level block
  drives its own entrance (a small 8px rise, ease-out) with a staggered delay.
*/

const chartVariant = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const, delay: 0.2 },
  },
};

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="u-eyebrow">{title}</h2>
  );
}

export default function Dashboard() {
  const [windowKey, setWindowKey] = useState<WindowKey>(defaultWindow);
  const data = getWindowData(windowKey);

  // Entrance sequence. The overview header and its blurb complete the above-fold
  // power-on; every section below the fold reveals as a group when scrolled to.
  const overviewHeaderRef = useReveal<HTMLDivElement>("seq", { delay: 180 });
  // Last above-fold beat; 640 + 500ms duration lands the sequence at 1140ms, under
  // the 1200ms budget.
  const overviewParaRef = useReveal<HTMLParagraphElement>("seq", { delay: 640 });
  const pipelineRef = useReveal<HTMLElement>("inview");
  const channelsRef = useReveal<HTMLElement>("inview");
  const publicationsRef = useReveal<HTMLDivElement>("inview");
  const responseRef = useReveal<HTMLDivElement>("inview");
  const vizRef = useReveal<HTMLElement>("inview");
  const smallRise = { "--ry": "8px" } as React.CSSProperties;

  // Refocus ripple: on a window switch each section dips briefly, staggered by
  // group so the update reads as a wave down the console. KPI(0), pipeline(1),
  // channels(2), then the lower tables(3). The data underneath morphs in place
  // (KPI counts, meters re-fill, the trend chart merges); this only choreographs
  // attention. Sections that also carry a reveal ref merge the two.
  const kpiRipple = useRefocusRipple<HTMLDivElement>(windowKey, 0);
  const pipelineRipple = useRefocusRipple<HTMLElement>(windowKey, 1);
  const channelsRipple = useRefocusRipple<HTMLElement>(windowKey, 2);
  const pubRipple = useRefocusRipple<HTMLDivElement>(windowKey, 3);
  const respRipple = useRefocusRipple<HTMLDivElement>(windowKey, 3);
  const pipelineMerged = useMergedRef(pipelineRef, pipelineRipple);
  const channelsMerged = useMergedRef(channelsRef, channelsRipple);
  const pubMerged = useMergedRef(publicationsRef, pubRipple);
  const respMerged = useMergedRef(responseRef, respRipple);

  return (
    // MotionConfig makes every framer-motion animation on the page respect the
    // user's reduced-motion preference (transform animations are stilled, opacity
    // fades kept), matching the CSS reduced-motion block in global.css.
    //
    // No opaque background on the shell: the body's layered composition (base,
    // radial washes, and the fixed grain layer at z-index 0) shows through the
    // gaps between cards. The content column is raised to z-index 1 above the
    // grain, atmosphere in the gutters, crisp surfaces on top.
    <MotionConfig reducedMotion="user">
      <PrintDateProvider>
      <div className="min-h-screen">
      <Sidebar />

      {/* Main content column, offset by the fixed sidebar. The app-main hook lets
          the mobile breakpoint drop that offset; it carries no desktop styles. */}
      <div className="app-main relative z-[1] pl-[var(--rail-w)]">
        {/* Print-only masthead (page one) and the on-screen top bar. */}
        <PrintHeader />
        <TopBar window={windowKey} onWindowChange={setWindowKey} />
        {/* Phone-only (under 640px) sticky section switcher and bottom sheet. */}
        <SectionSwitcher />

        <main className="app-content mx-auto max-w-[1280px] space-y-12 px-8 py-8">
          {/* 1. Headline KPIs. */}
          <section
            id="overview"
            className="scroll-mt-24 space-y-6"
            aria-label="Overview"
          >
            <div ref={overviewHeaderRef} data-reveal="" style={smallRise}>
              <SectionHeader title="Overview" />
            </div>
            <div ref={kpiRipple}>
              <KpiStrip window={data} />
            </div>
            <p
              ref={overviewParaRef}
              data-reveal=""
              style={smallRise}
              className="u-body max-w-3xl"
            >
              Target audience: independent contractors and small trade firms, 1
              to 25 employees, in electrical, plumbing, and HVAC. Priority
              products: Northline 20V Impact Driver Kit, ProSeries Cable
              Stripper, ThermaSeal Pipe Press, and the Northline Jobsite Radio.
            </p>
          </section>

          {/* 2 and 3. Priority surfaces: the contractor-action breakdown and the
              pipeline flow sit directly under the KPIs as the visual centerpiece.
              Both are flight-level and ignore the date-range window. */}
          <section
            ref={pipelineMerged}
            data-reveal=""
            id="pipeline"
            className="scroll-mt-24 space-y-6"
            aria-label="Pipeline"
          >
            <SectionHeader title="Pipeline" />
            <ActionTypeBreakdown />
            <PipelineSankey />
          </section>

          {/* 4. Channel detail: the response-channel trend and the full table. */}
          <section
            ref={channelsMerged}
            data-reveal=""
            id="channels"
            className="scroll-mt-24 space-y-6"
            aria-label="Channels"
          >
            <SectionHeader title="Channels" />
            <div className="space-y-6">
              <motion.div initial="hidden" animate="show" variants={chartVariant}>
                <TrendChart window={data} />
              </motion.div>
              <ChannelTable window={data} />
            </div>
          </section>

          {/* Flight-level drilldowns. They ignore the active date-range window. Each
              is wrapped so the whole section reveals as one group on scroll. */}
          <div ref={pubMerged} data-reveal="">
            <PublicationsView />
          </div>
          <div ref={respMerged} data-reveal="">
            <ResponseView />
          </div>

          {/* Showcase section: a sample library of additional ECharts chart types
              so a stakeholder can see the range and pick favorites. */}
          <section
            ref={vizRef}
            data-reveal=""
            id="visualizations"
            className="scroll-mt-24 space-y-6"
            aria-label="Visualization Options"
          >
            <SectionHeader title="Visualization Options" />
            <ChannelRadar />
            <GoalGauges />
            <EngagementHeatmap />
            <SpendTreemap />
          </section>

          {/* Page footer: white-label attribution. Print uses the running
              print footer instead, so this is screen only. */}
          <footer className="no-print border-t border-line-0 pt-6 pb-2 text-xs text-dim">
            <p>
              Prepared by <PreparedByName className="font-semibold text-faint" />
              <span className="mx-1.5" aria-hidden="true">&middot;</span>
              Sample data, for demonstration
            </p>
            <BuiltByLine className="mt-1.5 text-[11px]" />
          </footer>
        </main>
      </div>
      <PrintFooter />
      </div>
      </PrintDateProvider>
    </MotionConfig>
  );
}
