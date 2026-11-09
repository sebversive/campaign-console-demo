import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  BASE,
  hiddenLegend,
  radarAxis,
  radarSeries,
  SERIES,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  type ECOption,
} from "../utils/chartTheme";
import { EChart, type EChartInstance } from "./EChart";
import { ChartLegend } from "./ChartLegend";
import { CardHeader } from "./CardHeader";
import { RadarIcon } from "./icons";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { downloadCsv } from "../utils/csv";

/*
  Channel Strength Profile. A radar across five dimensions for the three digital
  response channels, normalized 0 to 100 from the flight data: reach from
  impressions, efficiency from cost per action, engagement from CTR, conversion
  from actions per click, and growth from the trend slope. Paid Search and Social
  over-indexes on efficiency, conversion, and growth; Programmatic anchors reach;
  jobsite-content social leads engagement.
  Showcase mock values, in the calm desaturated data palette with soft translucent
  fills.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const CHART_HEIGHT = 340;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const RADAR_ANALYSIS =
  "A radar profile shows that no single channel wins on every dimension, the mix is the strategy. Programmatic anchors reach, jobsite-content social leads engagement, and paid search and social over-indexes on efficiency, conversion, and growth, the leading signals for where incremental budget compounds fastest.";

const DIMENSIONS = ["Reach", "Efficiency", "Engagement", "Conversion", "Growth"];

type Key = "s1" | "s2" | "s3";
const CHANNELS: { name: string; key: Key; values: number[] }[] = [
  { name: "Programmatic", key: "s1", values: [90, 54, 70, 62, 64] },
  { name: "Paid Social (jobsite content)", key: "s2", values: [72, 60, 84, 58, 60] },
  { name: "Paid Search and Social", key: "s3", values: [42, 94, 72, 88, 90] },
];

function buildOption(): ECOption {
  const tooltipFormatter = (p: any) => {
    const values = (p.value as number[]) ?? [];
    const rows = DIMENSIONS.map((d, i) => tipRow(null, d, String(values[i]))).join("");
    return tipWrap(`${tipHeading(p.name)}<div style="margin-top:6px;">${rows}</div>`);
  };

  // A comparison across three channels, so the series fan out across the palette in
  // order (no single standout); all styling comes from the theme.
  const series = [radarSeries(CHANNELS.map((c) => ({ name: c.name, value: c.values })))];

  return {
    ...BASE,
    tooltip: tooltipBox(tooltipFormatter, "item"),
    // The drawn legend is replaced by custom chips; this hidden model lets those
    // chips toggle the polygons by name.
    legend: hiddenLegend(CHANNELS.map((c) => c.name)),
    radar: radarAxis(DIMENSIONS.map((name) => ({ name, max: 100 }))),
    series,
  };
}

/* Chip colors follow the palette order the radar series draws in (no standout). */
const LEGEND_ITEMS = CHANNELS.map((c, i) => ({
  name: c.name,
  color: SERIES[i % SERIES.length],
}));

function handleExport() {
  downloadCsv(
    "northline-channel-strength.csv",
    ["Channel", ...DIMENSIONS],
    CHANNELS.map((c) => [c.name, ...c.values]),
  );
}

export function ChannelRadar() {
  const option = useMemo(() => buildOption(), []);

  // Custom filter-chip legend, same interaction as the trend chart. Radar polygons
  // are data items of one series, so highlight targets them by name on series 0.
  const [chart, setChart] = useState<EChartInstance | null>(null);
  const [off, setOff] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!chart) return;
    CHANNELS.forEach((c) =>
      chart.dispatchAction({
        type: off.has(c.name) ? "legendUnSelect" : "legendSelect",
        name: c.name,
      }),
    );
  }, [chart, off]);

  const handleToggle = (name: string) =>
    setOff((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  const handleHover = (name: string) =>
    chart?.dispatchAction({ type: "highlight", seriesIndex: 0, name });
  const handleLeave = () => chart?.dispatchAction({ type: "downplay" });

  return (
    <motion.div
      id="viz-radar"
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="scroll-mt-24 card"
    >
      <CardHeader
        title="Channel Strength Profile"
        subtitle="Each channel across five performance dimensions"
        bestFor="comparing channel strengths at a glance"
        Icon={RadarIcon}
        onExport={handleExport}
        exportLabel="Export channel strength profile as CSV"
      />
      <ChartLegend
        items={LEGEND_ITEMS}
        off={off}
        onToggle={handleToggle}
        onHover={handleHover}
        onLeave={handleLeave}
        ariaLabel="Toggle channels"
        className="px-4 pt-1 pb-2"
      />

      <div className="px-2 pb-2">
        <EChart
          option={option}
          height={CHART_HEIGHT}
          ariaLabel="Channel strength radar"
          onInit={setChart}
        />
      </div>
      <PrintCaption title="Channel Strength Profile" />
      <AnalysisPanel content={RADAR_ANALYSIS} />
    </motion.div>
  );
}
