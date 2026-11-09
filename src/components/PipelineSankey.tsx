import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { funnelStages } from "../data/flight";
import { compact } from "../utils/format";
import {
  BASE,
  COLOR,
  sankeyLabel,
  sankeyNodes,
  sankeySeries,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  type ECOption,
} from "../utils/chartTheme";
import { EChart, type EChartInstance } from "./EChart";
import { AMBIENT, ambientOn } from "../utils/ambient";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";
import { usePointerGlow } from "../utils/usePointerGlow";

/*
  Pipeline Flow. A sankey of the contractor journey from impression to
  sales-qualified contractor opportunity. Ribbon width is the converted volume into each stage, so the
  diagram reads as a healthy narrowing funnel; node labels carry the real stage
  volumes. Nodes are desaturated slate-blue, the final payoff node is the single red highlight.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const CHART_HEIGHT = 320;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const SANKEY_ANALYSIS =
  "A flow view makes the whole contractor journey legible at once, from raw reach to handoff-ready opportunity. The width of each ribbon is volume, and the healthy throughput to the final stage is the metric that ties Northline media spend directly to dealer and rep conversations.";

// Short node names for the diagram; the full stage volumes come from funnelStages.
const NODE_NAMES = [
  "Impressions",
  "Engaged",
  "Interactions",
  "Qualified",
  "Opportunities",
];
const VOLUME: Record<string, number> = Object.fromEntries(
  NODE_NAMES.map((name, i) => [name, funnelStages[i].value]),
);

function buildOption(): ECOption {
  // Link value is the volume flowing into the next stage (its stage total).
  const links = NODE_NAMES.slice(0, -1).map((source, i) => ({
    source,
    target: NODE_NAMES[i + 1],
    value: funnelStages[i + 1].value,
  }));

  const tooltipFormatter = (p: any) => {
    if (p.dataType === "edge") {
      return tipWrap(
        `${tipHeading(`${p.data.source} to ${p.data.target}`)}<div style="margin-top:6px;">${tipRow(
          null,
          "Volume",
          compact(p.data.value),
        )}</div>`,
      );
    }
    return tipWrap(
      `${tipHeading(p.name)}<div style="margin-top:6px;">${tipRow(
        null,
        "Stage volume",
        compact(VOLUME[p.name] ?? p.value),
      )}</div>`,
    );
  };

  // The final node (Opportunities) is the standout in --accent; earlier stages take
  // palette order and the gradient links fade one stage color into the next.
  const label = sankeyLabel(
    (p: any) => `{nm|${p.name}}\n{v|${compact(VOLUME[p.name] ?? 0)}}`,
    {
      nm: { color: COLOR.muted, fontSize: 11.5, lineHeight: 16 },
      v: { color: COLOR.ink, fontSize: 11.5, fontWeight: 700, lineHeight: 16 },
    },
  );

  const series = [
    sankeySeries({ nodes: NODE_NAMES, links, accentNode: "Opportunities", label }),
  ];

  return {
    ...BASE,
    tooltip: tooltipBox(tooltipFormatter, "item"),
    series,
  };
}

function handleExport() {
  downloadCsv(
    "northline-pipeline-funnel.csv",
    ["Stage", "Detail", "Volume"],
    funnelStages.map((s) => [s.label, s.sub, s.value]),
  );
}

export function PipelineSankey() {
  const option = useMemo(() => buildOption(), []);
  const glowRef = usePointerGlow<HTMLDivElement>();

  // Ambient glow: the accent final node's shadowBlur eases between from and to. A
  // low-frequency toggle (once per half-period) hands ECharts the two endpoints and
  // lets its update animation ease between them; no per-frame work.
  const [chart, setChart] = useState<EChartInstance | null>(null);
  useEffect(() => {
    if (!chart || !ambientOn()) return;
    const { period, from, to } = AMBIENT.sankeyGlow;
    const half = (period * 1000) / 2;
    let hi = false;
    const step = () => {
      hi = !hi;
      chart.setOption(
        {
          animationDurationUpdate: half,
          animationEasingUpdate: "sinusoidalInOut",
          series: [{ data: sankeyNodes(NODE_NAMES, "Opportunities", hi ? to : from) }],
        },
        { notMerge: false, lazyUpdate: true, silent: true },
      );
    };
    step();
    const id = window.setInterval(step, half);
    return () => window.clearInterval(id);
  }, [chart]);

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
          <h3 className="u-card-title">Pipeline Flow</h3>
          <p className="u-body mt-1">
            How contractor impressions convert into qualified opportunities
          </p>
        </div>
        <ExportButton
          onClick={handleExport}
          label="Export pipeline funnel as CSV"
        />
      </div>
      {/* Below sm the diagram keeps a readable minimum width and scrolls inside
          the card rather than crushing its stage labels together. */}
      <div className="overflow-x-auto px-2 pb-2">
        <div className="min-w-[600px] sm:min-w-0">
          <EChart
            option={option}
            height={CHART_HEIGHT}
            ariaLabel="Pipeline flow sankey"
            onInit={setChart}
          />
        </div>
      </div>
      <PrintCaption title="Pipeline Flow" />
      <AnalysisPanel content={SANKEY_ANALYSIS} />
    </motion.div>
  );
}
