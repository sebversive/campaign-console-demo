import { useMemo } from "react";
import { motion } from "motion/react";
import { responseEvents, responseTotals } from "../data/flight";
import { compact, pct } from "../utils/format";
import {
  BASE,
  donutSeries,
  PALETTE,
  SERIES,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  type ECOption,
} from "../utils/chartTheme";
import { EChart } from "./EChart";
import { useReveal } from "../utils/entrance";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";
import { usePointerGlow } from "../utils/usePointerGlow";

/*
  Qualified Contractor Actions by Type. Promoted to a prominent position right
  under the headline KPIs: this is the view that ties media spend to the specific
  contractor signals the commercial team can act on. The event counts sum exactly to
  the qualified-actions total. Desaturated donut with the lead signal in red.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const DONUT_HEIGHT = 280;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const ACTION_TYPE_ANALYSIS =
  "Response is where media spend becomes a contractor lead. Unpacking qualified contractor actions by type shows the Pro Contractor Launch is generating the specific signals the commercial team can act on: sample and demo requests, dealer-locator clicks, and Northline Pro signups. These are the actions a sales rep can follow, the point where media investment becomes a named contractor opportunity for the priority products.";

// The largest event type (first in the list) is the standout, so the donut and
// this DOM legend both read it as the accent and the rest in palette order. Colors
// are derived from the theme, not declared locally.
const STANDOUT_EVENT = responseEvents[0].name;
const EVENT_COLORS = responseEvents.map((_, i) =>
  i === 0 ? PALETTE.accent : SERIES[(i - 1) % SERIES.length],
);

const totalActions = responseTotals.qualifiedActions;

function buildDonut(): ECOption {
  const tooltipFormatter = (p: any) =>
    tipWrap(
      `${tipHeading(p.name)}<div style="margin-top:6px;">${
        tipRow(null, "Actions", compact(p.value)) +
        tipRow(null, "Share", pct(p.value / totalActions, 0))
      }</div>`,
    );

  const series = [
    donutSeries({
      data: responseEvents.map((e) => ({ name: e.name, value: e.count })),
      standoutName: STANDOUT_EVENT,
      radius: ["55%", "82%"],
    }),
  ];

  return { ...BASE, tooltip: tooltipBox(tooltipFormatter, "item"), series };
}

function handleExport() {
  downloadCsv(
    "northline-qualified-actions-by-type.csv",
    ["Action type", "Qualified actions", "Share of actions"],
    responseEvents.map((e) => [
      e.name,
      e.count,
      (e.count / totalActions).toFixed(4),
    ]),
  );
}

export function ActionTypeBreakdown() {
  const donut = useMemo(() => buildDonut(), []);
  // Center label follows the donut: ~500ms into its sweep, which begins a beat
  // after the card scrolls into view.
  const centerLabelRef = useReveal<HTMLDivElement>("inview", { delay: 980 });
  const glowRef = usePointerGlow<HTMLDivElement>();

  return (
    <motion.div
      ref={glowRef}
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="card card-glow"
    >
      <div className="card-head flex items-start justify-between gap-4 px-6 pt-6 pb-2">
        <div>
          <h3 className="u-card-title">
            Qualified Contractor Actions by Type
          </h3>
          <p className="u-body mt-1">
            The specific contractor signals the launch campaign generated
          </p>
        </div>
        <ExportButton
          onClick={handleExport}
          label="Export qualified actions by type as CSV"
        />
      </div>

      <div className="grid items-center gap-8 px-6 pb-4 lg:grid-cols-[300px_1fr]">
        <div className="relative" style={{ height: DONUT_HEIGHT }}>
          <EChart
            option={donut}
            height={DONUT_HEIGHT}
            ariaLabel="Qualified contractor actions by type"
          />
          {/* Rule 3: the center label fades in partway through the donut sweep.
              It trails the chart entering view by ~500ms into the 800ms clockwise
              sweep (the chart arms a beat after it scrolls in). Calm loads show it
              at once. */}
          <div
            ref={centerLabelRef}
            data-reveal=""
            style={{ "--ry": "0px", "--rd": "400ms" } as React.CSSProperties}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
          >
            <div className="text-[18px] font-bold text-hi tnum">
              {compact(totalActions)}
            </div>
            <div className="u-eyebrow mt-0.5">qualified actions</div>
          </div>
        </div>

        <div>
          {responseEvents.map((e, i) => (
            <div
              key={e.name}
              className="flex items-center gap-3 border-b border-line-0 py-3 last:border-0"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: EVENT_COLORS[i] }}
                aria-hidden="true"
              />
              <span className="flex-1 text-sm text-ink">{e.name}</span>
              <span className="text-sm font-medium text-ink tnum">
                {compact(e.count)}
              </span>
              <span className="w-14 text-right text-xs text-muted tnum">
                {pct(e.count / totalActions, 0)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <PrintCaption title="Qualified Contractor Actions by Type" />
      <AnalysisPanel content={ACTION_TYPE_ANALYSIS} />
    </motion.div>
  );
}
