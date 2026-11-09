import { motion } from "motion/react";
import {
  getWindowData,
  responseBySource,
  responseEvents,
  responseTotals,
} from "../data/flight";
import { money, compact, pct } from "../utils/format";
import { ArrowRight } from "./icons";
import { Meter } from "./Meter";
import { StatTile } from "./StatTile";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";

/*
  Response section. The contractor-conversion view. The qualified-action-type donut
  is promoted up to the Pipeline section, so this section carries the headline
  conversion stats, the digital conversion path, and source attribution: which
  channels actually drove the qualified contractor actions. Counts reconcile with the
  funnel and channel table.
*/

const EASE = [0.22, 1, 0.36, 1] as const;

const tilesVariant = {
  hidden: { opacity: 1 },
  show: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
};
const tileVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};
const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE, delay: 0.15 } },
};

const SOURCE_ANALYSIS =
  "Attribution by source shows the qualified-action volume is not concentrated in one place. Dealer and Distributor Media carries the heaviest load, the closest media touch to where contractors actually buy, while Paid Search and Social converts efficiently on a fraction of the spend. Visibility across channels that usually report independently is what connects media investment to contractor action.";

const totalActions = responseTotals.qualifiedActions;
const flightTotals = getWindowData("flight").totals;

const PATH_STEPS = [
  { label: "Engaged Contractors", value: responseTotals.engagedSessions, conv: null as number | null },
  {
    label: "Content Interactions",
    value: responseTotals.contentInteractions,
    conv: responseTotals.contentInteractions / responseTotals.engagedSessions,
  },
  {
    label: "Qualified Actions",
    value: responseTotals.qualifiedActions,
    conv: responseTotals.qualifiedActions / responseTotals.contentInteractions,
  },
];

function PathStep({
  label,
  value,
  conv,
  showConnector,
}: {
  label: string;
  value: number;
  conv: number | null;
  showConnector: boolean;
}) {
  return (
    <>
      {/* Below the sm breakpoint the path stacks vertically, so the connector
          lays out in a row and its arrow turns to point down. */}
      {showConnector ? (
        <div className="flex shrink-0 flex-row items-center justify-center gap-2 sm:w-16 sm:flex-col sm:gap-0">
          <span className="text-xs font-medium text-good tnum">
            {conv === null ? "" : pct(conv, 1)}
          </span>
          <ArrowRight className="rotate-90 text-faint sm:rotate-0" />
        </div>
      ) : null}
      <div className="panel min-w-0 flex-1 px-4 py-4 text-center">
        <div className="u-eyebrow">{label}</div>
        <div className="mt-2 text-xl font-bold text-hi tnum">
          {compact(value)}
        </div>
      </div>
    </>
  );
}

function exportConversionPath() {
  downloadCsv(
    "northline-conversion-path.csv",
    ["Step", "Contractors", "Step conversion"],
    PATH_STEPS.map((s) => [
      s.label,
      s.value,
      s.conv === null ? null : s.conv.toFixed(4),
    ]),
  );
}

function exportBySource() {
  downloadCsv(
    "northline-actions-by-source.csv",
    ["Source channel", "Qualified actions", "Share of actions"],
    responseBySource.map((s) => [
      s.channel,
      s.actions,
      (s.actions / totalActions).toFixed(4),
    ]),
  );
}

export function ResponseView() {
  const actionRate = responseTotals.qualifiedActions / responseTotals.engagedSessions;

  return (
    <section
      id="response"
      className="scroll-mt-24 space-y-6"
      aria-label="Response"
    >
      <div>
        <h2 className="u-eyebrow">Response</h2>
        <p className="u-body mt-1">
          Contractor conversion behavior from clickable placements
        </p>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={tilesVariant}
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <motion.div variants={tileVariant}>
          <StatTile
            label="Engaged Contractors"
            value={compact(responseTotals.engagedSessions)}
            context="from clickable placements"
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Qualified Contractor Actions"
            value={compact(responseTotals.qualifiedActions)}
            context={`across ${responseEvents.length} action types`}
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Action Rate"
            value={pct(actionRate, 1)}
            context="engaged contractor to qualified"
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Cost per Action"
            value={money(flightTotals.costPerAction)}
            context="across digital response channels"
          />
        </motion.div>
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={cardVariant}
        className="card"
      >
        <div className="card-head flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h3 className="u-card-title">Digital Conversion Path</h3>
            <p className="u-body mt-1">
              Engaged contractors through to a qualified action
            </p>
          </div>
          <ExportButton
            onClick={exportConversionPath}
            label="Export digital conversion path as CSV"
          />
        </div>
        <div className="flex flex-col items-stretch gap-3 px-6 pb-6 sm:flex-row">
          {PATH_STEPS.map((s, i) => (
            <PathStep
              key={s.label}
              label={s.label}
              value={s.value}
              conv={s.conv}
              showConnector={i > 0}
            />
          ))}
        </div>
        <PrintCaption title="Digital Conversion Path" />
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={cardVariant}
        className="card"
      >
        <div className="card-head flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h3 className="u-card-title">
              Qualified Actions by Source Channel
            </h3>
            <p className="u-body mt-1">
              Which channels drove the qualified contractor actions
            </p>
          </div>
          <ExportButton
            onClick={exportBySource}
            label="Export qualified actions by source as CSV"
          />
        </div>
        <div className="space-y-2 px-6 pb-6">
          {responseBySource.map((s, i) => (
            <div key={s.channel} className="flex items-center gap-3">
              <span className="w-32 shrink-0 text-sm text-ink sm:w-52">{s.channel}</span>
              <Meter
                className="flex-1"
                value={s.actions}
                max={totalActions}
                index={i}
              />
              <span className="w-14 text-right text-sm font-medium text-ink tnum">
                {compact(s.actions)}
              </span>
            </div>
          ))}
        </div>
        <PrintCaption title="Qualified Actions by Source Channel" />
      <AnalysisPanel content={SOURCE_ANALYSIS} />
      </motion.div>
    </section>
  );
}
