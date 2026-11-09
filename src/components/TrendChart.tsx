import { useEffect, useMemo, useRef, useState } from "react";
import type { LineSeriesOption, LinesSeriesOption } from "echarts/charts";
import type { ChannelSeries, WindowData } from "../data/flight";
import { compact, moneyCompact, dateShort } from "../utils/format";
import {
  BASE,
  baseGrid,
  categoryAxis,
  cometLayer,
  hiddenLegend,
  lineSeries,
  areaLayer,
  PALETTE,
  SERIES,
  tipHeading,
  tipDotRow,
  tipRow,
  tipWrap,
  tooltipBox,
  valueAxis,
  SURFACE,
  type ECOption,
} from "../utils/chartTheme";
import { EChart, type EChartInstance } from "./EChart";
import { ChartLegend } from "./ChartLegend";
import { usePointerGlow } from "../utils/usePointerGlow";
import { ambientOn } from "../utils/ambient";
import { AnalysisPanel } from "./AnalysisPanel";
import { PrintCaption } from "./PrintFrame";
import { ExportButton } from "./ExportButton";
import { downloadCsv } from "../utils/csv";

// Fixed analysis copy. Flight-level, independent of the active window.
const TREND_ANALYSIS =
  "All three digital response channels are compounding, not just holding. Programmatic carries the volume, Paid Social with jobsite content is scaling steadily, and Paid Search and Social is the standout, growing fastest while converting at a fraction of the cost of the larger channels. The shape of these curves is the real story: contractor engagement and qualified actions are accelerating as the flight matures, which means the back half of the campaign is working harder per dollar than the front half. The clearest opportunity is to lean further into paid search and social, alongside the jobsite-content placements, while that efficiency holds.";

/*
  Performance trend, rendered with ECharts. Three response channels plotted as
  smooth lines in the calm desaturated data palette with a soft gradient under the
  primary line and a soft glow for depth. The standout channel carries a single red
  endpoint marker. A Lines/Stacked toggle switches to a stacked area
  view that shows the channel mix adding up to a rising total. The metric toggle
  switches Spend / Impressions / Qualified Actions; all trend upward.
*/

type MetricKey = "spend" | "impressions" | "qualifiedActions";
type ViewMode = "lines" | "stacked";

interface Metric {
  key: MetricKey;
  label: string;
  format: (v: number) => string;
}

const METRICS: Metric[] = [
  { key: "spend", label: "Spend", format: moneyCompact },
  { key: "impressions", label: "Impressions", format: compact },
  { key: "qualifiedActions", label: "Qualified Actions", format: compact },
];

