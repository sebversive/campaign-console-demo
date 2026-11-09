import { useMemo } from "react";
import { motion } from "motion/react";
import { getWindowData } from "../data/flight";
import { moneyCompact, pct } from "../utils/format";
import {
  BASE,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  treemapSeries,
  type ECOption,
} from "../utils/chartTheme";
import { EChart } from "./EChart";
import { CardHeader } from "./CardHeader";
import { TreemapIcon } from "./icons";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { downloadCsv } from "../utils/csv";

/*
  Spend Composition. A treemap of channels sized by spend, in a steel tint ramp
  derived from the s1 token. The largest block carries the single red accent
  border as the standout. It reframes the spend table as a picture of where the
  budget is concentrated and where there is room to scale the efficient performers.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const CHART_HEIGHT = 320;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const TREEMAP_ANALYSIS =
  "A treemap makes budget allocation immediately legible, every block sized by investment. It reframes the spend table as a picture of where the money is concentrated and where there is room to scale the efficient performers.";

const channels = getWindowData("flight").channels;
const totalSpend = channels.reduce((sum, c) => sum + c.spend, 0);
const rankedNames = [...channels]
  .sort((a, b) => b.spend - a.spend)
  .map((c) => c.name);
// The dominant block is this view's standout: the theme paints it --accent and
// tints the rest along the steel magnitude ramp by rank.
const largestName = rankedNames[0];

function buildOption(): ECOption {
  const tooltipFormatter = (p: any) => {
    const share = totalSpend ? p.value / totalSpend : 0;
    return tipWrap(
      `${tipHeading(p.name)}<div style="margin-top:6px;">${
        tipRow(null, "Spend", moneyCompact(p.value)) +
        tipRow(null, "Share of total", pct(share, 0))
      }</div>`,
    );
  };

  const formatter = (p: any) => {
    const share = totalSpend ? p.value / totalSpend : 0;
    return `{n|${p.name}}\n{v|${moneyCompact(p.value)}}  {s|${pct(share, 0)}}`;
  };

  const series = [
    treemapSeries({
      data: channels.map((c) => ({ name: c.name, value: c.spend })),
      largestName,
      formatter,
    }),
  ];

  return { ...BASE, tooltip: tooltipBox(tooltipFormatter, "item"), series };
}

function handleExport() {
  const ranked = [...channels].sort((a, b) => b.spend - a.spend);
  downloadCsv(
    "northline-spend-composition.csv",
    ["Channel", "Spend", "Share of total"],
    ranked.map((c) => [
      c.name,
      c.spend,
      totalSpend ? (c.spend / totalSpend).toFixed(4) : "0",
    ]),
  );
}

export function SpendTreemap() {
  const option = useMemo(() => buildOption(), []);

  return (
    <motion.div
      id="viz-treemap"
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="scroll-mt-24 card"
    >
      <CardHeader
        title="Spend Composition"
        subtitle="Where the budget is working"
        bestFor="showing proportion and hierarchy of spend"
        Icon={TreemapIcon}
        onExport={handleExport}
        exportLabel="Export spend composition as CSV"
      />
      <div className="px-2 pb-2">
        <EChart option={option} height={CHART_HEIGHT} ariaLabel="Spend composition treemap" />
      </div>
      <PrintCaption title="Spend Composition" />
      <AnalysisPanel content={TREEMAP_ANALYSIS} />
    </motion.div>
  );
}
