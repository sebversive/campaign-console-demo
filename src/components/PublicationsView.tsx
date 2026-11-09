import { useMemo } from "react";
import { motion } from "motion/react";
import { publications, publicationsTotals } from "../data/flight";
import {
  compact,
  money,
  moneyCompact,
  pct,
} from "../utils/format";
import {
  barSeries,
  BASE,
  COLOR,
  PALETTE,
  tipHeading,
  tipRow,
  tipWrap,
  tooltipBox,
  type ECOption,
} from "../utils/chartTheme";
import { EChart } from "./EChart";
import { Caret } from "./icons";
import { StatTile } from "./StatTile";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";

/*
  Publications section. Drills the single Trade Publications line into its per-title
  buy across the category's core foodservice operator titles. The titles sum exactly
  to the Trade Publications totals in the channel table. Slate-blue bars rank titles
  by spend; the most efficient title by CPM is the single red highlight.
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const CHART_HEIGHT = 220;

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

const PUBLICATIONS_ANALYSIS =
  "Trade publications are often reported as a single line, but the renewal decision happens title by title. Breaking the buy across the category's core operator titles shows where reach is concentrated and which titles are carrying the Spices brand-presence load most efficiently. This is the view that informs which placements to renew and where to negotiate harder in the next flight.";

const ranked = [...publications].sort((a, b) => b.spend - a.spend);
const efficientTitle = publications.reduce((m, p) => (p.cpm < m.cpm ? p : m)).title;

function handleExport() {
  const body = ranked.map((p) => [
    p.title,
    p.spend,
    p.impressions,
    p.cpm.toFixed(2),
    (p.spend / publicationsTotals.spend).toFixed(4),
  ]);
  body.push([
    "Total",
    publicationsTotals.spend,
    publicationsTotals.impressions,
    publicationsTotals.blendedCpm.toFixed(2),
    "1.0000",
  ]);
  downloadCsv(
    "spices-publications.csv",
    ["Title", "Spend", "Circulation", "CPM", "Share of print"],
    body,
  );
}

function buildOption(): ECOption {
  const maxSpend = ranked[0].spend;

  const tooltipFormatter = (p: any) => {
    const pub = ranked[p.dataIndex];
    const share = pub.spend / publicationsTotals.spend;
    return tipWrap(
      `${tipHeading(pub.title)}<div style="margin-top:6px;">${
        tipRow(null, "Spend", moneyCompact(pub.spend)) +
        tipRow(null, "Circulation", compact(pub.impressions)) +
        tipRow(null, "CPM", money(pub.cpm)) +
        tipRow(null, "Share of print", pct(share, 0))
      }</div>`,
    );
  };

  // One ranked series, so every bar is the primary steel; the most efficient title
  // by CPM is this view's standout and takes the accent (and its label tag).
  const series = [
    {
      ...barSeries({
        data: ranked.map((p) => ({
          value: p.spend,
          index: 0,
          standout: p.title === efficientTitle,
        })),
        horizontal: true,
      }),
      label: {
        show: true,
        position: "right" as const,
        formatter: (p: any) => {
          const pub = ranked[p.dataIndex];
          const spend = moneyCompact(pub.spend);
          return pub.title === efficientTitle
            ? `{v|${spend}}  {eff|Most efficient}`
            : `{v|${spend}}`;
        },
        rich: {
          v: { color: COLOR.ink, fontSize: 13, fontWeight: 700 },
          eff: { color: PALETTE.accent, fontSize: 12, fontWeight: 500 },
        },
      },
    },
  ];

  return {
    ...BASE,
    grid: { left: 8, right: 156, top: 8, bottom: 8, containLabel: true },
    tooltip: tooltipBox(tooltipFormatter, "item"),
    xAxis: { type: "value", max: maxSpend * 1.05, show: false },
    yAxis: {
      type: "category",
      inverse: true,
      data: ranked.map((p) => p.title),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: COLOR.muted, fontSize: 13, fontWeight: 500 },
    },
    series,
  };
}

function DetailTable() {
  // Column max drives the in-row spend micro-bars; ranked desc, so it is the top.
  const maxSpend = ranked[0].spend;
  return (
    <div className="overflow-x-auto">
      <table className="ledger w-full border-collapse text-sm">
        <thead>
          <tr className="u-eyebrow border-b border-line-1">
            <th className="px-6 text-left">Title</th>
            <th className="pl-4 pr-5 text-right">
              {/* Rule 7: the table is ranked by spend, so the affordance sits here. */}
              <span className="inline-flex flex-row-reverse items-center gap-1">
                <Caret size={8} direction="down" className="opacity-50" />
                Spend
              </span>
            </th>
            <th className="pl-4 pr-5 text-right">Circulation</th>
            <th className="pl-4 pr-5 text-right">CPM</th>
            <th className="pl-4 pr-5 text-right">Share</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((p) => {
            const isEfficient = p.title === efficientTitle;
            const isTop = p.spend === maxSpend;
            const barPct = maxSpend > 0 ? (p.spend / maxSpend) * 100 : 0;
            return (
              <tr key={p.title} className="border-b border-line-0">
                <td className="u-cell-key px-6 text-ink">
                  <span className="inline-flex items-center gap-2">
                    {p.title}
                    {/* Rule 5: the efficiency standout carries a rank chip, not a
                        color-only signal. */}
                    {isEfficient ? (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent">
                        Most efficient
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className="ledger-num u-num relative pl-4 pr-5 text-right text-ink">
                  {moneyCompact(p.spend)}
                  {/* Micro-bar at the cell foot; the number keeps its baseline. */}
                  <span
                    className="pointer-events-none absolute bottom-1.5 left-4 right-5 flex justify-end"
                    aria-hidden="true"
                  >
                    <span
                      className="h-[3px] rounded-full"
                      style={{
                        width: `${barPct}%`,
                        background: isTop
                          ? "var(--accent)"
                          : "color-mix(in srgb, var(--s1) 50%, transparent)",
                      }}
                    />
                  </span>
                </td>
                <td className="ledger-num u-num pl-4 pr-5 text-right text-ink">
                  {compact(p.impressions)}
                </td>
                <td className="ledger-num u-num pl-4 pr-5 text-right text-ink">
                  {money(p.cpm)}
                </td>
                <td className="ledger-num u-num pl-4 pr-5 text-right text-muted">
                  {pct(p.spend / publicationsTotals.spend, 0)}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          {/* Rule 6: a single hairline (border-top) before the totals row. */}
          <tr className="border-t border-line-1 text-ink">
            <td className="px-6">Total</td>
            <td className="u-num pl-4 pr-5 text-right">
              {moneyCompact(publicationsTotals.spend)}
            </td>
            <td className="u-num pl-4 pr-5 text-right">
              {compact(publicationsTotals.impressions)}
            </td>
            <td className="u-num pl-4 pr-5 text-right">
              {money(publicationsTotals.blendedCpm)}
              <span className="ml-1 font-normal text-muted">blended</span>
            </td>
            <td className="u-num pl-4 pr-5 text-right">100%</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function PublicationsView() {
  const option = useMemo(() => buildOption(), []);

  return (
    <section
      id="publications"
      className="scroll-mt-24 space-y-6"
      aria-label="Publications"
    >
      <div>
        <h2 className="u-eyebrow">Publications</h2>
        <p className="u-body mt-1">Trade publications performance by title</p>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={tilesVariant}
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <motion.div variants={tileVariant}>
          <StatTile
            label="Total Print Spend"
            value={moneyCompact(publicationsTotals.spend)}
            context={`across ${publicationsTotals.titles} titles`}
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Titles"
            value={String(publicationsTotals.titles)}
            context="core foodservice publications"
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Blended Print CPM"
            value={money(publicationsTotals.blendedCpm)}
            context="cost per thousand reached"
          />
        </motion.div>
        <motion.div variants={tileVariant}>
          <StatTile
            label="Circulation Reached"
            value={compact(publicationsTotals.impressions)}
            context="total print impressions"
          />
        </motion.div>
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={cardVariant}
        className="card"
      >
        <div className="card-head flex items-start justify-between gap-4 px-6 pt-6 pb-2">
          <div>
            <h3 className="u-card-title">Title Performance</h3>
            <p className="u-body mt-1">
              Spend, circulation, and CPM by publication
            </p>
          </div>
          <ExportButton
            onClick={handleExport}
            label="Export title performance as CSV"
          />
        </div>
        <div className="px-2 pb-2">
          <EChart option={option} height={CHART_HEIGHT} ariaLabel="Trade print spend by title" />
        </div>
        <DetailTable />
        <PrintCaption title="Title Performance" />
      <AnalysisPanel content={PUBLICATIONS_ANALYSIS} />
      </motion.div>
    </section>
  );
}
