import { useState } from "react";
import { motion } from "motion/react";
import { channelTotals, type Channel, type WindowData } from "../data/flight";
import { money, moneyCompact, compact, pct, NA } from "../utils/format";
import { Caret } from "./icons";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";

// Fixed analysis copy. Flight-level, independent of the active window.
const CHANNEL_ANALYSIS =
  "Dealer and Distributor Media is the reach and volume foundation for the Pro Contractor Launch, the largest single line and the closest media touch to where contractors actually buy, carrying the heaviest qualified-action volume. Among the channels with a trackable response, Paid Search and Social delivers the lowest cost per qualified contractor action by a wide margin, near $29 against roughly $73 to $91 for the larger channels, on about 8 percent of spend, leaving meaningful room to test increased investment. Trade Publications holds a focused brand-presence role, while Trade Shows, Sponsorship, and trade-creator Influencer work build relationships and hands-on demo activity that this clickstream view does not capture directly.";

const cardVariant = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const, delay: 0.3 },
  },
};

/*
  Neutral category dots. Accent is reserved for the brand, charts, and the active
  nav, so channel dots stay on a restrained luminous-gray ramp that reads cleanly
  on the dark surface and carries no UI accent. The seven steps are derived from
  the single neutral series token (--s6) mixed toward the display and caption text
  tokens, so the ramp stays inside the token scale rather than introducing raw
  grays. These resolve as CSS color-mix in the inline style at render.
*/
const DOT_COLORS: Record<string, string> = {
  "Dealer and Distributor Media": "color-mix(in srgb, var(--s6) 55%, var(--text-0))",
  "Trade Publications": "color-mix(in srgb, var(--s6) 78%, var(--text-0))",
  Programmatic: "var(--s6)",
  "Paid Social (jobsite content)": "color-mix(in srgb, var(--s6) 82%, var(--text-3))",
  "Influencer (trade creators)": "color-mix(in srgb, var(--s6) 58%, var(--text-3))",
  "Paid Search and Social": "color-mix(in srgb, var(--s6) 70%, var(--text-3))",
  "Trade Shows and Sponsorship": "color-mix(in srgb, var(--s6) 38%, var(--text-3))",
};

type SortKey =
  | "name"
  | "spend"
  | "impressions"
  | "cpm"
  | "ctr"
  | "clicks"
  | "qualifiedActions";

type SortDir = "asc" | "desc";

interface Column {
  key: SortKey;
  label: string;
  align: "left" | "right";
}

const COLUMNS: Column[] = [
  { key: "name", label: "Channel", align: "left" },
  { key: "spend", label: "Spend", align: "right" },
  { key: "impressions", label: "Impressions", align: "right" },
  { key: "cpm", label: "CPM", align: "right" },
  { key: "ctr", label: "CTR", align: "right" },
  { key: "clicks", label: "Clicks", align: "right" },
  { key: "qualifiedActions", label: "Qualified Actions", align: "right" },
];

/* Stable sort with nulls always pinned to the bottom regardless of direction. */
function sortChannels(
  channels: Channel[],
  key: SortKey,
  dir: SortDir,
): Channel[] {
  const factor = dir === "asc" ? 1 : -1;
  return [...channels].sort((a, b) => {
    if (key === "name") {
      return a.name.localeCompare(b.name) * factor;
    }
    const av = a[key];
    const bv = b[key];
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return (av - bv) * factor;
  });
}

/*
  Right-aligned numeric cell, 20px right padding, tabular. A live value is marked
  .ledger-num so the shared ledger styling can lift it to the brightest text on
  row hover; a null value renders as honest muted text and is left unmarked.
*/
function Num({
  children,
  muted,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <td
      className={`u-num pl-4 pr-5 text-right ${muted ? "text-muted" : "ledger-num text-ink"}`}
    >
      {children}
    </td>
  );
}

/*
  Spend cell: the money figure over a 3px micro-bar whose width is proportional to
  the largest spend in the column, so the row reads as a small ranked sparkline.
  The bar is steel at half strength; the single largest channel takes the accent.
*/
function SpendCell({
  value,
  spend,
  maxSpend,
  isTop,
}: {
  value: string;
  spend: number;
  maxSpend: number;
  isTop: boolean;
}) {
  const barPct = maxSpend > 0 ? (spend / maxSpend) * 100 : 0;
  return (
    <td className="ledger-num u-num relative pl-4 pr-5 text-right text-ink">
      {value}
      {/* Micro-bar at the cell foot: the number stays on the shared baseline. */}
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
  );
}

