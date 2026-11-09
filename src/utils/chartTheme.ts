/*
  The single authoritative dark chart language. Every chart in the dashboard is
  built from the helpers here and carries no local color of its own except the one
  element each view designates as its standout (passed in as a flag or a name).

  ECharts renders to a canvas and cannot read CSS custom properties, so the TOKEN
  block below is the JS mirror of the :root scale in global.css and is the one
  place these literal values live. The palette (s1..s6) carries every non-standout
  series in order; --accent, with a soft glow, is reserved for the single standout
  per chart. These are plain option fragments, no DOM access, safe to import in SSR.
*/

import type { ComposeOption } from "echarts/core";
import { AMBIENT } from "./ambient";
import type {
  LineSeriesOption,
  LinesSeriesOption,
  BarSeriesOption,
  PieSeriesOption,
  RadarSeriesOption,
  SankeySeriesOption,
  GaugeSeriesOption,
  HeatmapSeriesOption,
  TreemapSeriesOption,
} from "echarts/charts";
import type {
  GridComponentOption,
  TooltipComponentOption,
  LegendComponentOption,
  MarkLineComponentOption,
  MarkPointComponentOption,
  VisualMapComponentOption,
} from "echarts/components";

export type ECOption = ComposeOption<
  | LineSeriesOption
  | LinesSeriesOption
  | BarSeriesOption
  | PieSeriesOption
  | RadarSeriesOption
  | SankeySeriesOption
  | GaugeSeriesOption
  | HeatmapSeriesOption
  | TreemapSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | MarkLineComponentOption
  | MarkPointComponentOption
  | VisualMapComponentOption
>;

/* JS mirror of the design tokens in global.css. Kept in sync with :root. */
const TOKEN = {
  bg: "#101114", // --bg, treemap gap borders and active-point symbol rings
  surface1: "#1A1D22", // --surface-1, donut/sankey/heatmap hairline cutouts
  surface2: "#21252B", // --surface-2, tooltip fill (33,37,43)
  surface3: "#282D34", // --surface-3, axis pointer label chips
  gridLine: "rgba(255,255,255,0.045)", // axis and split lines (rule 1)
  line2: "rgba(255,255,255,0.14)", // --line-2, tooltip border and crosshair
  text0: "#F2F3F5", // --text-0
  text1: "#DDE0E4", // --text-1
  text2: "#9CA3AE", // --text-2
  text3: "#6B7280", // --text-3, axis labels
  accent: "#E5484D", // --accent, the single standout per chart
  accentGlow: "rgba(229,72,77,0.35)", // --accent-glow
  s1: "#7C9BFF",
  s2: "#56D2C3",
  s3: "#E8A15C",
  s4: "#C792EA",
  s5: "#7ECB7B",
  s6: "#98A2B3",
} as const;

/* Non-standout series draw from this list in order; index cycles past six. */
export const SERIES = [TOKEN.s1, TOKEN.s2, TOKEN.s3, TOKEN.s4, TOKEN.s5, TOKEN.s6];

export const PALETTE = {
  s1: TOKEN.s1,
  s2: TOKEN.s2,
  s3: TOKEN.s3,
  s4: TOKEN.s4,
  s5: TOKEN.s5,
  s6: TOKEN.s6,
  accent: TOKEN.accent,
};

/* Semantic chart colors. axis and grid per rule 1; text tiers for labels. */
export const COLOR = {
  axis: TOKEN.text3,
  grid: TOKEN.gridLine,
  hi: TOKEN.text0,
  ink: TOKEN.text1,
  muted: TOKEN.text2,
  line2: TOKEN.line2,
};

export const SURFACE = TOKEN.surface1;

/*
  A non-rendering legend component. Custom HTML chips replace the drawn legend, but
  ECharts still needs a legend model present for legendSelect / legendUnSelect (the
  toggle machinery) to act on. show:false keeps it invisible while the chips drive
  it by name.
*/
export function hiddenLegend(names: string[]): LegendComponentOption {
  return { show: false, data: names };
}

