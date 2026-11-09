import { useMemo } from "react";
import { motion } from "motion/react";
import type { GaugeSeriesOption } from "echarts/charts";
import { budget, dealerAccounts, contractorConsideration } from "../data/flight";
import { compact, moneyCompact, pct } from "../utils/format";
import {
  BASE,
  COLOR,
  hGradient,
  PALETTE,
  type ECOption,
} from "../utils/chartTheme";
import { EChart } from "./EChart";
import { CardHeader } from "./CardHeader";
import { GaugeIcon } from "./icons";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { downloadCsv } from "../utils/csv";

/*
  Goal Attainment. A row of gauges with sweeping desaturated slate-to-teal arcs, an
  at-a-glance read on progress toward the campaign's RFP targets. Favorable: budget
  delivered with room in hand, new dealer accounts and contractor consideration
  both tracking toward goal. One gauge carries a red tick at the goal line.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const GAUGE_HEIGHT = 190;

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const GOAL_ANALYSIS =
  "Gauges translate progress into an instant read: green-light movement toward the campaign's flight goals, new dealer accounts and contractor consideration both tracking up, with budget still in hand.";

const GAUGES = [
  {
    label: "Budget Delivered",
    percent: Math.round(budget.deliveredPct * 100),
    context: `${moneyCompact(budget.spent)} of ${moneyCompact(budget.total)}`,
    accent: false,
  },
  {
    label: "New Dealer Accounts",
    percent: Math.round((dealerAccounts.current / dealerAccounts.target) * 100),
    context: `${compact(dealerAccounts.current)} of ${compact(dealerAccounts.target)} accounts`,
    accent: true,
  },
  {
    label: "Contractor Consideration",
    percent: Math.round(
      (contractorConsideration.current / contractorConsideration.target) * 100,
    ),
    context: `${pct(contractorConsideration.current, 1)} of ${pct(
      contractorConsideration.target,
      0,
    )} goal`,
    accent: false,
  },
];

function gaugeOption(percent: number, accentTick: boolean): ECOption {
  const series: GaugeSeriesOption[] = [
    {
      type: "gauge",
      startAngle: 210,
      endAngle: -30,
      min: 0,
      max: 100,
      radius: "100%",
      center: ["50%", "60%"],
      progress: {
        show: true,
        width: 13,
        roundCap: true,
        itemStyle: { color: hGradient("s1", "s2") },
      },
      axisLine: {
        lineStyle: {
          width: 13,
          color: accentTick
            ? [
                [0.985, COLOR.grid],
                [1, PALETTE.accent],
              ]
            : [[1, COLOR.grid]],
        },
      },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      pointer: { show: false },
      anchor: { show: false },
      title: { show: false },
      detail: {
        valueAnimation: true,
        formatter: "{value}%",
        fontSize: 34,
        fontWeight: 800,
        color: COLOR.hi,
        offsetCenter: [0, "8%"],
      },
      data: [{ value: percent }],
    },
  ];

  return { ...BASE, series };
}

function handleExport() {
  downloadCsv(
    "northline-goal-attainment.csv",
    ["Goal", "Attainment percent", "Detail"],
    GAUGES.map((g) => [g.label, g.percent, g.context]),
  );
}

export function GoalGauges() {
  const options = useMemo(
    () => GAUGES.map((g) => gaugeOption(g.percent, g.accent)),
    [],
  );

  return (
    <motion.div
      id="viz-gauges"
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="scroll-mt-24 card"
    >
      <CardHeader
        title="Goal Attainment"
        subtitle="Progress against the campaign's RFP targets"
        bestFor="progress against a target at a glance"
        Icon={GaugeIcon}
        onExport={handleExport}
        exportLabel="Export goal attainment as CSV"
      />
      <div className="gauge-grid grid grid-cols-3 gap-4 px-6 pb-4">
        {GAUGES.map((g, i) => (
          <div key={g.label} className="flex flex-col items-center">
            <EChart option={options[i]} height={GAUGE_HEIGHT} ariaLabel={g.label} />
            <div className="-mt-3 text-center">
              <div className="text-sm font-medium text-ink">{g.label}</div>
              <div className="mt-0.5 text-xs text-muted tnum">{g.context}</div>
            </div>
          </div>
        ))}
      </div>
      <PrintCaption title="Goal Attainment" />
      <AnalysisPanel content={GOAL_ANALYSIS} />
    </motion.div>
  );
}