const CHART_HEIGHT = 280;

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { key: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-line-1 bg-surface-2 p-1">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={active}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${
              active
                ? "bg-line-1 text-ink"
                : "text-muted hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// The chart language colors the standout channel (the fastest-growing one) in the
// accent and every other channel in palette order. The legend swatches must read
// from the same rule, so this is the single place that resolves a channel color.
function isStandout(c: ChannelSeries): boolean {
  return c.colorKey === "s3";
}
function channelColor(c: ChannelSeries, i: number): string {
  return isStandout(c) ? PALETTE.accent : SERIES[i % SERIES.length];
}


function buildOption(
  channels: ChannelSeries[],
  metric: Metric,
  view: ViewMode,
  ambient: boolean,
): ECOption {
  const dates = channels[0]?.points.map((p) => p.date) ?? [];
  const lastIdx = dates.length - 1;
  const standoutName = channels.find(isStandout)?.name;

  const yFormatter = (v: number) =>
    metric.key === "spend" ? moneyCompact(v) : compact(v);

  const tooltipFormatter = (params: any) => {
    const arr = Array.isArray(params) ? params : [params];
    if (arr.length === 0) return "";
    const head = tipHeading(dateShort(String(arr[0].axisValue)));

    // Each channel has a stroke series and, in the lines view, an area-only twin
    // (the delayed fill). Dedupe by name in series order so we keep the stroke's
    // color, then sort the surviving rows descending by value (rule 4).
    const seen = new Set<string>();
    const items: any[] = [];
    arr.forEach((p: any) => {
      if (seen.has(p.seriesName)) return;
      seen.add(p.seriesName);
      items.push(p);
    });
    items.sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));

    let rows = "";
    let total = 0;
    items.forEach((p: any) => {
      rows += tipDotRow(
        p.color,
        p.seriesName,
        metric.format(p.value),
        p.seriesName === standoutName,
      );
      total += Number(p.value) || 0;
    });
    if (view === "stacked") rows += tipRow(null, "Total", metric.format(total));
    return tipWrap(`${head}<div style="margin-top:6px;">${rows}</div>`);
  };

  // All color comes from lineSeries; the only local touch is the standout's
  // endpoint annotation (the fastest-growing channel), which is this view's
  // designated standout and therefore carries the accent.
  //
  // Rule 2: in the lines view the stroke draws with no fill, and a delayed
  // area-only twin brings the gradient in after the stroke lands. The stacked
  // view keeps its fill unified with the stroke, since a twin would double the
  // stacked band; there the area draws with the line as before.
  const stacked = view === "stacked";
  const strokes: LineSeriesOption[] = [];
  const areas: LineSeriesOption[] = [];

  channels.forEach((c, i) => {
    const values = c.points.map((p) => p[metric.key]);
    const standout = isStandout(c);
    let stroke = lineSeries({
      name: c.name,
      data: values,
      index: i,
      standout,
      area: stacked,
      stack: stacked ? "total" : undefined,
    });
    if (standout && view === "lines") {
      stroke = {
        ...stroke,
        markPoint: {
          silent: true,
          symbol: "circle",
          symbolSize: 9,
          itemStyle: { color: PALETTE.accent, borderColor: SURFACE, borderWidth: 2 },
          label: {
            show: true,
            position: "left",
            distance: 8,
            color: PALETTE.accent,
            fontSize: 12,
            fontWeight: 500,
            formatter: "Fastest growing",
          },
          data: [{ name: "standout", coord: [dates[lastIdx], values[lastIdx]] }],
        },
      };
    }
    strokes.push(stroke);
    if (!stacked) {
      areas.push(areaLayer({ name: c.name, data: values, index: i, standout }));
    }
  });

  // Strokes first so the tooltip's per-name dedupe keeps the stroke's row/color.
  const series: (LineSeriesOption | LinesSeriesOption)[] = [...strokes, ...areas];

  // Ambient comet: a faint accent symbol drifts the standout line in the lines
  // view. Skipped when stacked (the top line is cumulative, not the channel) and
  // whenever ambient motion is off.
  if (ambient && !stacked) {
    const standoutCh = channels.find(isStandout);
    if (standoutCh) {
      const coords = standoutCh.points.map(
        (p) => [p.date, p[metric.key]] as [string, number | null],
      );
      series.push(cometLayer(coords));
    }
  }

  return {
    ...BASE,
    grid: baseGrid,
    tooltip: tooltipBox(tooltipFormatter, "axis", { cross: true }),
    xAxis: categoryAxis(dates, {
      formatter: (v) => dateShort(v),
      // Cross pointer date chip on the x axis.
      pointerFormatter: (p) => dateShort(String(p.value)),
    }),
    // Cross pointer value chip on the y axis, formatted like the axis labels.
    yAxis: valueAxis(yFormatter, true, (p) => yFormatter(Number(p.value))),
    // Hidden legend model so the custom chips can toggle series by name.
    legend: hiddenLegend(channels.map((c) => c.name)),
    series,
  };
}