/* Inter, so canvas text matches the DOM type system. Set once on the root option
   via BASE and inherited by every axis and series label. */
export const FONT =
  "Inter Variable, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

/*
  Choreography (chartTheme v2). The build reads as a deliberate sequence rather
  than everything snapping in at once:

  - 700ms cubicOut base draw, per-mark staggers layered on top (bars/rows step by
    24ms across dataIndex, multi-line charts step 90ms across series index).
  - On a data change (a window switch) marks morph over 450ms cubicInOut instead
    of clearing and redrawing, so a value glides to its new position.

  Per-chart entrances (donut clockwise sweep, sankey link flow, treemap block
  stagger, radar radial grow) are set on their series helpers below. Reduced motion
  drops all of it: EChart strips `animation` before handing the option to ECharts.
*/
export const STAGGER = {
  // Rule 1: bar/row entrance step across dataIndex.
  bar: (idx: number) => idx * 24,
  // Rule 1: multi-line series entrance step across series index.
  line: (index: number) => index * 90,
  // Rule 5: treemap block entrance step across dataIndex.
  treemap: (idx: number) => idx * 16,
} as const;

export const ANIMATION = {
  animation: true,
  animationDuration: 700,
  animationEasing: "cubicOut" as const,
  // Rule 7: data changes morph rather than redraw.
  animationDurationUpdate: 450,
  animationEasingUpdate: "cubicInOut" as const,
};

/* Root defaults every chart spreads in: animation plus the global font. */
export const BASE = {
  ...ANIMATION,
  textStyle: { fontFamily: FONT },
};

/* Default cartesian grid for line and area charts. */
export const baseGrid = {
  left: 6,
  right: 16,
  top: 16,
  bottom: 6,
  containLabel: true,
};

/* ------------------------------------------------------------------ helpers */

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function toRgb(color: string): string {
  return color.startsWith("#") ? hexToRgb(color) : color;
}

/* A hex lightened toward white by t (0..1), returned as an rgb triple. */
function lighten(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const up = (x: number) => Math.round(x + (255 - x) * t);
  return `${up(r)}, ${up(g)}, ${up(b)}`;
}

/* Two hexes mixed by t, returned as a hex; used for the treemap magnitude ramp. */
function mixHex(from: string, to: string, t: number): string {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const chan = (shift: number) => {
    const f = (a >> shift) & 255;
    const g = (b >> shift) & 255;
    return Math.round(f + (g - f) * t);
  };
  const rgb = (chan(16) << 16) + (chan(8) << 8) + chan(0);
  return `#${(rgb | (1 << 24)).toString(16).slice(1)}`;
}

/* Rule 2: vertical area fill, series color at 0.22 alpha fading to 0 at 92%. */
function areaGradient(color: string) {
  const rgb = toRgb(color);
  return {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: `rgba(${rgb}, 0.22)` },
      { offset: 0.92, color: `rgba(${rgb}, 0)` },
    ],
  };
}

/* Rule 4: bar fill at 0.9 alpha, lightened 8% at the top edge. */
function barGradient(colorHex: string) {
  const base = hexToRgb(colorHex);
  const top = lighten(colorHex, 0.08);
  return {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: `rgba(${top}, 0.9)` },
      { offset: 1, color: `rgba(${base}, 0.9)` },
    ],
  };
}

/* ------------------------------------------------------------------- axes */

/*
  The chip that rides an axis under a cross pointer: a --surface-3 fill, 6px radius,
  11px --text-1 text. The snapped date or value is drawn inside it. (Canvas axis
  text cannot request tabular figures the way DOM text can, so the chip inherits
  Inter's default numerals.) Only the trend chart, the one axis-tooltip chart,
  attaches these; every other chart uses item tooltips with no pointer.
*/
function pointerLabel(formatter?: (params: any) => string) {
  return {
    show: true,
    formatter,
    backgroundColor: TOKEN.surface3,
    borderWidth: 0,
    padding: [4, 7] as [number, number],
    borderRadius: 6,
    color: TOKEN.text1,
    fontSize: 11,
    fontFamily: FONT,
    shadowBlur: 0,
  };
}

