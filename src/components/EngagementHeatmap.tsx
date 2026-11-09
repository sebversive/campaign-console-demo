import { useMemo } from "react";
import { motion } from "motion/react";
import { getWindowData } from "../data/flight";
import { dateShort } from "../utils/format";
import {
  BASE,
  COLOR,
  heatmapSeries,
  heatmapVisualMap,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  type ECOption,
} from "../utils/chartTheme";
import { EChart } from "./EChart";
import { CardHeader } from "./CardHeader";
import { GridIcon } from "./icons";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { downloadCsv } from "../utils/csv";

/*
  Engagement Intensity. A heatmap of channel activity by week, on a single desaturated
  slate-blue sequential scale so deeper slate reads as more engagement. Momentum builds across the flight
  and deepens in the later weeks, the visual signature of a campaign gaining
  traction. Engagement indices are a normalized 0 to 100 showcase measure.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const CHART_HEIGHT = 300;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const HEATMAP_ANALYSIS =
  "A heatmap surfaces momentum that line charts can hide. Engagement intensifies across the flight and deepens in the later weeks, the visual signature of a campaign gaining traction rather than fading.";

// Weekly dates come from the flight series; rows are channels top to bottom.
const WEEK_LABELS = getWindowData("flight").channelSeries[0].points.map((p) =>
  dateShort(p.date),
);
const WEEKS = WEEK_LABELS.length;

const ROWS = [
  { name: "Dealer and Distributor Media", base: 46, peak: 84 },
  { name: "Trade Publications", base: 40, peak: 70 },
  { name: "Programmatic", base: 44, peak: 80 },
  { name: "Paid Search and Social", base: 38, peak: 96 },
];

// Deterministic rising intensity with a touch of texture (no Math.random).
function intensity(rowIdx: number, w: number): number {
  const r = ROWS[rowIdx];
  const t = WEEKS > 1 ? w / (WEEKS - 1) : 0;
  const trend = r.base + (r.peak - r.base) * Math.pow(t, 1.05);
  const texture = 2.5 * Math.sin(w * 1.2 + rowIdx * 1.7);
  return Math.round(Math.max(0, Math.min(100, trend + texture)));
}

function buildOption(): ECOption {
  const cells: [number, number, number][] = [];
  for (let r = 0; r < ROWS.length; r++) {
    for (let w = 0; w < WEEKS; w++) {
      cells.push([w, r, intensity(r, w)]);
    }
  }
  // The single hottest cell is this view's standout, ringed by the theme in accent.
  let maxIndex = 0;
  cells.forEach((c, i) => {
    if (c[2] > cells[maxIndex][2]) maxIndex = i;
  });

  const tooltipFormatter = (p: any) => {
    const [w, r, v] = p.data as [number, number, number];
    return tipWrap(
      `${tipHeading(`${ROWS[r].name} · ${WEEK_LABELS[w]}`)}<div style="margin-top:6px;">${tipRow(
        null,
        "Engagement index",
        String(v),
      )}</div>`,
    );
  };

  const series = [heatmapSeries(cells, maxIndex)];

  return {
    ...BASE,
    tooltip: tooltipBox(tooltipFormatter, "item"),
    grid: { left: 8, right: 12, top: 10, bottom: 36, containLabel: true },
    xAxis: {
      type: "category",
      data: WEEK_LABELS,
      axisLine: { show: false },
      axisTick: { show: false },
      splitArea: { show: false },
      axisLabel: { color: COLOR.axis, fontSize: 10.5, interval: 1 },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: ROWS.map((r) => r.name),
      axisLine: { show: false },
      axisTick: { show: false },
      splitArea: { show: false },
      axisLabel: { color: COLOR.ink, fontSize: 12 },
    },
    visualMap: heatmapVisualMap(35, 100),
    series,
  };
}

function handleExport() {
  downloadCsv(
    "northline-engagement-intensity.csv",
    ["Channel", ...WEEK_LABELS],
    ROWS.map((r, ri) => [
      r.name,
      ...WEEK_LABELS.map((_, w) => intensity(ri, w)),
    ]),
  );
}

export function EngagementHeatmap() {
  const option = useMemo(() => buildOption(), []);

  return (
    <motion.div
      id="viz-heatmap"
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="scroll-mt-24 card"
    >
      <CardHeader
        title="Engagement Intensity"
        subtitle="Channel activity by week across the flight"
        bestFor="spotting patterns and momentum over time"
        Icon={GridIcon}
        onExport={handleExport}
        exportLabel="Export engagement intensity as CSV"
      />
      {/* Below sm the grid keeps a readable minimum width and scrolls inside the
          card, so week labels never collide. */}
      <div className="overflow-x-auto px-2">
        <div className="min-w-[600px] sm:min-w-0">
          <EChart option={option} height={CHART_HEIGHT} ariaLabel="Engagement intensity heatmap" />
        </div>
      </div>
      <div className="px-6 pb-6 pt-2">
        <p className="text-xs text-muted">
          Lighter cells are early weeks; deeper slate marks peak engagement. Momentum
          builds toward the later weeks of the flight.
        </p>
      </div>
      <PrintCaption title="Engagement Intensity" />
      <AnalysisPanel content={HEATMAP_ANALYSIS} />
    </motion.div>
  );
}