export function TrendChart({ window }: { window: WindowData }) {
  // Default to qualified actions: the three response channels read as comparable
  // rising lines there, which best shows the multi-channel growth story.
  const [metricKey, setMetricKey] = useState<MetricKey>("qualifiedActions");
  const [view, setView] = useState<ViewMode>("lines");
  const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];
  const channels = window.channelSeries;

  const ambient = ambientOn();
  const option = useMemo(
    () => buildOption(channels, metric, view, ambient),
    [channels, metric, view, ambient],
  );

  // Metric and view changes rebuild the series structure (area twins, stack, comet
  // appear or disappear), so they need a full redraw. A reporting-window switch
  // leaves the structure intact and only changes the data, so it merges and lets
  // ECharts morph the lines via animationDurationUpdate.
  const prevStructure = useRef({ metricKey, view });
  const structureChanged =
    prevStructure.current.metricKey !== metricKey || prevStructure.current.view !== view;
  useEffect(() => {
    prevStructure.current = { metricKey, view };
  }, [metricKey, view]);

  // Custom filter-chip legend. The chart instance (captured on init) receives the
  // dispatched actions; the option deliberately excludes `off` so a toggle never
  // rebuilds and replays the chart.
  const [chart, setChart] = useState<EChartInstance | null>(null);
  const [off, setOff] = useState<Set<string>>(() => new Set());
  const legendItems = channels.map((c, i) => ({
    name: c.name,
    color: channelColor(c, i),
  }));

  // Mirror the off-set into ECharts. Re-run after every option rebuild too, since a
  // metric or view change resets selection under notMerge, so toggles persist.
  useEffect(() => {
    if (!chart) return;
    channels.forEach((c) =>
      chart.dispatchAction({
        type: off.has(c.name) ? "legendUnSelect" : "legendSelect",
        name: c.name,
      }),
    );
  }, [chart, off, option, channels]);

  const handleToggle = (name: string) =>
    setOff((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  const handleHover = (name: string) =>
    chart?.dispatchAction({ type: "highlight", seriesName: name });
  const handleLeave = () => chart?.dispatchAction({ type: "downplay" });

  const glowRef = usePointerGlow<HTMLDivElement>();

  // Export the underlying per-channel time series in a tidy long format, one row
  // per channel per date, independent of the active metric/view toggles.
  function handleExport() {
    const rows = channels.flatMap((c) =>
      c.points.map((p) => [
        p.date,
        c.name,
        p.spend,
        p.impressions,
        p.qualifiedActions,
      ]),
    );
    downloadCsv(
      "northline-channel-trend.csv",
      ["Date", "Channel", "Spend", "Impressions", "Qualified actions"],
      rows,
    );
  }

  return (
    <div ref={glowRef} className="card card-glow">
      <div className="chart-toolbar card-head flex items-center justify-between gap-4 px-6 pt-6 pb-4">
        <div>
          <h3 className="u-card-title">Performance Trend</h3>
          <p className="u-body mt-1">Response channel growth</p>
        </div>
        <div className="chart-toolbar-controls no-print flex items-center gap-2">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { key: "lines", label: "Lines" },
              { key: "stacked", label: "Stacked" },
            ]}
          />
          <Segmented
            value={metricKey}
            onChange={setMetricKey}
            options={METRICS.map((m) => ({ key: m.key, label: m.label }))}
          />
          <ExportButton
            onClick={handleExport}
            label="Export channel trend as CSV"
          />
        </div>
      </div>

      <ChartLegend
        items={legendItems}
        off={off}
        onToggle={handleToggle}
        onHover={handleHover}
        onLeave={handleLeave}
        ariaLabel="Toggle channels"
        className="px-6 pb-3"
      />

      <div className="px-2 pb-6">
        <EChart
          option={option}
          height={CHART_HEIGHT}
          ariaLabel="Performance trend by channel"
          onInit={setChart}
          notMerge={structureChanged}
        />
      </div>

      <PrintCaption title="Performance Trend" />
      <AnalysisPanel content={TREND_ANALYSIS} />
    </div>
  );
}