/* Rule 1: category axis, no line, no ticks, 10.5px --text-3 labels. boundaryGap
   is tuned per chart type (false for lines, true for grouped bars). Passing
   pointerFormatter attaches the cross-pointer date chip (trend chart only). */
export function categoryAxis(
  data: string[],
  opts: {
    boundaryGap?: boolean;
    formatter?: (value: string, index: number) => string;
    interval?: number | "auto";
    pointerFormatter?: (params: any) => string;
  } = {},
) {
  return {
    type: "category" as const,
    data,
    boundaryGap: opts.boundaryGap ?? false,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: COLOR.axis,
      fontSize: 10.5,
      hideOverlap: true,
      interval: opts.interval ?? "auto",
      formatter: opts.formatter,
    },
    ...(opts.pointerFormatter
      ? { axisPointer: { label: pointerLabel(opts.pointerFormatter) } }
      : {}),
  };
}

/* Rule 1: value axis, hairline split lines at rgba(255,255,255,0.045), no ticks.
   Passing pointerFormatter attaches the cross-pointer value chip (trend chart). */
export function valueAxis(
  formatter?: (v: number) => string,
  show = true,
  pointerFormatter?: (params: any) => string,
) {
  return {
    type: "value" as const,
    show,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: COLOR.grid } },
    axisLabel: { color: COLOR.axis, fontSize: 10.5, formatter },
    ...(pointerFormatter
      ? { axisPointer: { label: pointerLabel(pointerFormatter) } }
      : {}),
  };
}

/* ---------------------------------------------------------------- series */

/*
  Rule 2 + 3: a line series. Non-standout series take the palette color at their
  index; the one standout takes --accent with a soft glow. Round caps and joins,
  0.32 smoothing, no rest symbol, and a faint area fill by default.
*/
export function lineSeries(o: {
  name: string;
  data: (number | null)[];
  index: number;
  standout?: boolean;
  area?: boolean;
  stack?: string;
}): LineSeriesOption {
  const color = o.standout ? PALETTE.accent : SERIES[o.index % SERIES.length];
  return {
    name: o.name,
    type: "line",
    data: o.data,
    smooth: 0.32,
    // A 5px point rides the active data point on hover only: the line rests with
    // no symbols (showSymbol false), and ECharts draws the point at the crosshair's
    // snapped position while hovering. The --bg ring reads it off the line.
    symbol: "circle",
    symbolSize: 5,
    showSymbol: false,
    z: o.standout ? 3 : 2,
    ...(o.stack ? { stack: o.stack } : {}),
    lineStyle: {
      color,
      width: 2.5,
      cap: "round",
      join: "round",
      ...(o.standout ? { shadowBlur: 14, shadowColor: TOKEN.accentGlow } : {}),
    },
    itemStyle: { color, borderColor: TOKEN.bg, borderWidth: 2 },
    ...(o.area === false
      ? {}
      : { areaStyle: { color: areaGradient(color), origin: "start" as const } }),
    // Hovering a legend chip highlights that series and blurs the rest to 0.25.
    emphasis: { focus: "series" },
    blur: { lineStyle: { opacity: 0.25 }, areaStyle: { opacity: 0.06 } },
    // Rule 1: multi-line charts stagger their draw by series index.
    animationDelay: STAGGER.line(o.index),
  };
}