export function ChannelTable({ window }: { window: WindowData }) {
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Names read best ascending; metrics lead with the largest value.
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  const totals = channelTotals(window.channels);
  const rows = sortChannels(window.channels, sortKey, sortDir);
  // Column max drives the in-row spend micro-bars; the single largest is the top.
  const maxSpend = Math.max(0, ...window.channels.map((c) => c.spend));

  // Export the channels exactly as currently sorted, with the totals row.
  function handleExport() {
    const header = [
      "Channel",
      "Spend",
      "Impressions",
      "CPM",
      "CTR",
      "Clicks",
      "Qualified actions",
    ];
    const body = rows.map((c) => [
      c.name,
      c.spend,
      c.impressions,
      c.cpm,
      c.ctr,
      c.clicks,
      c.qualifiedActions,
    ]);
    body.push([
      "Total",
      totals.spend,
      totals.impressions,
      totals.avgCpm,
      totals.avgCtr,
      totals.clicks,
      totals.qualifiedActions,
    ]);
    downloadCsv(`northline-channels-${window.key}.csv`, header, body);
  }

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={cardVariant}
      className="overflow-hidden card"
    >
      <div className="flex items-baseline justify-between gap-4 px-6 pt-6 pb-4">
        <h3 className="u-card-title">Channel Performance</h3>
        <div className="flex shrink-0 items-center gap-2">
          <span className="u-caption text-faint">{window.label}</span>
          <ExportButton
            onClick={handleExport}
            label="Export channel performance as CSV"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="ledger w-full border-collapse text-sm">
          <thead>
            <tr className="u-eyebrow border-b border-line-1">
              {COLUMNS.map((col) => {
                const isActive = col.key === sortKey;
                return (
                  <th
                    key={col.key}
                    className={`${
                      col.key === "name" ? "px-6" : "pl-4 pr-5"
                    } ${col.align === "right" ? "text-right" : "text-left"}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 transition-colors hover:text-ink ${
                        col.align === "right" ? "flex-row-reverse" : ""
                      } ${isActive ? "text-ink" : ""}`}
                    >
                      <span>{col.label}</span>
                      {/* Rule 7: sort affordance only on the sorted column. */}
                      {isActive ? (
                        <Caret
                          size={8}
                          direction={sortDir === "asc" ? "up" : "down"}
                          className="opacity-50"
                        />
                      ) : null}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.name} className="border-b border-line-0">
                <td className="px-6">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: DOT_COLORS[c.name] }}
                      aria-hidden="true"
                    />
                    <span className="u-cell-key whitespace-nowrap text-ink">{c.name}</span>
                  </div>
                </td>
                <SpendCell
                  value={moneyCompact(c.spend)}
                  spend={c.spend}
                  maxSpend={maxSpend}
                  isTop={c.spend === maxSpend}
                />
                <Num muted={c.impressions === null}>
                  {c.impressions === null ? NA : compact(c.impressions)}
                </Num>
                <Num muted={c.cpm === null}>
                  {c.cpm === null ? NA : money(c.cpm)}
                </Num>
                <Num muted={c.ctr === null}>
                  {c.ctr === null ? NA : pct(c.ctr)}
                </Num>
                <Num muted={c.clicks === null}>
                  {c.clicks === null ? NA : compact(c.clicks)}
                </Num>
                <Num muted={c.qualifiedActions === null}>
                  {c.qualifiedActions === null ? NA : compact(c.qualifiedActions)}
                </Num>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {/* Rule 6: a single hairline (border-top) before the totals row. */}
            <tr className="border-t border-line-1 text-ink">
              <td className="px-6">Total</td>
              <Num>{moneyCompact(totals.spend)}</Num>
              <Num>{compact(totals.impressions)}</Num>
              <Num>
                {money(totals.avgCpm)}
                <span className="ml-1 font-normal text-muted">avg</span>
              </Num>
              <Num>{pct(totals.avgCtr)}</Num>
              <Num>{compact(totals.clicks)}</Num>
              <Num>{compact(totals.qualifiedActions)}</Num>
            </tr>
          </tfoot>
        </table>
      </div>

      <PrintCaption title="Channel Performance" />
      <AnalysisPanel content={CHANNEL_ANALYSIS} />
    </motion.div>
  );
}