/*
  Rule 2 companion. ECharts draws a line's stroke and its area fill on the same
  left-to-right clip, so there is no way within one series to hold the fill back.
  This builds an area-only twin of a line (transparent stroke, no symbol, no
  interaction) whose reveal is delayed until the stroke has finished plus 200ms, so
  the gradient reads as settling in after the line rather than with it. Push it just
  beneath its stroke series. Not for stacked areas, where the fill is the stacked
  band and a twin would double the stack.
*/
export function areaLayer(o: {
  name: string;
  data: (number | null)[];
  index: number;
  standout?: boolean;
}): LineSeriesOption {
  const color = o.standout ? PALETTE.accent : SERIES[o.index % SERIES.length];
  return {
    name: o.name,
    type: "line",
    data: o.data,
    smooth: 0.32,
    symbol: "none",
    silent: true,
    z: 1,
    lineStyle: { width: 0, opacity: 0 },
    areaStyle: { color: areaGradient(color), origin: "start" as const },
    // Blur with its stroke so a chip highlight dims the twin's fill too.
    blur: { areaStyle: { opacity: 0.06 } },
    // Stroke finishes at series-stagger + 700ms; the fill follows 200ms later.
    animationDelay: STAGGER.line(o.index) + 700 + 200,
    animationDuration: 400,
  };
}

/*
  Ambient comet for the standout line: a single low-opacity accent symbol that
  travels the line path once per period. Built as a lines series with its own line
  hidden, so only the moving effect symbol shows. Silent and non-interactive, sits
  above the strokes. The caller passes the standout channel's [date, value] path.
*/
export function cometLayer(coords: [string, number | null][]): LinesSeriesOption {
  return {
    type: "lines",
    coordinateSystem: "cartesian2d",
    polyline: true,
    silent: true,
    z: 4,
    lineStyle: { width: 0, opacity: 0 },
    effect: {
      show: true,
      period: AMBIENT.trendComet.period,
      trailLength: 0,
      symbol: "circle",
      symbolSize: AMBIENT.trendComet.symbolSize,
      color: `rgba(${toRgb(PALETTE.accent)}, ${AMBIENT.trendComet.opacity})`,
    },
    data: [{ coords: coords as unknown as number[][] }],
  };
}

/*
  Rule 4: a bar series. barMaxWidth 34, each bar the top-lightened 0.9-alpha fill,
  the designated standout bar in --accent. Orientation sets which corners round.
*/
export function barSeries(o: {
  data: { value: number; index?: number; standout?: boolean }[];
  horizontal?: boolean;
}): BarSeriesOption {
  const radius = o.horizontal
    ? ([0, 3, 3, 0] as [number, number, number, number])
    : ([3, 3, 0, 0] as [number, number, number, number]);
  return {
    type: "bar",
    barMaxWidth: 34,
    // Rule 1: bars/rows step in across dataIndex.
    animationDelay: STAGGER.bar,
    data: o.data.map((d) => ({
      value: d.value,
      itemStyle: {
        color: barGradient(d.standout ? PALETTE.accent : SERIES[(d.index ?? 0) % SERIES.length]),
        borderRadius: radius,
      },
    })),
  };
}

/*
  Rule 5: a donut. surface-1 slice borders, hover pop of 4, the standout slice in
  --accent and the rest in palette order. Slice labels off by default (views here
  carry their own legend and a DOM center label); when shown they are 12px text-2.
*/
export function donutSeries(o: {
  data: { name: string; value: number }[];
  standoutName: string;
  radius: [string, string];
  center?: [string, string];
  showLabels?: boolean;
}): PieSeriesOption {
  let k = 0;
  return {
    type: "pie",
    radius: o.radius,
    center: o.center ?? ["50%", "50%"],
    // Rule 3: sweep clockwise from 12 o'clock over 800ms.
    startAngle: 90,
    clockwise: true,
    animationDuration: 800,
    animationType: "expansion",
    avoidLabelOverlap: false,
    label: { show: o.showLabels ?? false, color: COLOR.muted, fontSize: 12 },
    labelLine: { show: o.showLabels ?? false },
    itemStyle: { borderColor: SURFACE, borderWidth: 2 },
    emphasis: { scale: true, scaleSize: 4 },
    data: o.data.map((d) => {
      const color = d.name === o.standoutName ? PALETTE.accent : SERIES[k++ % SERIES.length];
      return { name: d.name, value: d.value, itemStyle: { color } };
    }),
  };
}

/*
  Rule 6: a sankey. Gradient links at 0.28 opacity blend each stage color into the
  next; the final node is --accent, earlier nodes take palette order. Nodes carry a
  3px corner and a surface-1 hairline; labels are 11.5px --text-2.
*/
/*
  Sankey node data. The accent final node carries a soft --accent glow (shadowBlur
  from the ambient baseline); the ambient loop in the component re-sends this array
  with a changing glow to breathe it. Split out so both the initial series and the
  loop build identical node objects.
*/
export function sankeyNodes(
  names: string[],
  accentNode: string,
  glowBlur: number = AMBIENT.sankeyGlow.from,
): SankeySeriesOption["data"] {
  return names.map((name, i) => {
    const isAccent = name === accentNode;
    return {
      name,
      itemStyle: {
        color: isAccent ? PALETTE.accent : SERIES[i % SERIES.length],
        borderColor: SURFACE,
        borderWidth: 1,
        borderRadius: 3,
        ...(isAccent ? { shadowBlur: glowBlur, shadowColor: TOKEN.accentGlow } : {}),
      },
    };
  });
}

export function sankeySeries(o: {
  nodes: string[];
  links: { source: string; target: string; value: number }[];
  accentNode: string;
  layout?: Partial<SankeySeriesOption>;
  label?: SankeySeriesOption["label"];
}): SankeySeriesOption {
  return {
    type: "sankey",
    left: 10,
    right: 96,
    top: 12,
    bottom: 12,
    nodeWidth: 16,
    nodeGap: 16,
    draggable: false,
    emphasis: { focus: "adjacency" },
    // Rule 4: nodes place first, then the links flow in. The per-element callbacks
    // key off dataType so edges start 250ms after the nodes and take 400ms to grow
    // to their final 0.28 opacity, reading as a settle-then-flow.
    animationDelay: ((idx: number, params?: { dataType?: string }) =>
      params?.dataType === "edge" ? 250 : 0) as unknown as number,
    animationDuration: ((idx: number, params?: { dataType?: string }) =>
      params?.dataType === "edge" ? 400 : 500) as unknown as number,
    ...o.layout,
    data: sankeyNodes(o.nodes, o.accentNode),
    links: o.links,
    lineStyle: { color: "gradient", opacity: 0.28, curveness: 0.5 },
    label: o.label ?? { position: "right", color: COLOR.muted, fontSize: 11.5 },
  };
}

/* Base sankey label style (11.5px --text-2). The caller supplies the formatter and
   any rich sub-styles, which draw their colors from COLOR. */
export function sankeyLabel(
  formatter: (p: any) => string,
  rich?: Record<string, any>,
): SankeySeriesOption["label"] {
  return { position: "right", color: COLOR.muted, fontSize: 11.5, formatter, rich };
}

/*
  Rule 7: radar series. Each series takes palette order at width 2, an 0.18 area
  fill, and hidden point symbols. Non-comparative radars (a single series) read as
  s1; comparisons fan out across the palette.
*/
export function radarSeries(data: { name: string; value: number[] }[]): RadarSeriesOption {
  return {
    type: "radar",
    symbol: "none",
    // Rule 6: the area grows out from the center over 900ms, a radial wipe.
    animationDuration: 900,
    // A legend chip highlights its polygon and blurs the others.
    emphasis: { focus: "self" },
    blur: { lineStyle: { opacity: 0.15 }, areaStyle: { opacity: 0.05 } },
    data: data.map((d, i) => {
      const color = SERIES[i % SERIES.length];
      return {
        name: d.name,
        value: d.value,
        lineStyle: { color, width: 2 },
        itemStyle: { color },
        areaStyle: { color: `rgba(${toRgb(color)}, 0.18)` },
      };
    }),
  };
}

/* Rule 7: the radar coordinate. Alternating split areas, faint axis and split
   lines, 10.5px --text-3 axis names. */
export function radarAxis(indicator: { name: string; max: number }[]) {
  return {
    indicator,
    shape: "polygon" as const,
    splitNumber: 4,
    center: ["50%", "56%"] as [string, string],
    radius: "64%",
    axisName: { color: COLOR.axis, fontSize: 10.5 },
    splitLine: { lineStyle: { color: COLOR.grid } },
    splitArea: { areaStyle: { color: ["rgba(255,255,255,0.02)", "transparent"] } },
    axisLine: { lineStyle: { color: "rgba(255,255,255,0.06)" } },
  };
}

/* Rule 8: the heatmap ramp, deep surface up through steel to --s1. */
export const HEATMAP_RAMP = [
  "#15171B",
  "#212B44",
  "#2C3A55",
  "#3D4E7E",
  "#4C63A8",
  "#7C9BFF",
];

export function heatmapVisualMap(min: number, max: number): VisualMapComponentOption {
  return {
    show: false,
    type: "continuous",
    min,
    max,
    inRange: { color: HEATMAP_RAMP },
  };
}

/*
  Rule 8: a heatmap. Cells cut apart by a 3px surface-1 gap; the single maximum
  cell is ringed in --accent, the one standout.
*/
export function heatmapSeries(
  cells: [number, number, number][],
  maxIndex: number,
): HeatmapSeriesOption {
  return {
    type: "heatmap",
    data: cells.map((c, i) =>
      i === maxIndex
        ? { value: c, itemStyle: { borderColor: PALETTE.accent, borderWidth: 2 } }
        : c,
    ),
    itemStyle: { borderColor: SURFACE, borderWidth: 3, borderRadius: 3 },
    emphasis: { itemStyle: { borderColor: COLOR.line2, borderWidth: 3 } },
  };
}

/*
  Rule 9: a treemap. Blocks separated by 2px --bg gaps; the largest block is
  --accent with a white 12px label, the rest a steel magnitude ramp (s1 toward the
  surface by rank) with 11.5px/600 labels. Breadcrumbs off.
*/
export function treemapSeries(o: {
  data: { name: string; value: number }[];
  largestName: string;
  formatter: (p: any) => string;
}): TreemapSeriesOption {
  const ranked = [...o.data].sort((a, b) => b.value - a.value);
  const rank = new Map(ranked.map((d, i) => [d.name, i]));
  const n = Math.max(o.data.length, 2);
  return {
    type: "treemap",
    roam: false,
    nodeClick: false,
    breadcrumb: { show: false },
    // Rule 5: blocks grow in with a 16ms step across dataIndex. ECharts scales each
    // block up from its center as it enters (its built-in leaf grow), which stands
    // in for a literal 0.92 start scale; the stagger is what carries the sequence.
    animationDuration: 600,
    animationDelay: STAGGER.treemap,
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    itemStyle: { borderColor: TOKEN.bg, borderWidth: 2, gapWidth: 2, borderRadius: 4 },
    label: {
      show: true,
      formatter: o.formatter,
      rich: {
        n: { color: COLOR.hi, fontSize: 11.5, fontWeight: 600, lineHeight: 18 },
        v: { color: COLOR.hi, fontSize: 11.5, fontWeight: 700 },
        s: { color: COLOR.muted, fontSize: 11.5 },
      },
    },
    data: o.data.map((d) => {
      const largest = d.name === o.largestName;
      return {
        name: d.name,
        value: d.value,
        itemStyle: {
          color: largest
            ? PALETTE.accent
            : mixHex(PALETTE.s1, SURFACE, ((rank.get(d.name) ?? 0) / n) * 1.1),
        },
        ...(largest
          ? {
              label: {
                rich: {
                  n: { color: "#FFFFFF", fontSize: 12, fontWeight: 600, lineHeight: 18 },
                  v: { color: "#FFFFFF", fontSize: 12, fontWeight: 700 },
                  s: { color: "rgba(255,255,255,0.8)", fontSize: 11.5 },
                },
              },
            }
          : {}),
      };
    }),
  };
}

/* Left-to-right gradient between two palette keys, for the gauge arc sweep. */
export function hGradient(from: keyof typeof PALETTE, to: keyof typeof PALETTE) {
  return {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 1,
    y2: 0,
    colorStops: [
      { offset: 0, color: PALETTE[from] },
      { offset: 1, color: PALETTE[to] },
    ],
  };
}

/* -------------------------------------------------------------- tooltip */

/*
  Rule 10: the global tooltip. Translucent surface-2 fill (33,37,43 == --surface-2)
  with a blurred backdrop, a --line-2 hairline, 10px radius, and the elevation-3
  shadow. Text is 12px --text-1. The formatter supplies the inner HTML.
*/
export function tooltipBox(
  formatter: (params: any) => string,
  trigger: "axis" | "item" = "axis",
  opts: { cross?: boolean } = {},
) {
  // Cross pointer (time series only): a dashed [2,3] rgba(255,255,255,0.18) cross
  // that snaps to the data point, with the per-axis chip labels set on the axes.
  // Otherwise the single hairline vertical line.
  const axisPointer = opts.cross
    ? {
        type: "cross" as const,
        snap: true,
        crossStyle: {
          color: "rgba(255,255,255,0.18)",
          width: 1,
          type: [2, 3] as unknown as number[],
        },
      }
    : {
        type: "line" as const,
        lineStyle: { color: COLOR.line2, width: 1 },
      };
  return {
    trigger,
    backgroundColor: `rgba(${hexToRgb(TOKEN.surface2)}, 0.94)`,
    borderColor: COLOR.line2,
    borderWidth: 1,
    borderRadius: 10,
    padding: [10, 12] as [number, number],
    // Rule 4: the box eases to its new position rather than jumping.
    ...(opts.cross ? { transitionDuration: 0.25 } : {}),
    extraCssText:
      "backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: var(--shadow-3); font-variant-numeric: tabular-nums lining-nums;",
    textStyle: { color: COLOR.ink, fontSize: 12, fontFamily: FONT },
    axisPointer,
    formatter,
  };
}

export function tipHeading(text: string): string {
  return `<div style="color:${COLOR.muted};font-size:12px;">${text}</div>`;
}

export function tipRow(color: string | null, label: string, value: string): string {
  const swatch = color
    ? `<span style="display:inline-block;width:10px;height:2px;border-radius:2px;background:${color};margin-right:8px;vertical-align:middle;"></span>`
    : "";
  return (
    `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:4px;line-height:18px;">` +
    `<span style="color:${COLOR.muted};font-size:12px;">${swatch}${label}</span>` +
    `<span style="color:${COLOR.ink};font-size:12px;font-weight:500;font-variant-numeric:tabular-nums lining-nums;">${value}</span>` +
    `</div>`
  );
}

/*
  Rule 4: an axis-tooltip series row. An 8px color dot, the series name in --text-2,
  and the value right-aligned in tabular --text-0. The standout series row carries a
  subtle 600 weight across both name and value.
*/
export function tipDotRow(
  color: string,
  label: string,
  value: string,
  emphasis = false,
): string {
  const dot =
    `<span style="display:inline-block;width:8px;height:8px;border-radius:999px;` +
    `background:${color};margin-right:8px;vertical-align:middle;"></span>`;
  const nameWeight = emphasis ? "font-weight:600;" : "";
  const valueWeight = emphasis ? 600 : 500;
  return (
    `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:4px;line-height:18px;">` +
    `<span style="color:${COLOR.muted};font-size:12px;${nameWeight}">${dot}${label}</span>` +
    `<span style="color:${COLOR.hi};font-size:12px;font-weight:${valueWeight};font-variant-numeric:tabular-nums lining-nums;">${value}</span>` +
    `</div>`
  );
}

export function tipWrap(inner: string): string {
  return `<div style="min-width:160px;">${inner}</div>`;
}
